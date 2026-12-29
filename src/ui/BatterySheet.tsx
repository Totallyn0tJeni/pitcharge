import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePit } from './context.ts';
import { Button, Icon, ProgressBar, StatusBadge, StatusChip, Warning, styles as s } from './parts.tsx';
import { colors, shadow, statusColor } from './theme.ts';
import { formatMinutes, viewBattery } from '../logic/insights.ts';
import { askBattery, askPutOnRobot, askReading, askTakeOff } from './flows.ts';
import { FormSheet } from './FormSheet.tsx';

function time(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

export function BatterySheet({ batteryId, onClose }: { batteryId: string | null; onClose: () => void }) {
  const pit = usePit();
  const insets = useSafeAreaInsets();
  const battery = pit.state.batteries.find((b) => b.id === batteryId);
  const v = battery ? viewBattery(pit.state, battery, pit.now) : null;
  const matches = battery ? pit.state.matches.filter((m) => m.batteryId === battery.id) : [];

  return (
    <Modal visible={!!battery} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {battery && v ? (
        <View style={{ flex: 1 }}>
        <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 40 }]}>
          <View style={styles.top}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <StatusBadge status={v.shown} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={s.h1} numberOfLines={1}>
                  {battery.name}
                </Text>
                <StatusChip status={v.shown} />
              </View>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Done" hitSlop={12} style={styles.close}>
              <Text style={styles.link}>Done</Text>
            </Pressable>
          </View>

          <View style={styles.panel}>
            <Text style={s.body}>{v.line}</Text>
            {v.progress !== undefined && v.minutesLeft !== undefined ? <ProgressBar value={v.progress} color={statusColor[v.shown].solid} height={8} /> : null}
            <View style={styles.tiles}>
              <Tile value={v.latestVolts !== undefined ? v.latestVolts.toFixed(2) : '–'} label="volts" />
              <Tile value={v.latestResistance !== undefined ? String(v.latestResistance) : '–'} label="milliohms" />
              <Tile value={String(v.matchesToday)} label={v.matchesToday === 1 ? 'match today' : 'matches today'} />
            </View>
            {battery.yearBought ? <Text style={[s.muted, { marginTop: 10 }]}>Bought in {battery.yearBought}</Text> : null}
          </View>
          {v.warnings.map((w) => (
            <Warning key={w} text={w} />
          ))}

          <View style={{ marginTop: 12 }}>
            {battery.status === 'onRobot' && <Button label="Take it off the robot" icon="tray-arrow-up" onPress={() => askTakeOff(pit, battery)} />}
            {battery.status === 'needsCharge' && (
              <Button label="Put it on the charger" icon="power-plug-outline" onPress={() => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'charging' })} />
            )}
            {battery.status === 'charging' && (
              <Button label="Take it off the charger" icon="power-plug-off-outline" onPress={() => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'coolingDown' })} />
            )}
            {battery.status === 'coolingDown' && v.shown !== 'ready' && (
              <Button label="Mark it ready now" kind="plain" icon="check-circle-outline" onPress={() => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'ready' })} />
            )}
            {(v.shown === 'ready' || battery.status === 'needsCharge' || battery.status === 'coolingDown') && (
              <Button label="Put it on the robot" icon="robot-industrial" kind={v.shown === 'ready' ? 'primary' : 'plain'} onPress={() => askPutOnRobot(pit, battery)} />
            )}
            {v.shown === 'ready' && (
              <Button label="Top it up on the charger" kind="plain" icon="battery-plus-outline" onPress={() => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'charging' })} />
            )}
            {battery.status === 'retired' ? (
              <Button label="Bring it back" icon="restore" onPress={() => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'needsCharge' })} />
            ) : (
              <Button label="Add a tester reading" kind="plain" icon="gauge" onPress={() => askReading(pit, battery)} />
            )}
          </View>

          <Text style={[s.h2, { marginTop: 24 }]}>Tester readings</Text>
          {battery.readings.length === 0 ? <Text style={s.muted}>No readings yet.</Text> : null}
          {battery.readings.slice(0, 20).map((r) => (
            <Pressable
              key={r.id}
              onLongPress={() =>
                Alert.alert('Delete this reading?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => pit.dispatch({ type: 'deleteReading', batteryId: battery.id, readingId: r.id }) },
                ])
              }
              style={styles.item}
            >
              <Icon name="gauge" size={22} color={colors.muted} />
              <View style={{ flex: 1 }}>
              <Text style={s.body}>
                {[
                  r.volts !== undefined ? `${r.volts.toFixed(2)} volts` : null,
                  r.resistanceMilliohms !== undefined ? `${r.resistanceMilliohms} milliohms` : null,
                  r.chargePercent !== undefined ? `${r.chargePercent} percent` : null,
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </Text>
              <Text style={s.muted}>
                {time(r.at)}
                {r.note ? `  ·  ${r.note}` : ''}
              </Text>
              </View>
            </Pressable>
          ))}
          {battery.readings.length > 0 ? <Text style={[s.muted, { marginTop: 4 }]}>Press and hold a reading to delete it.</Text> : null}

          <Text style={[s.h2, { marginTop: 24 }]}>Matches</Text>
          {matches.length === 0 ? <Text style={s.muted}>Not used in a match yet.</Text> : null}
          {matches.slice(0, 20).map((m) => (
            <View key={m.id} style={styles.item}>
              <Icon name="flag-checkered" size={22} color={colors.muted} />
              <View style={{ flex: 1 }}>
              <Text style={s.body}>{m.matchName}</Text>
              <Text style={s.muted}>
                {time(m.startedAt)}
                {m.endedAt ? `  ·  ${formatMinutes((m.endedAt - m.startedAt) / 60000)} in the robot` : '  ·  in the robot now'}
                {m.voltsBefore !== undefined && m.voltsAfter !== undefined ? `  ·  dropped ${(m.voltsBefore - m.voltsAfter).toFixed(2)} volts` : ''}
              </Text>
              </View>
            </View>
          ))}

          <Text style={[s.h2, { marginTop: 24 }]}>Battery details</Text>
          <Button label="Edit name or year" kind="plain" icon="pencil-outline" onPress={() => askBattery(pit, battery)} />
          {battery.status !== 'retired' && (
            <Button
              label="Retire this battery"
              kind="plain"
              icon="archive-outline"
              onPress={() =>
                Alert.alert(`Retire ${battery.name}?`, 'It stays in your history but will not be picked for matches.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Retire', onPress: () => pit.dispatch({ type: 'setStatus', batteryId: battery.id, status: 'retired' }) },
                ])
              }
            />
          )}
          <Button
            label="Delete this battery"
            kind="danger"
            icon="trash-can-outline"
            onPress={() =>
              Alert.alert(`Delete ${battery.name}?`, 'This also deletes its readings and match history. You cannot undo it.', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    onClose();
                    pit.dispatch({ type: 'deleteBattery', batteryId: battery.id });
                  },
                },
              ])
            }
          />
        </ScrollView>
        <FormSheet request={pit.form} onClose={pit.closeForm} />
        </View>
      ) : null}
    </Modal>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 12 },
  close: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.line },
  link: { color: colors.blue, fontSize: 16, fontWeight: '700' },
  panel: { backgroundColor: colors.card, borderRadius: 20, padding: 16, ...shadow },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tile: { flex: 1, backgroundColor: colors.background, borderRadius: 14, padding: 10 },
  tileValue: { fontSize: 22, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 8, ...shadow, shadowOpacity: 0.04 },
});
