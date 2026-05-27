import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { styles } from '../styles';
import type { CockpitColors } from '../types';

type ElevationPodProps = {
  colors: CockpitColors;
  elevation: number;
  isPortrait?: boolean;
  speed: number;
};

export function ElevationPod({ colors, elevation, isPortrait = false, speed }: ElevationPodProps) {
  return (
    <View style={[styles.elevationPodContainer, isPortrait && styles.elevationPodContainerPortrait]}>
      <View style={[styles.elevationCircularTrack, isPortrait && styles.elevationCircularTrackPortrait, { borderColor: colors.borderGrey }]}>
        <View style={[styles.elevationCircularFill, isPortrait && styles.elevationCircularFillPortrait, { borderColor: speed > 40 ? colors.neonRed : colors.neonCyan }]} />

        <View style={styles.elevationPodInner}>
          <ThemedText style={[styles.elevationValue, isPortrait && styles.elevationValuePortrait]} type="code">
            {Math.round(elevation)}
          </ThemedText>
          <ThemedText style={styles.elevationUnit} type="code">
            m
          </ThemedText>
          <ThemedText style={[styles.elevationLabel, isPortrait && styles.elevationLabelPortrait]} type="code">
            ELEVATION
          </ThemedText>
        </View>
      </View>
    </View>
  );
}
