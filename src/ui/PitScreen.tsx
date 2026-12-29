import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePit } from './context.ts';
import { Button, Card, Icon, ProgressBar, SectionTitle, StatusBadge, StatusChip, Warning, styles as s } from './parts.tsx';
import { colors, shadow, statusColor } from './theme.ts';
import { formatMinutes, pickNext, summarize, viewAll } from '../logic/insights.ts';
import type { BatteryView } from '../logic/insights.ts';
import { askBattery, askPutOnRobot, askTakeOff } from './flows.ts';
import { sampleState } from '../logic/sample.ts';

export function PitScreen() {
  const pit = usePit();
  const { state, now } = pit;
  const views = viewAll(state, now);
  const summary = summarize(state, now);
  const pick = pickNext(state, now);

  if (state.batteries.length === 0) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Hero title="Pitcharge" subtitle="Battery log for robotics pit crews" />
        <Card style={{ marginTop: -28, marginHorizontal: 16 }}>
          <View style={styles.welcomeIcon}>
            <Icon name="battery-charging-high" size={34} color={colors.accentInk} />
          </View>
          <Text style={s.h2}>Know which battery goes in next</Text>
          <Text style={s.body}>
            Add each robot battery once. Then tap a battery when it goes on the robot, comes off, or goes on the charger.
            Pitcharge keeps the timers and tells you which battery to use next.
          </Text>
          <Button label="Add your first battery" icon="plus" onPress={() => askBattery(pit)} />
          <Button label="Try it with sample batteries" kind="plain" icon="flask-outline" onPress={() => pit.dispatch({ type: 'replaceAll', state: sampleState(Date.now()) })} />
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Hero title={state.settings.teamName || 'Pit batteries'} subtitle="Pitcharge">
        <View style={styles.counts}>
          <Count n={summary.ready} label="ready" color={statusColor.ready.solid} />
          <Count n={summary.charging} label="charging" color={statusColor.charging.solid} />
          <Count n={summary.waiting} label="resting" color={statusColor.coolingDown.solid} />
        </View>
      </Hero>

      <View style={{ marginTop: -26 }}>
        {summary.ready === 0 && summary.nextReadyInMinutes !== undefined ? (
          <Card style={{ marginHorizontal: 16 }}>
            <Warning text={`No battery is ready. The next one should be ready in about ${formatMinutes(summary.nextReadyInMinutes)}.`} />
          </Card>
        ) : null}

        {summary.onRobot ? (
          <LinearGradient colors={['#2457E6', '#1A3FA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.feature}>
            <View style={styles.featureTop}>
              <Text style={[s.label, { color: '#C9D7FF' }]}>On the robot</Text>
              <Icon name="robot-industrial" size={26} color="#C9D7FF" />
            </View>
            <Text style={[s.big, { color: '#FFFFFF' }]}>{summary.onRobot.battery.name}</Text>
            <Text style={{ color: '#DCE5FF', fontSize: 15 }}>{summary.onRobot.line}</Text>
            <Button label="Take it off the robot" kind="light" icon="tray-arrow-up" onPress={() => askTakeOff(pit, summary.onRobot!.battery)} />
          </LinearGradient>
        ) : null}

        {pick ? (
          <LinearGradient colors={['#FFD84D', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.feature}>
            <View style={styles.featureTop}>
              <Text style={[s.label, { color: '#5C4300' }]}>Use next</Text>
              <Icon name="star-four-points" size={24} color="#5C4300" />
            </View>
            <Text style={[s.big, { color: colors.accentInk }]}>{pick.view.battery.name}</Text>
            <Text style={{ color: '#3D2D00', fontSize: 15 }}>{pick.reason}</Text>
            {pick.view.warnings.map((w) => (
              <Warning key={w} text={w} />
            ))}
            <Button
              label={summary.onRobot ? `Swap in ${pick.view.battery.name}` : `Put ${pick.view.battery.name} on the robot`}
              kind="dark"
              icon="swap-horizontal"
              onPress={() => askPutOnRobot(pit, pick.view.battery)}
            />
          </LinearGradient>
        ) : null}
      </View>

      <View style={{ paddingHorizontal: 16 }}>
      <SectionTitle
        right={
          <Pressable onPress={() => askBattery(pit)} accessibilityRole="button" hitSlop={10} style={styles.addPill}>
            <Icon name="plus" size={18} color={colors.ink} />
            <Text style={styles.addText}>Add battery</Text>
          </Pressable>
        }
      >
        All batteries
      </SectionTitle>
      </View>

      {views.map((v) => (
        <BatteryRow key={v.battery.id} v={v} onPress={() => pit.openBattery(v.battery.id)} />
      ))}
    </ScrollView>
  );
}

function Hero({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <LinearGradient colors={[colors.night, colors.night2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={styles.heroTop}>
        <View style={styles.logo}>
          <Icon name="lightning-bolt" size={18} color={colors.accentInk} />
        </View>
        <Text style={styles.heroSub}>{subtitle}</Text>
      </View>
      <Text style={styles.heroTitle} numberOfLines={1}>
        {title}
      </Text>
      {children}
    </LinearGradient>
  );
}

function BatteryRow({ v, onPress }: { v: BatteryView; onPress: () => void }) {
  const c = statusColor[v.shown];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${v.battery.name}, ${v.line}`}>
      {({ pressed }) => (
        <View style={[styles.row, pressed && { opacity: 0.8 }, v.shown === 'retired' && { opacity: 0.6 }]}>
          <View style={[styles.stripe, { backgroundColor: c.solid }]} />
          <StatusBadge status={v.shown} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={styles.rowTop}>
              <Text style={styles.rowName} numberOfLines={1}>
                {v.battery.name}
              </Text>
              {v.warnings.length ? (
                <View style={styles.warnDot}>
                  <Icon name="alert" size={12} color={colors.warningInk} />
                  <Text style={styles.warnCount}>{v.warnings.length === 1 ? '1 warning' : `${v.warnings.length} warnings`}</Text>
                </View>
              ) : null}
            </View>
            <StatusChip status={v.shown} />
            <Text style={[s.muted, { marginTop: 6 }]}>{v.line}</Text>
            {v.progress !== undefined && v.minutesLeft !== undefined ? <ProgressBar value={v.progress} color={c.solid} /> : null}
            {v.matchesToday ? (
              <Text style={[s.muted, { marginTop: 6, fontSize: 13 }]}>
                {v.matchesToday} {v.matchesToday === 1 ? 'match' : 'matches'} today
              </Text>
            ) : null}
          </View>
          <View style={styles.reading}>
            <Text style={styles.readingBig}>{v.latestVolts !== undefined ? v.latestVolts.toFixed(2) : '–'}</Text>
            <Text style={styles.readingUnit}>volts</Text>
            {v.latestResistance !== undefined ? (
              <Text style={[styles.readingUnit, { marginTop: 6 }]}>{v.latestResistance} milliohms</Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

function Count({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={styles.count}>
      <View style={[styles.countDot, { backgroundColor: color }]} />
      <Text style={styles.countN}>{n}</Text>
      <Text style={styles.countLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingBottom: 40 },
  hero: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 46, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  heroSub: { color: '#B9BFCC', fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  heroTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginTop: 10, letterSpacing: -0.5 },
  counts: { flexDirection: 'row', gap: 10, marginTop: 16 },
  count: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 12 },
  countDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 6 },
  countN: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  countLabel: { fontSize: 13, color: '#B9BFCC', fontWeight: '600' },
  feature: { marginHorizontal: 16, marginBottom: 12, borderRadius: 22, padding: 18, ...shadow },
  featureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  welcomeIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  addPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: colors.line },
  addText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.card, borderRadius: 20, padding: 14, paddingLeft: 18, marginHorizontal: 16, marginBottom: 10, overflow: 'hidden', ...shadow },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  rowName: { fontSize: 19, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  warnDot: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.warningBackground, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  warnCount: { color: colors.warningInk, fontWeight: '700', fontSize: 12 },
  reading: { alignItems: 'flex-end', marginLeft: 10, minWidth: 64 },
  readingBig: { fontSize: 22, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  readingUnit: { fontSize: 12, color: colors.muted, fontWeight: '600' },
});
