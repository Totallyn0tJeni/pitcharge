// Made-up batteries so a new team can see how the app works before adding their own.
import type { AppState } from './types.ts';
import { emptyState } from './types.ts';
import { reduce } from './state.ts';

export function sampleState(now: number): AppState {
  const MIN = 60_000;
  const start = now - 4 * 60 * MIN;
  let s = emptyState();
  const add = (id: string, name: string, year?: number) => {
    s = reduce(s, { type: 'addBattery', id, name, ...(year ? { yearBought: year } : {}) }, start);
  };
  add('s1', '2026 A', 2026);
  add('s2', '2026 B', 2026);
  add('s3', '2025 A', 2025);
  add('s4', '2025 B', 2025);
  add('s5', '2023 A', 2023);
  const read = (id: string, at: number, volts: number, resistanceMilliohms: number) => {
    s = reduce(s, { type: 'addReading', batteryId: id, reading: { id: `${id}-${at}`, at, volts, resistanceMilliohms } }, at);
  };
  read('s1', start, 13.1, 12);
  read('s2', start, 13.0, 13);
  read('s3', start, 12.9, 15);
  read('s4', start, 13.0, 16);
  read('s5', start, 12.8, 23);

  const match = (id: string, name: string, at: number, before: number, after: number) => {
    s = reduce(s, { type: 'putOnRobot', batteryId: id, matchId: `${id}-${name}`, matchName: name, voltsBefore: before }, at);
    s = reduce(s, { type: 'takeOffRobot', batteryId: id, voltsAfter: after }, at + 4 * MIN);
  };
  match('s1', 'Qualification 3', now - 150 * MIN, 13.1, 12.3);
  s = reduce(s, { type: 'setStatus', batteryId: 's1', status: 'charging' }, now - 140 * MIN);
  s = reduce(s, { type: 'setStatus', batteryId: 's1', status: 'coolingDown' }, now - 60 * MIN);
  read('s1', now - 60 * MIN, 13.05, 12);

  match('s2', 'Qualification 9', now - 70 * MIN, 13.0, 12.2);
  s = reduce(s, { type: 'setStatus', batteryId: 's2', status: 'charging' }, now - 55 * MIN);

  match('s3', 'Qualification 14', now - 12 * MIN, 12.9, 12.1);
  s = reduce(s, { type: 'putOnRobot', batteryId: 's4', matchId: 's4-q18', matchName: 'Qualification 18', voltsBefore: 13.0 }, now - 2 * MIN);
  return s;
}
