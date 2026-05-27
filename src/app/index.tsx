import { useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { CockpitHeader, ControlsDrawer, ElevationPod, StatsDock, Tachometer, cockpitColors, styles, useRideSession } from '@/features/ride';
import { useTheme } from '@/hooks/use-theme';
import { ScrollView, View } from '@/tw';

export default function SpeedometerScreen() {
  const theme = useTheme();
  const ride = useRideSession();
  const { height, width } = useWindowDimensions();
  const isPortrait = height > width;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView
          className="flex-1 bg-black"
          contentContainerClassName="gap-3 p-2"
          style={styles.screenScroll}
          contentContainerStyle={styles.screenScrollContent}
        >
          <View style={[styles.displayBezel, isPortrait && styles.displayBezelPortrait, { minHeight: height - 32 }]}>
            <View style={[styles.cockpitPanel, isPortrait && styles.cockpitPanelPortrait]}>
              <CockpitHeader
                batterySimulatedCharge={ride.batterySimulatedCharge}
                colors={cockpitColors}
                currentTime={ride.currentTime}
                gear={ride.getGear()}
                isSimulating={ride.isSimulating}
                realBatteryLevel={ride.realBatteryLevel}
                realBatteryState={ride.realBatteryState}
                speed={ride.speed}
                isPortrait={isPortrait}
              />

              <View style={[styles.centerDashboardLayout, isPortrait && styles.centerDashboardLayoutPortrait]}>
                <Tachometer colors={cockpitColors} speed={ride.speed} isPortrait={isPortrait} />
                <ElevationPod colors={cockpitColors} elevation={ride.elevation} speed={ride.speed} isPortrait={isPortrait} />
              </View>

              <StatsDock
                calories={ride.calories}
                colors={cockpitColors}
                distance={ride.distance}
                maxSpeed={ride.maxSpeed}
                rideTime={ride.rideTime}
                isPortrait={isPortrait}
              />
            </View>
          </View>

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
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
