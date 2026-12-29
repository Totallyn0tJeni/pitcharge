import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppState } from './logic/types.ts';
import { loadState } from './logic/state.ts';

const KEY = 'pitcharge-state-v1';

/** Everything stays on this phone. Nothing is sent anywhere. */
export async function readSaved(): Promise<AppState> {
  try {
    const text = await AsyncStorage.getItem(KEY);
    return loadState(text ? JSON.parse(text) : null);
  } catch {
    return loadState(null);
  }
}

export async function save(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // If saving fails the app keeps working; the next change tries again.
  }
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Reads a number typed on a phone keyboard. Empty means "not entered". */
export function parseNumber(text: string): number | undefined {
  const t = text.trim().replace(',', '.');
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
