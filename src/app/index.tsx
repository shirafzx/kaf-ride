import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { CockpitHeader, ControlsDrawer, ElevationPod, StatsDock, Tachometer, cockpitColors, styles, useRideSession } from '@/features/ride';
import { useTheme } from '@/hooks/use-theme';

export default function SpeedometerScreen() {
  const theme = useTheme();
  const ride = useRideSession();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.cockpitPanel}>
          <CockpitHeader
            batterySimulatedCharge={ride.batterySimulatedCharge}
            colors={cockpitColors}
            currentTime={ride.currentTime}
            gear={ride.getGear()}
            isSimulating={ride.isSimulating}
            realBatteryLevel={ride.realBatteryLevel}
            realBatteryState={ride.realBatteryState}
            speed={ride.speed}
          />

          <View style={styles.centerDashboardLayout}>
            <Tachometer colors={cockpitColors} speed={ride.speed} />
            <ElevationPod colors={cockpitColors} elevation={ride.elevation} speed={ride.speed} />
          </View>

          <StatsDock
            calories={ride.calories}
            colors={cockpitColors}
            distance={ride.distance}
            maxSpeed={ride.maxSpeed}
            rideTime={ride.rideTime}
          />

          <ControlsDrawer
            activePreset={ride.activePreset}
            batterySimulatedCharge={ride.batterySimulatedCharge}
            colors={cockpitColors}
            handleReset={ride.handleReset}
            handleShare={ride.handleShare}
            handleStartPause={ride.handleStartPause}
            isSimulating={ride.isSimulating}
            isTracking={ride.isTracking}
            locationPermission={ride.locationPermission}
            resetConfirmation={ride.resetConfirmation}
            rideTime={ride.rideTime}
            setActivePreset={ride.setActivePreset}
            setBatterySimulatedCharge={ride.setBatterySimulatedCharge}
            setManualTargetSpeed={ride.setManualTargetSpeed}
            setShowControls={ride.setShowControls}
            setSimulationMode={ride.setSimulationMode}
            showControls={ride.showControls}
            startManualPreset={ride.startManualPreset}
            themeText={theme.text}
            themeTextSecondary={theme.textSecondary}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}
