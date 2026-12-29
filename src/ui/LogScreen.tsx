import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { usePit } from './context.ts';
import { Button, Card, Icon, styles as s } from './parts.tsx';
import { colors, shadow } from './theme.ts';
import { formatMinutes, startOfDay } from '../logic/insights.ts';
import { matchLogCsv, readingsCsv } from '../logic/csv.ts';

async function shareText(title: string, text: string) {
  try {
    await Share.share({ title, message: text });
  } catch {
    Alert.alert('Could not open sharing', 'Try again in a moment.');
  }
}

export function LogScreen() {
  const { state, now } = usePit();
  const names = new Map(state.batteries.map((b) => [b.id, b.name]));
  const today = startOfDay(now);
  const todays = state.matches.filter((m) => m.startedAt >= today);
  const withDrop = state.matches.filter((m) => m.voltsBefore !== undefined && m.voltsAfter !== undefined);
  const avgDrop = withDrop.length ? withDrop.reduce((sum, m) => sum + (m.voltsBefore! - m.voltsAfter!), 0) / withDrop.length : undefined;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={s.h1}>Match log</Text>
      <Card style={{ marginTop: 12 }}>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statN}>{todays.length}</Text>
            <Text style={s.muted}>{todays.length === 1 ? 'match today' : 'matches today'}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statN}>{state.matches.length}</Text>
            <Text style={s.muted}>in total</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statN}>{avgDrop !== undefined ? avgDrop.toFixed(2) : '–'}</Text>
            <Text style={s.muted}>volts used per match</Text>
          </View>
        </View>
        {avgDrop !== undefined ? (
          <Text style={s.muted}>A match uses {avgDrop.toFixed(2)} volts on average, from {withDrop.length} matches with readings before and after.</Text>
        ) : (
          <Text style={s.muted}>Enter volts before and after a match to see how much each match uses.</Text>
        )}
        <Button label="Share the match log as a spreadsheet" kind="plain" icon="table-arrow-right" onPress={() => shareText('Match log', matchLogCsv(state))} />
        <Button label="Share all tester readings" kind="plain" icon="share-variant-outline" onPress={() => shareText('Tester readings', readingsCsv(state))} />
      </Card>

      {state.matches.length === 0 ? <Text style={s.muted}>Matches show here once a battery goes on the robot.</Text> : null}
      {state.matches.slice(0, 100).map((m) => (
        <View key={m.id} style={styles.item}>
          <View style={styles.itemIcon}>
            <Icon name={m.endedAt ? 'flag-checkered' : 'robot-industrial'} size={20} color={m.endedAt ? colors.muted : colors.blue} />
          </View>
          <View style={{ flex: 1 }}>
          <Text style={[s.body, { fontWeight: '700' }]}>
            {m.matchName}  ·  {names.get(m.batteryId) ?? 'Deleted battery'}
          </Text>
          <Text style={s.muted}>
            {new Date(m.startedAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
            {m.endedAt ? `  ·  ${formatMinutes((m.endedAt - m.startedAt) / 60000)}` : '  ·  in the robot now'}
            {m.voltsBefore !== undefined && m.voltsAfter !== undefined
              ? `  ·  ${m.voltsBefore.toFixed(2)} to ${m.voltsAfter.toFixed(2)} volts`
              : ''}
          </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 40 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 16, padding: 12, marginTop: 8, ...shadow, shadowOpacity: 0.04 },
  itemIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  stat: { flex: 1, backgroundColor: colors.background, borderRadius: 14, padding: 10 },
  statN: { fontSize: 24, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
});
