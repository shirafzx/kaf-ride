import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';

import { formatTime, getDistance } from './formatters';
import type { ActivePreset } from './types';

export function useRideSession() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isTracking, setIsTracking] = useState(false);
  const [isSimulating, setIsSimulating] = useState(true);
  const [speed, setSpeed] = useState<number>(0);
  const [maxSpeed, setMaxSpeed] = useState<number>(0);
  const [distance, setDistance] = useState<number>(0);
  const [rideTime, setRideTime] = useState<number>(0);
  const [calories, setCalories] = useState<number>(0);
  const [elevation, setElevation] = useState<number>(0);
  const [activePreset, setActivePreset] = useState<ActivePreset>('parking');
  const [manualTargetSpeed, setManualTargetSpeed] = useState<number>(15);
  const [batterySimulatedCharge, setBatterySimulatedCharge] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [realBatteryLevel, setRealBatteryLevel] = useState<number>(0.85);
  const [realBatteryState, setRealBatteryState] = useState<Battery.BatteryState>(Battery.BatteryState.UNKNOWN);
  const [, setGpsAccuracy] = useState<'high' | 'poor' | 'none'>('high');
  const [locationPermission, setLocationPermission] = useState<string>('unknown');
  const [, setCurrentCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [, setErrorMsg] = useState<string | null>(null);
  const [resetConfirmation, setResetConfirmation] = useState(false);

  useEffect(() => {
    let levelSub: Battery.Subscription | null = null;
    let stateSub: Battery.Subscription | null = null;

    async function initBattery() {
      try {
        const isAvail = await Battery.isAvailableAsync();

        if (isAvail) {
          const level = await Battery.getBatteryLevelAsync();
          const state = await Battery.getBatteryStateAsync();

          setRealBatteryLevel(level);
          setRealBatteryState(state);

          levelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
            setRealBatteryLevel(batteryLevel);
          });
          stateSub = Battery.addBatteryStateListener(({ batteryState }) => {
            setRealBatteryState(batteryState);
          });
        } else if (Platform.OS === 'web' && 'getBattery' in navigator) {
          // @ts-ignore Browser battery API is not part of React Native's navigator type.
          const battery = await navigator.getBattery();

          setRealBatteryLevel(battery.level);
          setRealBatteryState(battery.charging ? Battery.BatteryState.CHARGING : Battery.BatteryState.UNPLUGGED);
          battery.addEventListener('levelchange', () => {
            setRealBatteryLevel(battery.level);
          });
          battery.addEventListener('chargingchange', () => {
            setRealBatteryState(battery.charging ? Battery.BatteryState.CHARGING : Battery.BatteryState.UNPLUGGED);
          });
        }
      } catch (e) {
        console.log('Battery features not fully supported:', e);
      }
    }

    initBattery();

    return () => {
      levelSub?.remove();
      stateSub?.remove();
    };
  }, []);

  useEffect(() => {
    if (isSimulating || !isTracking) {
      return;
    }

    let locationSub: Location.LocationSubscription | null = null;
    let startAltitude: number | null = null;
    let prevAltitude: number | null = null;
    let prevCoords: { latitude: number; longitude: number } | null = null;

    async function startGPS() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        setLocationPermission(status);
        if (status !== 'granted') {
          setErrorMsg('Location permission is required for GPS mode.');
          setIsSimulating(true);
          return;
        }

        setErrorMsg(null);
        setGpsAccuracy('high');

        locationSub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 1000,
            distanceInterval: 1,
          },
          (loc) => {
            const gpsSpeedMps = loc.coords.speed ?? 0;
            const gpsSpeedKmh = Math.max(0, gpsSpeedMps * 3.6);
            const displaySpeed = gpsSpeedKmh > 0.5 ? Number(gpsSpeedKmh.toFixed(1)) : 0;

            setSpeed(displaySpeed);
            setMaxSpeed(prev => Math.max(prev, displaySpeed));

            if (prevCoords) {
              const distGained = getDistance(
                prevCoords.latitude,
                prevCoords.longitude,
                loc.coords.latitude,
                loc.coords.longitude
              );

              if (distGained > 0.0005) {
                setDistance(prev => prev + distGained);
              }
            }

            prevCoords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
            setCurrentCoords(prevCoords);

            const currentAltitude = loc.coords.altitude;
            if (currentAltitude !== null && currentAltitude !== undefined) {
              if (startAltitude === null) {
                startAltitude = currentAltitude;
                prevAltitude = currentAltitude;
              } else if (prevAltitude !== null) {
                const gain = currentAltitude - prevAltitude;

                if (gain > 0.1) {
                  setElevation(prev => prev + gain);
                }
                prevAltitude = currentAltitude;
              }
            }

            if (loc.coords.accuracy) {
              if (loc.coords.accuracy < 15) {
                setGpsAccuracy('high');
              } else if (loc.coords.accuracy < 40) {
                setGpsAccuracy('poor');
              } else {
                setGpsAccuracy('none');
              }
            }
          }
        );
      } catch (e: any) {
        console.log('Error watching GPS position:', e);
        setErrorMsg(e?.message || 'Error connecting to GPS sensor');
        setGpsAccuracy('none');
      }
    }

    startGPS();

    return () => {
      locationSub?.remove();
    };
  }, [isSimulating, isTracking]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());

      if (batterySimulatedCharge) {
        setRealBatteryLevel(prev => Math.min(1.0, prev + 0.006));
      } else if (isTracking && isSimulating) {
        setRealBatteryLevel(prev => Math.max(0.01, prev - 0.00004 * (1 + speed / 10)));
      }

      if (isTracking) {
        setRideTime(prev => prev + 1);

        if (isSimulating) {
          let nextSpeed = speed;

          if (activePreset === 'city') {
            const elapsed = rideTime + 1;
            const raw = 20 + Math.sin(elapsed / 8) * 3.5 + (Math.random() * 0.4 - 0.2);
            nextSpeed = Number(Math.max(0, raw).toFixed(1));
            setSpeed(nextSpeed);

            if (Math.random() > 0.82) {
              setElevation(prev => prev + 1);
            }
          } else if (activePreset === 'mountain') {
            const elapsed = rideTime + 1;
            const raw = 10.5 + Math.sin(elapsed / 12) * 2.2 + (Math.random() * 0.3 - 0.15);
            nextSpeed = Number(Math.max(0, raw).toFixed(1));
            setSpeed(nextSpeed);
            setElevation(prev => Number((prev + 0.32 + Math.random() * 0.18).toFixed(1)));
          } else if (activePreset === 'sprint') {
            const elapsed = rideTime + 1;

            if (elapsed < 12) {
              nextSpeed = Number((15 + elapsed * 2.8 + Math.random()).toFixed(1));
            } else {
              const raw = 46.5 + Math.sin(elapsed / 4) * 3.2 + (Math.random() * 0.7 - 0.35);
              nextSpeed = Number(Math.max(0, raw).toFixed(1));
            }

            setSpeed(nextSpeed);
            if (Math.random() > 0.95) {
              setElevation(prev => prev + 1);
            }
          } else if (activePreset === 'parking') {
            setSpeed(0);
          } else if (activePreset === 'manual') {
            const diff = manualTargetSpeed - speed;
            const step = diff * 0.18;

            nextSpeed = Number((speed + step).toFixed(1));
            if (Math.abs(nextSpeed - manualTargetSpeed) < 0.2) {
              nextSpeed = manualTargetSpeed;
            }
            setSpeed(nextSpeed);
          }

          setMaxSpeed(prev => Math.max(prev, nextSpeed));
          setDistance(prev => prev + nextSpeed / 3600);
          setCalories(prev => prev + 0.02 + (nextSpeed * 0.007));
        } else {
          setCalories(prev => prev + 0.02 + (speed * 0.007));
        }
      } else if (speed > 0) {
        setSpeed(prev => {
          const next = Number((prev * 0.78).toFixed(1));
          return next < 0.2 ? 0 : next;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activePreset, batterySimulatedCharge, isSimulating, isTracking, manualTargetSpeed, rideTime, speed]);

  const handleStartPause = () => {
    setIsTracking(prev => !prev);
    setResetConfirmation(false);
  };

  const handleReset = () => {
    if (resetConfirmation) {
      setIsTracking(false);
      setSpeed(0);
      setMaxSpeed(0);
      setDistance(0);
      setRideTime(0);
      setCalories(0);
      setElevation(0);
      setResetConfirmation(false);
    } else {
      setResetConfirmation(true);
      setTimeout(() => {
        setResetConfirmation(false);
      }, 3000);
    }
  };

  const handleShare = async () => {
    try {
      const statsMessage = `🚴 My KafRide Bicycle Session:\n🏁 Distance: ${distance.toFixed(2)} km\n⏱️ Duration: ${formatTime(rideTime)}\n⚡ Max Speed: ${maxSpeed.toFixed(1)} km/h\n🔥 Calories: ${Math.round(calories)} kcal\n⛰️ Elevation: ${Math.round(elevation)} m`;

      await Share.share({ message: statsMessage });
    } catch (error) {
      console.log('Sharing error:', error);
    }
  };

  const setSimulationMode = (value: boolean) => {
    setIsSimulating(value);
    setSpeed(0);
  };

  const startManualPreset = () => {
    setActivePreset('manual');
    setSpeed(manualTargetSpeed);
  };

  const getGear = () => {
    if (speed === 0) return 'N';
    return 'D';
  };

  return {
    activePreset,
    batterySimulatedCharge,
    calories,
    currentTime,
    distance,
    elevation,
    getGear,
    handleReset,
    handleShare,
    handleStartPause,
    isSimulating,
    isTracking,
    locationPermission,
    manualTargetSpeed,
    maxSpeed,
    realBatteryLevel,
    realBatteryState,
    resetConfirmation,
    rideTime,
    setActivePreset,
    setBatterySimulatedCharge,
    setManualTargetSpeed,
    setShowControls,
    setSimulationMode,
    showControls,
    speed,
    startManualPreset,
  };
}
