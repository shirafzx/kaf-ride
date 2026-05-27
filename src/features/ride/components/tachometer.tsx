import { View } from "react-native";

import { ThemedText } from "@/components/themed-text";

import { tachometerConfig } from "../constants";
import { styles } from "../styles";
import type { CockpitColors } from "../types";

type TachometerProps = {
  colors: CockpitColors;
  isPortrait?: boolean;
  speed: number;
};

export function Tachometer({ colors, isPortrait = false, speed }: TachometerProps) {
  const totalSegments =
    tachometerConfig.maxSpeedKmh / tachometerConfig.speedPerSegmentKmh;
  const redlineSegmentStart =
    tachometerConfig.redlineSpeedKmh / tachometerConfig.speedPerSegmentKmh;
  const filledSegments = Math.min(
    totalSegments,
    Math.ceil(speed / tachometerConfig.speedPerSegmentKmh)
  );

  return (
    <View style={[styles.tachometerContainer, isPortrait && styles.tachometerContainerPortrait]}>
      <View style={[styles.tachoReferenceRow, isPortrait && styles.tachoReferenceRowPortrait]}>
        {tachometerConfig.referenceMarks.map((mark) => (
          <ThemedText
            key={mark}
            style={[
              styles.tachoRefText,
              isPortrait && styles.tachoRefTextPortrait,
              mark >= tachometerConfig.redlineSpeedKmh && {
                color: colors.neonRed,
              },
              mark === 0
                ? styles.tachoRefTextStart
                : mark === tachometerConfig.maxSpeedKmh
                  ? styles.tachoRefTextEnd
                  : {
                      left: `${(mark / tachometerConfig.maxSpeedKmh) * 100}%`,
                      marginLeft: -10,
                    },
            ]}
            type="code"
          >
            {mark}
          </ThemedText>
        ))}
      </View>

      <View style={[styles.tachoLcdFrame, isPortrait && styles.tachoLcdFramePortrait, { borderColor: colors.borderGrey }]}>
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const isFilled = idx < filledSegments;
          const isRedline = idx >= redlineSegmentStart;
          // const segmentHeight = 24 + (idx / totalSegments) * 80;
          const segmentHeight = isPortrait ? 52 : 70;

          return (
            <View
              key={idx}
              style={[
                styles.tachoBarSegment,
                {
                  height: segmentHeight,
                  backgroundColor: isFilled
                    ? isRedline
                      ? colors.neonRed
                      : colors.neonCyan
                    : "rgba(255, 255, 255, 0.04)",
                  borderColor: isFilled
                    ? "rgba(0,0,0,0.3)"
                    : "rgba(255,255,255,0.01)",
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
        {speed >= tachometerConfig.redlineSpeedKmh && (
          <ThemedText style={styles.redlineWarning} type="code">
            SPEED REDLINE
          </ThemedText>
        )}
      </View>
    </View>
  );
}
