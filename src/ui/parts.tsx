import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { BatteryStatus } from '../logic/types.ts';
import { STATUS_LABEL } from '../logic/insights.ts';
import { colors, shadow, statusColor, statusIcon } from './theme.ts';

export function Icon({ name, size = 22, color = colors.ink }: { name: string; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name as keyof typeof MaterialCommunityIcons.glyphMap} size={size} color={color} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'dark' | 'light' | 'plain' | 'danger';
  icon?: string;
  disabled?: boolean;
}) {
  const look = {
    primary: { background: colors.accent, ink: colors.accentInk, border: colors.accent },
    dark: { background: colors.night, ink: colors.accent, border: colors.night },
    light: { background: '#FFFFFF', ink: colors.ink, border: '#FFFFFF' },
    plain: { background: colors.card, ink: colors.ink, border: colors.line },
    danger: { background: '#FDECEC', ink: colors.danger, border: '#FDECEC' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.background, borderColor: look.border },
        (pressed || disabled) && { opacity: 0.7, transform: [{ scale: 0.99 }] },
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={look.ink} /> : null}
      <Text style={[styles.buttonText, { color: look.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function StatusChip({ status }: { status: BatteryStatus }) {
  const c = statusColor[status];
  return (
    <View style={[styles.chip, { backgroundColor: c.background }]}>
      <Icon name={statusIcon[status]} size={14} color={c.ink} />
      <Text style={[styles.chipText, { color: c.ink }]}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

export function StatusBadge({ status, size = 44 }: { status: BatteryStatus; size?: number }) {
  const c = statusColor[status];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={statusIcon[status]} size={size * 0.55} color={c.solid} />
    </View>
  );
}

export function ProgressBar({ value, color, track = colors.line, height = 6 }: { value: number; color: string; track?: string; height?: number }) {
  const pct = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` as const;
  return (
    <View
      style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden', marginTop: 10 }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <View style={{ width: pct, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Warning({ text }: { text: string }) {
  return (
    <View style={styles.warning}>
      <Icon name="alert-circle-outline" size={18} color={colors.warningInk} />
      <Text style={styles.warningText}>{text}</Text>
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {right}
    </View>
  );
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    ...shadow,
  },
  button: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: { flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  chipText: { fontSize: 13, fontWeight: '700' },
  warning: { flexDirection: 'row', gap: 8, backgroundColor: colors.warningBackground, borderRadius: 12, padding: 10, marginTop: 10 },
  warningText: { flex: 1, color: colors.warningInk, fontSize: 14, lineHeight: 19 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 10 },
  section: { fontSize: 20, fontWeight: '800', color: colors.ink },
  h1: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  body: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 19 },
  big: { fontSize: 36, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
});
