import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { formatTime } from '../formatters';
import { styles } from '../styles';
import type { CockpitColors } from '../types';

type StatsDockProps = {
  calories: number;
  colors: CockpitColors;
  distance: number;
  isPortrait?: boolean;
  maxSpeed: number;
  rideTime: number;
};

export function StatsDock({ calories, colors, distance, isPortrait = false, maxSpeed, rideTime }: StatsDockProps) {
  const averageSpeed = rideTime > 0 ? distance / (rideTime / 3600) : 0;

  return (
    <View style={[styles.slantedLapTimerDock, isPortrait && styles.slantedLapTimerDockPortrait, { borderColor: colors.borderGrey }]}>
      <StatColumn isPortrait={isPortrait} label="DIST" value={distance.toFixed(2)} unit="km" />
      <View style={styles.slantedDivider} />
      <StatColumn isPortrait={isPortrait} label="CAL" value={Math.round(calories)} unit="kcal" />
      <View style={styles.slantedDivider} />
      <StatColumn isPortrait={isPortrait} label="AVG" value={averageSpeed.toFixed(1)} unit="kmh" />
      <View style={styles.slantedDivider} />
      <StatColumn isPortrait={isPortrait} label="MAX" value={maxSpeed.toFixed(1)} unit="kmh" />
      <View style={styles.slantedDivider} />
      <View style={[styles.lapTimerColumn, isPortrait && styles.lapTimerColumnPortrait, styles.rideTimeColumn]}>
        <ThemedText style={[styles.lapLabel, isPortrait && styles.lapLabelPortrait]} type="code">RIDE TIME</ThemedText>
        <ThemedText style={[styles.lapValue, isPortrait && styles.lapValuePortrait, styles.rideTimeValue]}>
          {formatTime(rideTime)}
        </ThemedText>
      </View>
    </View>
  );
}

type StatColumnProps = {
  isPortrait: boolean;
  label: string;
  unit: string;
  value: number | string;
};

function StatColumn({ isPortrait, label, unit, value }: StatColumnProps) {
  return (
    <View style={[styles.lapTimerColumn, isPortrait && styles.lapTimerColumnPortrait]}>
      <ThemedText style={[styles.lapLabel, isPortrait && styles.lapLabelPortrait]} type="code">{label}</ThemedText>
      <ThemedText style={[styles.lapValue, isPortrait && styles.lapValuePortrait]}>
        {value}
        <ThemedText style={styles.lapUnit}> {unit}</ThemedText>
      </ThemedText>
    </View>
  );
}
