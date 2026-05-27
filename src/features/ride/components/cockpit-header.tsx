import * as Battery from "expo-battery";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { ThemedText } from "@/components/themed-text";

import { formatClock } from "../formatters";
import { styles } from "../styles";
import type { CockpitColors } from "../types";

type CockpitHeaderProps = {
  batterySimulatedCharge: boolean;
  colors: CockpitColors;
  currentTime: Date;
  gear: string;
  isSimulating: boolean;
  isPortrait?: boolean;
  realBatteryLevel: number;
  realBatteryState: Battery.BatteryState;
  speed: number;
};

export function CockpitHeader({
  batterySimulatedCharge,
  colors,
  currentTime,
  gear,
  isSimulating,
  isPortrait = false,
  realBatteryLevel,
  realBatteryState,
  speed,
}: CockpitHeaderProps) {
  const batteryPct = Math.round(realBatteryLevel * 100);
  const isBatteryCharging =
    realBatteryState === Battery.BatteryState.CHARGING ||
    batterySimulatedCharge;

  return (
    <View style={[styles.topDashboardRow, isPortrait && styles.topDashboardRowPortrait]}>
      <View style={styles.speedAndGearContainer}>
        <View style={[styles.speedDisplayBlock, isPortrait && styles.speedDisplayBlockPortrait]}>
          <ThemedText style={[styles.speedBigText, isPortrait && styles.speedBigTextPortrait]}>
            {Math.floor(speed)}
            <ThemedText style={[styles.speedDecimalText, isPortrait && styles.speedDecimalTextPortrait]}>
              .{Math.round((speed % 1) * 10)}
            </ThemedText>
            <ThemedText style={[styles.speedUnitText, isPortrait && styles.speedUnitTextPortrait]} type="code">
              {" "}
              km/h
            </ThemedText>
          </ThemedText>
        </View>

        <View
          style={[styles.gearIndicatorBorder, { borderColor: colors.neonCyan }]}
        >
          <ThemedText style={styles.gearLabel} type="code">
            GEAR
          </ThemedText>
          <ThemedText
            style={[
              styles.gearValueText,
              isPortrait && styles.gearValueTextPortrait,
              { color: gear === "N" ? colors.highlightGreen : colors.neonCyan },
            ]}
          >
            {gear}
          </ThemedText>
        </View>

        <View style={styles.dtcBadge}>
          <ThemedText style={styles.dtcLabel} type="code">
            ACTIVED
          </ThemedText>
          <View
            style={[
              styles.dtcStatusIndicator,
              {
                backgroundColor: isSimulating
                  ? colors.highlightGreen
                  : colors.neonCyan,
              },
            ]}
          />
        </View>
      </View>

      <View style={[styles.timeAndBatteryContainer, isPortrait && styles.timeAndBatteryContainerPortrait]}>
        <ThemedText style={[styles.racingModeTag, isPortrait && styles.racingModeTagPortrait]} type="code">
          {isSimulating ? "SIM ACTIVE" : "RACE GPS"}
        </ThemedText>

        <ThemedText style={[styles.digitalClock, isPortrait && styles.digitalClockPortrait]}>
          {formatClock(currentTime)}
        </ThemedText>

        <View style={styles.batteryCockpitWidget}>
          {isBatteryCharging && (
            <SymbolView
              tintColor={colors.highlightGreen}
              name={{ ios: "bolt.fill", android: "flash_on", web: "flash_on" }}
              size={11}
            />
          )}
          <View
            style={[
              styles.batteryShell,
              { borderColor: "rgba(255,255,255,0.4)" },
            ]}
          >
            <View
              style={[
                styles.batteryFill,
                {
                  width: `${Math.max(4, batteryPct * 0.88)}%`,
                  backgroundColor: isBatteryCharging
                    ? colors.highlightGreen
                    : batteryPct > 20
                      ? colors.neonCyan
                      : colors.neonRed,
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
  );
}
