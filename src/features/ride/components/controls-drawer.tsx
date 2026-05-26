import { SymbolView } from 'expo-symbols';
import type { Dispatch, SetStateAction } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import { styles } from '../styles';
import type { ActivePreset, CockpitColors } from '../types';

type ControlsDrawerProps = {
  activePreset: ActivePreset;
  batterySimulatedCharge: boolean;
  colors: CockpitColors;
  handleReset: () => void;
  handleShare: () => void;
  handleStartPause: () => void;
  isSimulating: boolean;
  isTracking: boolean;
  locationPermission: string;
  resetConfirmation: boolean;
  rideTime: number;
  setActivePreset: (preset: ActivePreset) => void;
  setBatterySimulatedCharge: (value: boolean) => void;
  setManualTargetSpeed: Dispatch<SetStateAction<number>>;
  setShowControls: Dispatch<SetStateAction<boolean>>;
  setSimulationMode: (value: boolean) => void;
  showControls: boolean;
  startManualPreset: () => void;
  themeText: string;
  themeTextSecondary: string;
};

export function ControlsDrawer({
  activePreset,
  batterySimulatedCharge,
  colors,
  handleReset,
  handleShare,
  handleStartPause,
  isSimulating,
  isTracking,
  locationPermission,
  resetConfirmation,
  rideTime,
  setActivePreset,
  setBatterySimulatedCharge,
  setManualTargetSpeed,
  setShowControls,
  setSimulationMode,
  showControls,
  startManualPreset,
  themeText,
  themeTextSecondary,
}: ControlsDrawerProps) {
  return (
    <ScrollView
      style={styles.drawerScrollContainer}
      contentContainerStyle={styles.drawerInnerContainer}
    >
      <Pressable
        onPress={() => setShowControls(prev => !prev)}
        style={styles.toggleControlsBtn}
      >
        <ThemedText style={{ color: colors.neonCyan }} type="code">
          {showControls ? '▼ COLLAPSE SYSTEM CONTROL' : '▲ EXPAND SYSTEM CONTROL'}
        </ThemedText>
      </Pressable>

      {showControls && (
        <View style={[styles.systemControlsBox, { borderColor: colors.borderGrey }]}>
          <View style={styles.engineControlsRow}>
            <View>
              <ThemedText type="smallBold">SYSTEM ENGINE MODES</ThemedText>
              <ThemedText type="small" style={[styles.engineModeCaption, { color: themeTextSecondary }]}>
                Toggle native GPS sensors vs custom simulations
              </ThemedText>
            </View>
            <View style={styles.engineSwitchGroup}>
              <ThemedText type="code" style={styles.simulatorLabel}>SIMULATOR</ThemedText>
              <Switch
                value={isSimulating}
                onValueChange={setSimulationMode}
                thumbColor={isSimulating ? colors.neonCyan : themeTextSecondary}
                trackColor={{ false: 'rgba(255,255,255,0.1)', true: 'rgba(0, 242, 254, 0.3)' }}
              />
            </View>
          </View>

          {isSimulating ? (
            <View style={{ gap: Spacing.two }}>
              <View style={styles.presetsRow}>
                <PresetPill
                  activePreset={activePreset}
                  colors={colors}
                  label="🏙️ City"
                  onPress={() => setActivePreset('city')}
                  preset="city"
                  themeTextSecondary={themeTextSecondary}
                />
                <PresetPill
                  activePreset={activePreset}
                  activeColor={colors.secondaryAccent}
                  colors={colors}
                  label="⛰️ Climb"
                  onPress={() => setActivePreset('mountain')}
                  preset="mountain"
                  themeTextSecondary={themeTextSecondary}
                />
                <PresetPill
                  activePreset={activePreset}
                  activeColor={colors.neonRed}
                  colors={colors}
                  label="⚡ Sprint"
                  onPress={() => setActivePreset('sprint')}
                  preset="sprint"
                  themeTextSecondary={themeTextSecondary}
                />
                <PresetPill
                  activePreset={activePreset}
                  activeColor={colors.neonRed}
                  colors={colors}
                  label="🅿️ Parking"
                  onPress={() => setActivePreset('parking')}
                  preset="parking"
                  themeTextSecondary={themeTextSecondary}
                />
                <PresetPill
                  activePreset={activePreset}
                  colors={colors}
                  label="🎮 Manual"
                  onPress={startManualPreset}
                  preset="manual"
                  themeTextSecondary={themeTextSecondary}
                />
              </View>

              {activePreset === 'manual' && (
                <View style={styles.pedalsContainer}>
                  <Pressable
                    onPressIn={() => setManualTargetSpeed(prev => Math.max(0, prev - 5))}
                    style={({ pressed }) => [
                      styles.pedalBtn,
                      { borderColor: colors.neonRed, backgroundColor: pressed ? 'rgba(255, 23, 68, 0.15)' : 'transparent' },
                    ]}
                  >
                    <ThemedText style={{ color: colors.neonRed }} type="code">🛑 BRAKE (-5 km/h)</ThemedText>
                  </Pressable>

                  <Pressable
                    onPressIn={() => setManualTargetSpeed(prev => Math.min(60, prev + 5))}
                    style={({ pressed }) => [
                      styles.pedalBtn,
                      { borderColor: colors.highlightGreen, backgroundColor: pressed ? 'rgba(0, 255, 135, 0.15)' : 'transparent' },
                    ]}
                  >
                    <ThemedText style={{ color: colors.highlightGreen }} type="code">⚡ GAS (+5 km/h)</ThemedText>
                  </Pressable>
                </View>
              )}

              <View style={styles.chargerSimRow}>
                <View style={styles.chargerLabelGroup}>
                  <SymbolView
                    tintColor={colors.highlightGreen}
                    name={{ ios: 'bolt.fill', android: 'flash_on', web: 'flash_on' }}
                    size={13}
                  />
                  <ThemedText type="code">SIMULATE DEVICE CHARGER</ThemedText>
                </View>
                <Switch
                  value={batterySimulatedCharge}
                  onValueChange={setBatterySimulatedCharge}
                  thumbColor={batterySimulatedCharge ? colors.highlightGreen : themeTextSecondary}
                  trackColor={{ false: 'rgba(255,255,255,0.1)', true: 'rgba(0, 255, 135, 0.3)' }}
                />
              </View>
            </View>
          ) : (
            <View style={styles.gpsInfoBox}>
              <ThemedText type="small" style={[styles.gpsInfoText, { color: themeTextSecondary }]}>
                📡 GPS Tracking uses your phone&apos;s native GPS sensors to record live speed, altitude, and compute real-world cycling distance.
              </ThemedText>
              {locationPermission === 'denied' && (
                <ThemedText type="code" style={[styles.permissionWarning, { color: colors.neonRed }]}>
                  ⚠️ Location permissions denied! Please enable location access in settings.
                </ThemedText>
              )}
            </View>
          )}

          <View style={styles.actionsDock}>
            <Pressable
              onPress={handleReset}
              style={({ pressed }) => [
                styles.dockActionBtn,
                { borderColor: colors.borderGrey },
                pressed && { opacity: 0.6 },
              ]}
            >
              <SymbolView
                tintColor={resetConfirmation ? colors.neonRed : themeText}
                name={{ ios: 'arrow.counterclockwise', android: 'refresh', web: 'refresh' }}
                size={15}
              />
              <ThemedText style={[styles.dockBtnText, resetConfirmation && { color: colors.neonRed }]} type="code">
                {resetConfirmation ? 'RESET?' : 'RESET'}
              </ThemedText>
            </Pressable>

            <Pressable
              onPress={handleStartPause}
              style={({ pressed }) => [
                styles.dockActionBtnPrimary,
                { backgroundColor: isTracking ? colors.neonRed : colors.highlightGreen },
                pressed && { opacity: 0.8 },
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

            <Pressable
              onPress={handleShare}
              disabled={rideTime === 0}
              style={({ pressed }) => [
                styles.dockActionBtn,
                { borderColor: colors.borderGrey },
                rideTime === 0 && { opacity: 0.3 },
                pressed && { opacity: 0.6 },
              ]}
            >
              <SymbolView
                tintColor={themeText}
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
    </ScrollView>
  );
}

type PresetPillProps = {
  activeColor?: string;
  activePreset: ActivePreset;
  colors: CockpitColors;
  label: string;
  onPress: () => void;
  preset: ActivePreset;
  themeTextSecondary: string;
};

function PresetPill({
  activeColor,
  activePreset,
  colors,
  label,
  onPress,
  preset,
  themeTextSecondary,
}: PresetPillProps) {
  const color = activeColor ?? colors.neonCyan;
  const isActive = activePreset === preset;

  return (
    <Pressable
      onPress={onPress}
      style={[
        { borderColor: colors.borderGrey },
        isActive && { backgroundColor: getActiveBackground(color, colors), borderColor: color },
      ]}
    >
      <ThemedText style={{ color: isActive ? color : themeTextSecondary }} type="code">
        {label}
      </ThemedText>
    </Pressable>
  );
}

function getActiveBackground(color: string, colors: CockpitColors) {
  if (color === colors.neonRed) return 'rgba(255, 23, 68, 0.15)';
  if (color === colors.secondaryAccent) return 'rgba(255, 140, 0, 0.15)';
  return 'rgba(0, 242, 254, 0.15)';
}
