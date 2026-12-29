import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePit } from './context.ts';
import { Button, Card, Icon, styles as s } from './parts.tsx';
import { colors } from './theme.ts';
import { emptyState } from '../logic/types.ts';
import type { Settings } from '../logic/types.ts';
import { parseNumber } from '../storage.ts';

type NumberKey = Exclude<keyof Settings, 'teamName'>;

const ROWS: { key: NumberKey; label: string; unit: string; hint: string; icon: string }[] = [
  { key: 'restBeforeChargeMinutes', icon: 'timer-sand', label: 'Rest after a match', unit: 'minutes', hint: 'Time a warm battery rests before it goes on the charger.' },
  { key: 'chargeMinutes', icon: 'battery-charging-high', label: 'Full charge takes', unit: 'minutes', hint: 'Roughly how long your chargers take from a used battery to full.' },
  { key: 'restAfterChargeMinutes', icon: 'timer-sand-complete', label: 'Rest after charging', unit: 'minutes', hint: 'Time a battery rests off the charger before it is used.' },
  { key: 'lowVolts', icon: 'flash-alert-outline', label: 'Warn below', unit: 'volts', hint: 'A ready battery that reads under this gets a warning.' },
  { key: 'highResistanceMilliohms', icon: 'resistor', label: 'Warn above', unit: 'milliohms', hint: 'Internal resistance over this means the battery is wearing out.' },
  { key: 'oldAfterYears', icon: 'calendar-clock', label: 'Warn when older than', unit: 'years', hint: 'Batteries lose strength with age.' },
];

export function SettingsScreen() {
  const pit = usePit();
  const st = pit.state.settings;

  const editNumber = (row: (typeof ROWS)[number]) =>
    pit.ask({
      title: row.label,
      message: row.hint,
      fields: [{ key: 'n', label: row.unit, initial: String(st[row.key]), keyboard: 'decimal-pad' }],
      submitLabel: 'Save',
      onSubmit: (v) => {
        const n = parseNumber(v.n);
        if (n === undefined || Number.isNaN(n)) {
          Alert.alert('Check the number', 'Type a number of zero or more.');
          return false;
        }
        return pit.dispatch({ type: 'updateSettings', settings: { [row.key]: n } });
      },
    });

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={s.h1}>Settings</Text>

      <Card style={{ marginTop: 12 }}>
        <Text style={s.label}>Team</Text>
        <Text style={s.body}>{st.teamName || 'No team name yet'}</Text>
        <Button
          label="Change team name"
          kind="plain"
          icon="pencil-outline"
          onPress={() =>
            pit.ask({
              title: 'Team name',
              message: 'Shown at the top of the pit page.',
              fields: [{ key: 'name', label: 'Team name or number', initial: st.teamName, placeholder: 'Team 3560' }],
              submitLabel: 'Save',
              onSubmit: (v) => pit.dispatch({ type: 'updateSettings', settings: { teamName: v.name.trim().slice(0, 40) } }),
            })
          }
        />
      </Card>

      <Text style={[s.h2, { marginTop: 8 }]}>Timers and warnings</Text>
      <Card style={{ paddingVertical: 4 }}>
        {ROWS.map((row, i) => (
          <Pressable
            key={row.key}
            onPress={() => editNumber(row)}
            accessibilityRole="button"
            accessibilityLabel={`${row.label}, ${st[row.key]} ${row.unit}. Change`}
            style={({ pressed }) => [styles.setting, i > 0 && styles.divider, pressed && { opacity: 0.6 }]}
          >
            <View style={styles.settingIcon}>
              <Icon name={row.icon} size={20} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.body, { fontWeight: '700' }]}>{row.label}</Text>
              <Text style={s.muted}>{row.hint}</Text>
            </View>
            <View style={styles.valuePill}>
              <Text style={styles.value}>
                {st[row.key]} {row.unit}
              </Text>
            </View>
          </Pressable>
        ))}
      </Card>
      <Text style={[s.muted, { marginBottom: 12 }]}>
        These start as common pit habits. Follow your own team's rules and your charger's instructions.
      </Text>

      <Card>
        <Text style={s.label}>Your data</Text>
        <Text style={s.body}>Everything stays on this phone. Pitcharge has no account and sends nothing anywhere.</Text>
        <Button
          label="Delete everything and start fresh"
          kind="danger"
          icon="trash-can-outline"
          onPress={() =>
            Alert.alert('Delete everything?', 'All batteries, readings and matches on this phone will be deleted. You cannot undo it.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete everything', style: 'destructive', onPress: () => pit.dispatch({ type: 'replaceAll', state: emptyState() }) },
            ])
          }
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  settingIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  valuePill: { backgroundColor: colors.accentSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  value: { fontSize: 14, fontWeight: '800', color: colors.accentInk },
});
