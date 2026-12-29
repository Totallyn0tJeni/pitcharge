import type { BatteryStatus } from '../logic/types.ts';

export const colors = {
  background: '#F2F3F6',
  card: '#FFFFFF',
  ink: '#14161B',
  muted: '#646B78',
  faint: '#9AA1AD',
  line: '#E4E7EC',
  night: '#14161B',
  night2: '#2B303B',
  accent: '#F5B700', // charge yellow
  accentSoft: '#FFE38A',
  accentInk: '#1B1500',
  blue: '#2457E6',
  danger: '#C62828',
  warningBackground: '#FFF4D6',
  warningInk: '#6B4E00',
};

export const shadow = {
  shadowColor: '#0B1020',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

export const statusColor: Record<BatteryStatus, { background: string; ink: string; solid: string }> = {
  onRobot: { background: '#E3EBFF', ink: '#1A3FA8', solid: '#2457E6' },
  ready: { background: '#DDF5E6', ink: '#11663A', solid: '#1E9E57' },
  coolingDown: { background: '#DDEFFF', ink: '#0E3A66', solid: '#3A8DDE' },
  charging: { background: '#FFF1C2', ink: '#5C4300', solid: '#F5B700' },
  needsCharge: { background: '#FFE4DE', ink: '#7A1C0E', solid: '#E2553D' },
  retired: { background: '#ECEEF2', ink: '#646B78', solid: '#9AA1AD' },
};

/** Icon names from the Material Community set that ships with Expo. */
export const statusIcon: Record<BatteryStatus, string> = {
  onRobot: 'robot-industrial',
  ready: 'battery-high',
  coolingDown: 'timer-sand',
  charging: 'battery-charging-high',
  needsCharge: 'battery-alert-variant-outline',
  retired: 'archive-outline',
};
