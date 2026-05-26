import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { formatTime } from '../formatters';
import { styles } from '../styles';
import type { CockpitColors } from '../types';

type StatsDockProps = {
  calories: number;
  colors: CockpitColors;
  distance: number;
  maxSpeed: number;
  rideTime: number;
};

export function StatsDock({ calories, colors, distance, maxSpeed, rideTime }: StatsDockProps) {
  const averageSpeed = rideTime > 0 ? distance / (rideTime / 3600) : 0;

  return (
    <View style={[styles.slantedLapTimerDock, { borderColor: colors.borderGrey }]}>
      <StatColumn label="DIST" value={distance.toFixed(2)} unit="km" />
      <View style={styles.slantedDivider} />
      <StatColumn label="CAL" value={Math.round(calories)} unit="kcal" />
      <View style={styles.slantedDivider} />
      <StatColumn label="AVG" value={averageSpeed.toFixed(1)} unit="kmh" />
      <View style={styles.slantedDivider} />
      <StatColumn label="MAX" value={maxSpeed.toFixed(1)} unit="kmh" />
      <View style={styles.slantedDivider} />
      <View style={[styles.lapTimerColumn, styles.rideTimeColumn]}>
        <ThemedText style={styles.lapLabel} type="code">RIDE TIME</ThemedText>
        <ThemedText style={[styles.lapValue, styles.rideTimeValue]}>
          {formatTime(rideTime)}
        </ThemedText>
      </View>
    </View>
  );
}

type StatColumnProps = {
  label: string;
  unit: string;
  value: number | string;
};

function StatColumn({ label, unit, value }: StatColumnProps) {
  return (
    <View style={styles.lapTimerColumn}>
      <ThemedText style={styles.lapLabel} type="code">{label}</ThemedText>
      <ThemedText style={styles.lapValue}>
        {value}
        <ThemedText style={styles.lapUnit}> {unit}</ThemedText>
      </ThemedText>
    </View>
  );
}
