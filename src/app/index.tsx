import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  useWindowDimensions,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Helper function to calculate Haversine distance between two coordinates in km
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function SpeedometerScreen() {
  const theme = useTheme();

  // --- STATE VARIABLES ---
  const [currentTime, setCurrentTime] = useState(new Date());

  // Trip State
  const [isTracking, setIsTracking] = useState(false);
  const [isSimulating, setIsSimulating] = useState(true); // default to true for instant demo
  const [speed, setSpeed] = useState<number>(0);
  const [maxSpeed, setMaxSpeed] = useState<number>(0);
  const [distance, setDistance] = useState<number>(0);
  const [rideTime, setRideTime] = useState<number>(0);
  const [calories, setCalories] = useState<number>(0);
  const [elevation, setElevation] = useState<number>(0);

  // Simulation presets: 'city' | 'mountain' | 'sprint' | 'manual'
  const [activePreset, setActivePreset] = useState<'city' | 'mountain' | 'sprint' | 'manual' | 'parking'>('parking');
  const [manualTargetSpeed, setManualTargetSpeed] = useState<number>(15);
  const [batterySimulatedCharge, setBatterySimulatedCharge] = useState(false);
  const [showControls, setShowControls] = useState(true); // simulator controls visible by default for easy playing

  // Sensors State
  const [realBatteryLevel, setRealBatteryLevel] = useState<number>(0.85);
  const [realBatteryState, setRealBatteryState] = useState<Battery.BatteryState>(Battery.BatteryState.UNKNOWN);
  const [gpsAccuracy, setGpsAccuracy] = useState<'high' | 'poor' | 'none'>('high');
  const [locationPermission, setLocationPermission] = useState<string>('unknown');
  const [, setCurrentCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetConfirmation, setResetConfirmation] = useState(false);

  // --- DEVICE BATTERY SENSOR ---
  useEffect(() => {
    let levelSub: Battery.Subscription | null = null;
    let stateSub: Battery.Subscription | null = null;

    async function initBattery() {
      try {
        const isAvail = await Battery.isAvailableAsync();
        if (isAvail) {
          const level = await Battery.getBatteryLevelAsync();
          setRealBatteryLevel(level);
          const state = await Battery.getBatteryStateAsync();
          setRealBatteryState(state);

          levelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
            setRealBatteryLevel(batteryLevel);
          });
          stateSub = Battery.addBatteryStateListener(({ batteryState }) => {
            setRealBatteryState(batteryState);
          });
        } else {
          // Web / Simulator fallback
          if (Platform.OS === 'web' && 'getBattery' in navigator) {
            // @ts-ignore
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

  // --- GPS POSITION TRACKER ---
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
          setIsSimulating(true); // Automatically fall back to simulator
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
            // Coords speed is in m/s, convert to km/h
            const gpsSpeedMps = loc.coords.speed ?? 0;
            const gpsSpeedKmh = Math.max(0, gpsSpeedMps * 3.6);
            const displaySpeed = gpsSpeedKmh > 0.5 ? Number(gpsSpeedKmh.toFixed(1)) : 0;
            setSpeed(displaySpeed);

            // Update peak speed
            setMaxSpeed(prev => Math.max(prev, displaySpeed));

            // Calculate precise distance via Haversine formula
            if (prevCoords) {
              const distGained = getDistance(
                prevCoords.latitude,
                prevCoords.longitude,
                loc.coords.latitude,
                loc.coords.longitude
              );
              // Threshold filter to filter out stationary GPS drifts
              if (distGained > 0.0005) {
                setDistance(prev => prev + distGained);
              }
            }
            prevCoords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
            setCurrentCoords(prevCoords);

            // Track elevation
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

            // Define GPS strength category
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
      if (locationSub) {
        locationSub.remove();
      }
    };
  }, [isSimulating, isTracking]);

  // --- CORE TICK TIMER & SIMULATOR ENGINE ---
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Clock Update
      setCurrentTime(new Date());

      // 2. Battery Simulator Charging/Drainage
      if (batterySimulatedCharge) {
        setRealBatteryLevel(prev => Math.min(1.0, prev + 0.006));
      } else if (isTracking && isSimulating) {
        // Slow realistic drain based on speedometer speed
        setRealBatteryLevel(prev => Math.max(0.01, prev - 0.00004 * (1 + speed / 10)));
      }

      // 3. Trip Logic
      if (isTracking) {
        setRideTime(prev => prev + 1);

        // Simulator presets engine
        if (isSimulating) {
          let nextSpeed = speed;
          if (activePreset === 'city') {
            // Cycle city cruise 16-24 km/h
            const elapsed = rideTime + 1;
            const raw = 20 + Math.sin(elapsed / 8) * 3.5 + (Math.random() * 0.4 - 0.2);
            nextSpeed = Number(Math.max(0, raw).toFixed(1));
            setSpeed(nextSpeed);
            // Occasional elevation increment
            if (Math.random() > 0.82) {
              setElevation(prev => prev + 1);
            }
          } else if (activePreset === 'mountain') {
            // Slow steep climb 8-13 km/h
            const elapsed = rideTime + 1;
            const raw = 10.5 + Math.sin(elapsed / 12) * 2.2 + (Math.random() * 0.3 - 0.15);
            nextSpeed = Number(Math.max(0, raw).toFixed(1));
            setSpeed(nextSpeed);
            // Constant vertical gain
            setElevation(prev => Number((prev + 0.32 + Math.random() * 0.18).toFixed(1)));
          } else if (activePreset === 'sprint') {
            // Sprint velocity 38-51 km/h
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
            // Static Parking Speed 0 km/h
            setSpeed(0);
          }
          else if (activePreset === 'manual') {
            // Damped inertia drift to user speed slider/taps
            const diff = manualTargetSpeed - speed;
            const step = diff * 0.18;
            nextSpeed = Number((speed + step).toFixed(1));
            if (Math.abs(nextSpeed - manualTargetSpeed) < 0.2) {
              nextSpeed = manualTargetSpeed;
            }
            setSpeed(nextSpeed);
          }

          // Peak Speed Capture
          setMaxSpeed(prev => Math.max(prev, nextSpeed));

          // Trip distance calculation
          const kmGained = nextSpeed / 3600; // km/s
          setDistance(prev => prev + kmGained);

          // Calorie rate simulation
          const calPerSec = 0.02 + (nextSpeed * 0.007);
          setCalories(prev => prev + calPerSec);
        } else {
          // GPS Mode: Calories estimation
          const calPerSec = 0.02 + (speed * 0.007);
          setCalories(prev => prev + calPerSec);
        }
      } else {
        // Safe deceleration when paused
        if (speed > 0) {
          setSpeed(prev => {
            const next = Number((prev * 0.78).toFixed(1));
            return next < 0.2 ? 0 : next;
          });
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isTracking, isSimulating, activePreset, speed, rideTime, manualTargetSpeed, batterySimulatedCharge]);

  // --- RIDE CONTROLS ---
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
      await Share.share({
        message: statsMessage,
      });
    } catch (error) {
      console.log('Sharing error:', error);
    }
  };

  // --- UTILITY FORMATTERS ---
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatClock = (date: Date) => {
    const hrs = date.getHours().toString().padStart(2, '0');
    const mins = date.getMinutes().toString().padStart(2, '0');
    return `${hrs}:${mins}`;
  };

  // --- SCI-FI SUPERBIKE LOGIC ---
  const batteryPct = Math.round(realBatteryLevel * 100);
  const isBatteryCharging = realBatteryState === Battery.BatteryState.CHARGING || batterySimulatedCharge;

  // Gear mapping: N if stopped, 1-5 based on speed
  const getGear = () => {
    if (speed === 0) return 'N';

    return 'D';
  };

  // Color theme variables (Sleek dark racing mode cockpit)
  const isDark = theme.background === '#000000';
  const neonCyan = '#00F2FE'; // Cyberpunk Cyan
  const highlightGreen = '#00FF87'; // Neon Green
  const neonRed = '#FF1744'; // Redline Red
  const secondaryAccent = '#FF8C00'; // Amber/Orange
  const darkCardColor = 'rgba(12, 13, 18, 0.95)';
  const borderGrey = 'rgba(255, 255, 255, 0.08)';

  // Build the LCD speedometer bar segments: 1 segment = 0.5 km/h.
  const tachoMaxSpeedKmh = 60;
  const speedPerSegmentKmh = 0.5;
  const redlineSpeedKmh = 40;
  const totalSegments = tachoMaxSpeedKmh / speedPerSegmentKmh;
  const redlineSegmentStart = redlineSpeedKmh / speedPerSegmentKmh;
  const filledSegments = Math.min(totalSegments, Math.round(speed / speedPerSegmentKmh));

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  return (
    <ThemedView style={[styles.container]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.cockpitPanel}>

          {/* ======================================================== */}
          {/* 1. TOP HEADER SECTION (SPEED & GEAR ON LEFT, TIME & BATTERY ON RIGHT) */}
          {/* ======================================================== */}
          <View style={styles.topDashboardRow}>

            {/* LEFT: SPEED & GEAR BOX */}
            <View style={styles.speedAndGearContainer}>
              <View style={styles.speedDisplayBlock}>
                <ThemedText style={styles.speedBigText}>
                  {Math.floor(speed)}
                  <ThemedText style={styles.speedDecimalText}>
                    .{Math.round((speed % 1) * 10)}
                  </ThemedText>
                </ThemedText>
                <ThemedText style={styles.speedUnitText} type="code">
                  km/h
                </ThemedText>
              </View>

              {/* GEAR INDICATOR (BMW STYLE) */}
              <View style={[styles.gearIndicatorBorder, { borderColor: neonCyan }]}>
                <ThemedText style={styles.gearLabel} type="code">
                  GEAR
                </ThemedText>
                <ThemedText style={[styles.gearValueText, { color: getGear() === 'N' ? highlightGreen : neonCyan }]}>
                  {getGear()}
                </ThemedText>
              </View>

              {/* DTC/SIM LABEL */}
              <View style={styles.dtcBadge}>
                <ThemedText style={styles.dtcLabel} type="code">DTC</ThemedText>
                <View style={[styles.dtcStatusIndicator, { backgroundColor: isSimulating ? highlightGreen : neonCyan }]} />
              </View>
            </View>

            {/* RIGHT: TIME & DEVICE BATTERY */}
            <View style={styles.timeAndBatteryContainer}>

              {/* Connection / Racing Mode Tag */}
              <ThemedText style={styles.racingModeTag} type="code">
                {isSimulating ? 'SIM ACTIVE' : 'RACE GPS'}
              </ThemedText>

              {/* Time display */}
              <ThemedText style={styles.digitalClock}>
                {formatClock(currentTime)}
              </ThemedText>

              {/* Battery Widget */}
              <View style={styles.batteryCockpitWidget}>
                {isBatteryCharging && (
                  <SymbolView
                    tintColor={highlightGreen}
                    name={{ ios: 'bolt.fill', android: 'flash_on', web: 'flash_on' }}
                    size={11}
                  />
                )}
                <View style={[styles.batteryShell, { borderColor: 'rgba(255,255,255,0.4)' }]}>
                  <View
                    style={[
                      styles.batteryFill,
                      {
                        width: `${Math.max(4, batteryPct * 0.88)}%`,
                        backgroundColor: isBatteryCharging
                          ? highlightGreen
                          : batteryPct > 20
                            ? neonCyan
                            : neonRed,
                      },
                    ]}
                  />
                </View>
                <ThemedText style={styles.batteryText} type="code">
                  {batteryPct}%
                </ThemedText>
              </View>

            </View>
          </View>

          {/* ======================================================== */}
          {/* 2. CENTER SECTION: TACHOMETER SPEED BAR & ELEVATION POD */}
          {/* ======================================================== */}
          <View style={styles.centerDashboardLayout}>

            {/* PROGRESSIVE SKEWED TACHOMETER SPEED BAR */}
            <View style={styles.tachometerContainer}>

              {/* Speed reference labels */}
              <View style={styles.tachoReferenceRow}>
                <ThemedText style={styles.tachoRefText} type="code">0</ThemedText>
                <ThemedText style={styles.tachoRefText} type="code">10</ThemedText>
                <ThemedText style={styles.tachoRefText} type="code">20</ThemedText>
                <ThemedText style={styles.tachoRefText} type="code">30</ThemedText>
                <ThemedText style={[styles.tachoRefText, { color: neonRed }]} type="code">40</ThemedText>
                <ThemedText style={[styles.tachoRefText, { color: neonRed }]} type="code">50</ThemedText>
                <ThemedText style={[styles.tachoRefText, { color: neonRed, marginRight: 15 }]} type="code">60</ThemedText>
              </View>

              {/* SKEWED LCD TACHOMETER SHIELD */}
              <View style={[styles.tachoLcdFrame, { borderColor: borderGrey }]}>
                {Array.from({ length: totalSegments }).map((_, idx) => {
                  const isFilled = idx < filledSegments;
                  const isRedline = idx >= redlineSegmentStart;

                  // Progress height gets taller towards the right
                  const segmentHeight = 24 + (idx / totalSegments) * 22;

                  return (
                    <View
                      key={idx}
                      style={[
                        styles.tachoBarSegment,
                        {
                          height: segmentHeight,
                          backgroundColor: isFilled
                            ? (isRedline ? neonRed : neonCyan)
                            : 'rgba(255, 255, 255, 0.04)',
                          borderColor: isFilled
                            ? 'rgba(0,0,0,0.3)'
                            : 'rgba(255,255,255,0.01)',
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <View style={styles.tachoLabelRow}>
                <ThemedText style={styles.tachoSubLabel} type="code">
                  0.5 KMH / BAR | REDLINE 40
                </ThemedText>
                {speed >= redlineSpeedKmh && (
                  <ThemedText style={styles.redlineWarning} type="code">
                    SPEED REDLINE
                  </ThemedText>
                )}
              </View>
            </View>

            {/* RIGHT SIDE: ELEVATION GAUGE (UNDER THE REDLINE ZONE) */}
            <View style={styles.elevationPodContainer}>
              <View style={[styles.elevationCircularTrack, { borderColor: borderGrey }]}>
                {/* Simulated partial arc ring */}
                <View style={[styles.elevationCircularFill, { borderColor: speed > 40 ? neonRed : neonCyan }]} />

                <View style={styles.elevationPodInner}>
                  <ThemedText style={styles.elevationValue} type="code">
                    {Math.round(elevation)}
                  </ThemedText>
                  <ThemedText style={styles.elevationUnit} type="code">
                    m
                  </ThemedText>
                  <ThemedText style={styles.elevationLabel} type="code">
                    ALTITUDE
                  </ThemedText>
                </View>
              </View>
            </View>

          </View>

          {/* ======================================================== */}
          {/* 3. BOTTOM SECTION: COMPARTMENTALIZED LAP-TIMER STYLE STATS */}
          {/* ======================================================== */}
          <View style={[styles.slantedLapTimerDock, { borderColor: borderGrey }]}>

            {/* DISTANCE */}
            <View style={styles.lapTimerColumn}>
              <ThemedText style={styles.lapLabel} type="code">DIST</ThemedText>
              <ThemedText style={styles.lapValue}>
                {distance.toFixed(2)}
                <ThemedText style={styles.lapUnit}> km</ThemedText>
              </ThemedText>
            </View>

            <View style={styles.slantedDivider} />

            {/* CALORIES */}
            <View style={styles.lapTimerColumn}>
              <ThemedText style={styles.lapLabel} type="code">CAL</ThemedText>
              <ThemedText style={styles.lapValue}>
                {Math.round(calories)}
                <ThemedText style={styles.lapUnit}> kcal</ThemedText>
              </ThemedText>
            </View>

            <View style={styles.slantedDivider} />

            {/* AVG SPEED */}
            <View style={styles.lapTimerColumn}>
              <ThemedText style={styles.lapLabel} type="code">AVG</ThemedText>
              <ThemedText style={styles.lapValue}>
                {(rideTime > 0 ? (distance / (rideTime / 3600)) : 0).toFixed(1)}
                <ThemedText style={styles.lapUnit}> kmh</ThemedText>
              </ThemedText>
            </View>

            <View style={styles.slantedDivider} />

            {/* MAX SPEED */}
            <View style={styles.lapTimerColumn}>
              <ThemedText style={styles.lapLabel} type="code">MAX</ThemedText>
              <ThemedText style={styles.lapValue}>
                {maxSpeed.toFixed(1)}
                <ThemedText style={styles.lapUnit}> kmh</ThemedText>
              </ThemedText>
            </View>

            <View style={styles.slantedDivider} />

            {/* RIDE TIME */}
            <View style={[styles.lapTimerColumn, { flex: 1.2 }]}>
              <ThemedText style={styles.lapLabel} type="code">RIDE TIME</ThemedText>
              <ThemedText style={[styles.lapValue, { fontFamily: Fonts.mono, color: highlightGreen }]}>
                {formatTime(rideTime)}
              </ThemedText>
            </View>

          </View>

          {/* ======================================================== */}
          {/* 4. RIDE SESSION SYSTEM & SIMULATION DRAWER */}
          {/* ======================================================== */}
          <ScrollView
            style={[styles.drawerScrollContainer, { backgroundColor: '#000000' }]}
            contentContainerStyle={styles.drawerInnerContainer}
          >
            <Pressable
              onPress={() => setShowControls(prev => !prev)}
              style={styles.toggleControlsBtn}
            >
              <ThemedText style={{ color: neonCyan }} type="code">
                {showControls ? '▼ COLLAPSE SYSTEM CONTROL' : '▲ EXPAND SYSTEM CONTROL'}
              </ThemedText>
            </Pressable>

            {showControls && (
              <View style={[styles.systemControlsBox, { borderColor: borderGrey }]}>

                {/* SYSTEM ENGINE STATUS */}
                <View style={styles.engineControlsRow}>
                  <View>
                    <ThemedText type="smallBold">SYSTEM ENGINE MODES</ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary, fontSize: 12 }}>
                      Toggle native GPS sensors vs custom simulations
                    </ThemedText>
                  </View>
                  <View style={styles.engineSwitchGroup}>
                    <ThemedText type="code" style={{ marginRight: 6 }}>SIMULATOR</ThemedText>
                    <Switch
                      value={isSimulating}
                      onValueChange={(val) => {
                        setIsSimulating(val);
                        setSpeed(0);
                      }}
                      thumbColor={isSimulating ? neonCyan : theme.textSecondary}
                      trackColor={{ false: 'rgba(255,255,255,0.1)', true: 'rgba(0, 242, 254, 0.3)' }}
                    />
                  </View>
                </View>

                {isSimulating ? (
                  <View style={{ gap: Spacing.two }}>
                    {/* Simulated Ride Presets */}
                    <View style={styles.presetsRow}>
                      <Pressable
                        onPress={() => setActivePreset('city')}
                        style={[
                          styles.presetPill,
                          activePreset === 'city' && { backgroundColor: 'rgba(0, 242, 254, 0.15)', borderColor: neonCyan },
                          { borderColor: borderGrey }
                        ]}
                      >
                        <ThemedText style={activePreset === 'city' ? { color: neonCyan } : { color: theme.textSecondary }} type="code">
                          🏙️ City
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        onPress={() => setActivePreset('mountain')}
                        style={[
                          styles.presetPill,
                          activePreset === 'mountain' && { backgroundColor: 'rgba(255, 140, 0, 0.15)', borderColor: secondaryAccent },
                          { borderColor: borderGrey }
                        ]}
                      >
                        <ThemedText style={activePreset === 'mountain' ? { color: secondaryAccent } : { color: theme.textSecondary }} type="code">
                          ⛰️ Climb
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        onPress={() => setActivePreset('sprint')}
                        style={[
                          styles.presetPill,
                          activePreset === 'sprint' && { backgroundColor: 'rgba(255, 23, 68, 0.15)', borderColor: neonRed },
                          { borderColor: borderGrey }
                        ]}
                      >
                        <ThemedText style={activePreset === 'sprint' ? { color: neonRed } : { color: theme.textSecondary }} type="code">
                          ⚡ Sprint
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        onPress={() => setActivePreset('parking')}
                        style={[
                          styles.presetPill,
                          activePreset === 'parking' && { backgroundColor: 'rgba(255, 23, 68, 0.15)', borderColor: neonRed },
                          { borderColor: borderGrey }
                        ]}
                      >
                        <ThemedText style={activePreset === 'parking' ? { color: neonRed } : { color: theme.textSecondary }} type="code">
                          🅿️ Parking
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          setActivePreset('manual');
                          setSpeed(manualTargetSpeed);
                        }}
                        style={[
                          styles.presetPill,
                          activePreset === 'manual' && { backgroundColor: 'rgba(0, 242, 254, 0.15)', borderColor: neonCyan },
                          { borderColor: borderGrey }
                        ]}
                      >
                        <ThemedText style={activePreset === 'manual' ? { color: neonCyan } : { color: theme.textSecondary }} type="code">
                          🎮 Manual
                        </ThemedText>
                      </Pressable>
                    </View>

                    {/* Manual gas/brake pedals */}
                    {activePreset === 'manual' && (
                      <View style={styles.pedalsContainer}>
                        <Pressable
                          onPressIn={() => setManualTargetSpeed(prev => Math.max(0, prev - 5))}
                          style={({ pressed }) => [
                            styles.pedalBtn,
                            { borderColor: neonRed, backgroundColor: pressed ? 'rgba(255, 23, 68, 0.15)' : 'transparent' }
                          ]}
                        >
                          <ThemedText style={{ color: neonRed }} type="code">🛑 BRAKE (-5 km/h)</ThemedText>
                        </Pressable>

                        <Pressable
                          onPressIn={() => setManualTargetSpeed(prev => Math.min(60, prev + 5))}
                          style={({ pressed }) => [
                            styles.pedalBtn,
                            { borderColor: highlightGreen, backgroundColor: pressed ? 'rgba(0, 255, 135, 0.15)' : 'transparent' }
                          ]}
                        >
                          <ThemedText style={{ color: highlightGreen }} type="code">⚡ GAS (+5 km/h)</ThemedText>
                        </Pressable>
                      </View>
                    )}

                    {/* Charger simulation */}
                    <View style={styles.chargerSimRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
                        <SymbolView
                          tintColor={highlightGreen}
                          name={{ ios: 'bolt.fill', android: 'flash_on', web: 'flash_on' }}
                          size={13}
                        />
                        <ThemedText type="code">SIMULATE DEVICE CHARGER</ThemedText>
                      </View>
                      <Switch
                        value={batterySimulatedCharge}
                        onValueChange={setBatterySimulatedCharge}
                        thumbColor={batterySimulatedCharge ? highlightGreen : theme.textSecondary}
                        trackColor={{ false: 'rgba(255,255,255,0.1)', true: 'rgba(0, 255, 135, 0.3)' }}
                      />
                    </View>
                  </View>
                ) : (
                  <View style={styles.gpsInfoBox}>
                    <ThemedText type="small" style={{ color: theme.textSecondary, lineHeight: 18 }}>
                      📡 GPS Tracking uses your phone&apos;s native GPS sensors to record live speed, altitude, and compute real-world cycling distance.
                    </ThemedText>
                    {locationPermission === 'denied' && (
                      <ThemedText type="code" style={{ color: neonRed, marginTop: 4 }}>
                        ⚠️ Location permissions denied! Please enable location access in settings.
                      </ThemedText>
                    )}
                  </View>
                )}

                {/* TRIP ACTIONS BUTTON DOCK */}
                <View style={styles.actionsDock}>
                  {/* Reset */}
                  <Pressable
                    onPress={handleReset}
                    style={({ pressed }) => [
                      styles.dockActionBtn,
                      { borderColor: borderGrey },
                      pressed && { opacity: 0.6 }
                    ]}
                  >
                    <SymbolView
                      tintColor={resetConfirmation ? neonRed : theme.text}
                      name={{ ios: 'arrow.counterclockwise', android: 'refresh', web: 'refresh' }}
                      size={15}
                    />
                    <ThemedText style={[styles.dockBtnText, resetConfirmation && { color: neonRed }]} type="code">
                      {resetConfirmation ? 'RESET?' : 'RESET'}
                    </ThemedText>
                  </Pressable>

                  {/* Start/Pause */}
                  <Pressable
                    onPress={handleStartPause}
                    style={({ pressed }) => [
                      styles.dockActionBtnPrimary,
                      { backgroundColor: isTracking ? neonRed : highlightGreen },
                      pressed && { opacity: 0.8 }
                    ]}
                  >
                    <SymbolView
                      tintColor="#000000"
                      name={isTracking
                        ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                        : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                      }
                      size={16}
                    />
                    <ThemedText style={[styles.dockBtnText, { color: '#000000', fontWeight: 'bold' }]} type="code">
                      {isTracking ? 'PAUSE' : 'START SESSION'}
                    </ThemedText>
                  </Pressable>

                  {/* Share */}
                  <Pressable
                    onPress={handleShare}
                    disabled={rideTime === 0}
                    style={({ pressed }) => [
                      styles.dockActionBtn,
                      { borderColor: borderGrey },
                      rideTime === 0 && { opacity: 0.3 },
                      pressed && { opacity: 0.6 }
                    ]}
                  >
                    <SymbolView
                      tintColor={theme.text}
                      name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
                      size={15}
                    />
                    <ThemedText style={styles.dockBtnText} type="code">
                      SHARE
                    </ThemedText>
                  </Pressable>
                </View>

              </View>
            )}

            <View style={{ height: BottomTabInset + Spacing.two }} />
          </ScrollView>

        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // S1000RR background style
  },
  safeArea: {
    flex: 1,
  },
  cockpitPanel: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    justifyContent: 'flex-start',
    gap: Spacing.two,
  },
  topDashboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  speedAndGearContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  speedDisplayBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    width: 150
  },
  speedBigText: {
    fontFamily: Fonts.mono,
    fontSize: 56,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 60,
  },
  speedDecimalText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
  },
  speedUnitText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginLeft: 4,
    fontStyle: 'italic',
    textTransform: 'lowercase',
  },
  gearIndicatorBorder: {
    borderWidth: 2,
    borderRadius: 6,
    width: 44,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  gearLabel: {
    fontSize: 7,
    opacity: 0.6,
    color: '#ffffff',
    lineHeight: 8,
  },
  gearValueText: {
    fontFamily: Fonts.mono,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 24,
    marginTop: -2,
  },
  dtcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  dtcLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#ffffff',
    opacity: 0.8,
  },
  dtcStatusIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  timeAndBatteryContainer: {
    alignItems: 'flex-end',
    gap: 3,
  },
  racingModeTag: {
    fontSize: 9,
    color: '#00F2FE',
    letterSpacing: 1.5,
    fontWeight: 'bold',
  },
  digitalClock: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: Fonts.mono,
  },
  batteryCockpitWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  batteryShell: {
    width: 22,
    height: 10,
    borderWidth: 1,
    borderRadius: 1.5,
    padding: 0.6,
    justifyContent: 'flex-start',
    alignItems: 'center',
    flexDirection: 'row',
  },
  batteryFill: {
    height: '100%',
    borderRadius: 0.5,
  },
  batteryText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  centerDashboardLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
  tachometerContainer: {
    flex: 1,
    marginRight: Spacing.three,
  },
  tachoReferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 2,
  },
  tachoRefText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: 'bold',
    opacity: 0.8,
  },
  tachoLcdFrame: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.01)',
    borderRadius: 8,
    borderWidth: 1,
    // Racing tacho forward lean angle skew!
    transform: [{ skewX: '-15deg' }],
  },
  tachoBarSegment: {
    width: '0.55%',
    borderRadius: 1,
  },
  tachoLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  tachoSubLabel: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.5,
  },
  redlineWarning: {
    fontSize: 8,
    color: '#FF1744',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  elevationPodContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  elevationCircularTrack: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.01)',
  },
  elevationCircularFill: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
    transform: [{ rotate: '45deg' }],
    opacity: 0.8,
  },
  elevationPodInner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  elevationValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    lineHeight: 20,
  },
  elevationUnit: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 10,
  },
  elevationLabel: {
    fontSize: 6,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: 'bold',
    marginTop: 2,
  },
  slantedLapTimerDock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0c0d12',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    marginTop: Spacing.one,
  },
  lapTimerColumn: {
    flex: 1,
    alignItems: 'flex-start',
    paddingLeft: Spacing.one,
  },
  lapLabel: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  lapValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  lapUnit: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: 'normal',
  },
  slantedDivider: {
    width: 1.5,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    transform: [{ skewX: '-15deg' }],
  },
  drawerScrollContainer: {
    flex: 1,
    marginTop: Spacing.one,
  },
  drawerInnerContainer: {
    paddingBottom: Spacing.six,
  },
  toggleControlsBtn: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.one,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 6,
    marginVertical: Spacing.one,
  },
  systemControlsBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  engineControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    paddingBottom: Spacing.two,
  },
  engineSwitchGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  presetPill: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two + 4,
  },
  pedalsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  pedalBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chargerSimRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  gpsInfoBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 8,
    padding: Spacing.two,
  },
  actionsDock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  dockActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: Spacing.two,
    gap: 6,
  },
  dockActionBtnPrimary: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    paddingVertical: Spacing.two,
    gap: 6,
  },
  dockBtnText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
