import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState as PhoneAppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import type { AppState } from './src/logic/types.ts';
import { ActionError, reduce } from './src/logic/state.ts';
import type { Action } from './src/logic/state.ts';
import { readSaved, save } from './src/storage.ts';
import { PitContext } from './src/ui/context.ts';
import type { Pit } from './src/ui/context.ts';
import { FormSheet } from './src/ui/FormSheet.tsx';
import type { FormRequest } from './src/ui/FormSheet.tsx';
import { PitScreen } from './src/ui/PitScreen.tsx';
import { LogScreen } from './src/ui/LogScreen.tsx';
import { SettingsScreen } from './src/ui/SettingsScreen.tsx';
import { BatterySheet } from './src/ui/BatterySheet.tsx';
import { colors } from './src/ui/theme.ts';
import { Icon } from './src/ui/parts.tsx';

type Tab = 'pit' | 'log' | 'settings';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'pit', label: 'Pit', icon: 'battery-charging-high' },
  { key: 'log', label: 'Match log', icon: 'flag-checkered' },
  { key: 'settings', label: 'Settings', icon: 'tune-variant' },
];

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<Tab>('pit');
  const [form, setForm] = useState<FormRequest | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    readSaved().then((s) => {
      stateRef.current = s;
      setState(s);
    });
  }, []);

  // Timers count down on screen, so refresh the clock every 15 seconds,
  // and straight away when the phone comes back to this app.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    const sub = PhoneAppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now()));
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);

  const dispatch = useCallback((action: Action): boolean => {
    const current = stateRef.current;
    if (!current) return false;
    try {
      const t = Date.now();
      const next = reduce(current, action, t);
      stateRef.current = next;
      setState(next);
      setNow(t);
      save(next);
      return true;
    } catch (e) {
      Alert.alert('That did not work', e instanceof ActionError ? e.message : 'Something went wrong. Try again.');
      return false;
    }
  }, []);

  const pit: Pit | null = useMemo(
    () =>
      state
        ? { state, now, dispatch, ask: setForm, form, closeForm: () => setForm(null), openBattery: setOpenId }
        : null,
    [state, now, dispatch, form],
  );

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={tab === 'pit' && pit ? 'light' : 'dark'} />
      {!pit ? (
        <View style={styles.loading}>
          <ActivityIndicator />
        </View>
      ) : (
        <PitContext.Provider value={pit}>
          <SafeAreaView style={[styles.app, tab === 'pit' && { backgroundColor: colors.night }]} edges={['top', 'left', 'right']}>
            <View style={{ flex: 1, backgroundColor: colors.background }}>
              {tab === 'pit' && <PitScreen />}
              {tab === 'log' && <LogScreen />}
              {tab === 'settings' && <SettingsScreen />}
            </View>
            <SafeAreaView edges={['bottom']} style={styles.tabBar}>
              {TABS.map((t) => (
                <Pressable
                  key={t.key}
                  style={styles.tab}
                  onPress={() => setTab(t.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === t.key }}
                >
                  <View style={[styles.tabIcon, tab === t.key && { backgroundColor: colors.accent }]}>
                    <Icon name={t.icon} size={22} color={tab === t.key ? colors.accentInk : colors.faint} />
                  </View>
                  <Text style={[styles.tabText, tab === t.key && { color: colors.ink }]}>{t.label}</Text>
                </Pressable>
              ))}
            </SafeAreaView>
            {openId === null && <FormSheet request={form} onClose={() => setForm(null)} />}
          </SafeAreaView>
          <BatterySheet batteryId={openId} onClose={() => setOpenId(null)} />
        </PitContext.Provider>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.card },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  tabIcon: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.faint },
});
