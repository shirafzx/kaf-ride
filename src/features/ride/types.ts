import type * as Battery from 'expo-battery';

export type ActivePreset = 'city' | 'mountain' | 'sprint' | 'manual' | 'parking';

export type CockpitColors = {
  neonCyan: string;
  highlightGreen: string;
  neonRed: string;
  secondaryAccent: string;
  borderGrey: string;
};

export type BatteryState = Battery.BatteryState;
