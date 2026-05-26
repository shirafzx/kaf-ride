import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { styles } from '../styles';
import type { CockpitColors } from '../types';

type ElevationPodProps = {
  colors: CockpitColors;
  elevation: number;
  speed: number;
};

export function ElevationPod({ colors, elevation, speed }: ElevationPodProps) {
  return (
    <View style={styles.elevationPodContainer}>
      <View style={[styles.elevationCircularTrack, { borderColor: colors.borderGrey }]}>
        <View style={[styles.elevationCircularFill, { borderColor: speed > 40 ? colors.neonRed : colors.neonCyan }]} />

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
  );
}
