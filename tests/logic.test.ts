import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from '../src/logic/types.ts';
import type { AppState } from '../src/logic/types.ts';
import { reduce, loadState, ActionError } from '../src/logic/state.ts';
import { viewBattery, pickNext, formatMinutes, summarize, viewAll } from '../src/logic/insights.ts';
import { matchLogCsv, readingsCsv } from '../src/logic/csv.ts';

const MIN = 60_000;
const T0 = new Date(2027, 2, 6, 9, 0).getTime(); // a Saturday morning at an event

function withBatteries(...names: string[]): AppState {
  let s = emptyState();
  names.forEach((n, i) => (s = reduce(s, { type: 'addBattery', id: `b${i + 1}`, name: n }, T0)));
  return s;
}

test('formatMinutes spells out hours and minutes', () => {
  assert.equal(formatMinutes(0.4), 'less than a minute');
  assert.equal(formatMinutes(1), '1 minute');
  assert.equal(formatMinutes(45), '45 minutes');
  assert.equal(formatMinutes(60), '1 hour');
  assert.equal(formatMinutes(125), '2 hours 5 minutes');
});

test('adding batteries refuses empty and repeated names', () => {
  const s = withBatteries('1');
  assert.throws(() => reduce(s, { type: 'addBattery', id: 'x', name: '  ' }, T0), ActionError);
  assert.throws(() => reduce(s, { type: 'addBattery', id: 'x', name: '1' }, T0), ActionError);
});

test('a battery goes through the whole pit cycle', () => {
  let s = withBatteries('1');
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b1', matchId: 'm1', matchName: 'Qualification 4', voltsBefore: 13.1 }, T0);
  assert.equal(s.batteries[0].status, 'onRobot');
  assert.equal(s.batteries[0].readings[0].volts, 13.1);

  s = reduce(s, { type: 'takeOffRobot', batteryId: 'b1', voltsAfter: 12.2 }, T0 + 3 * MIN);
  assert.equal(s.batteries[0].status, 'needsCharge');
  assert.equal(s.matches[0].endedAt, T0 + 3 * MIN);
  assert.equal(s.matches[0].voltsAfter, 12.2);

  let v = viewBattery(s, s.batteries[0], T0 + 5 * MIN);
  assert.equal(v.minutesLeft, 8); // 10 minute rest, 2 minutes in
  v = viewBattery(s, s.batteries[0], T0 + 20 * MIN);
  assert.equal(v.line, 'Ready to go on the charger');

  s = reduce(s, { type: 'setStatus', batteryId: 'b1', status: 'charging' }, T0 + 20 * MIN);
  s = reduce(s, { type: 'setStatus', batteryId: 'b1', status: 'coolingDown' }, T0 + 95 * MIN);
  v = viewBattery(s, s.batteries[0], T0 + 100 * MIN);
  assert.equal(v.shown, 'coolingDown');
  v = viewBattery(s, s.batteries[0], T0 + 111 * MIN);
  assert.equal(v.shown, 'ready'); // rest is over, so it shows as ready
});

test('only one battery can be on the robot', () => {
  let s = withBatteries('1', '2');
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b1', matchId: 'm1', matchName: 'Q1' }, T0);
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b2', matchId: 'm2', matchName: 'Q2' }, T0 + 10 * MIN);
  assert.equal(s.batteries.find((b) => b.id === 'b1')!.status, 'needsCharge');
  assert.equal(s.batteries.find((b) => b.id === 'b2')!.status, 'onRobot');
  assert.equal(s.matches.find((m) => m.id === 'm1')!.endedAt, T0 + 10 * MIN);
  assert.equal(s.matches.filter((m) => m.endedAt === undefined).length, 1);
});

test('retired batteries cannot go on the robot', () => {
  let s = withBatteries('1');
  s = reduce(s, { type: 'setStatus', batteryId: 'b1', status: 'retired' }, T0);
  assert.throws(() => reduce(s, { type: 'putOnRobot', batteryId: 'b1', matchId: 'm', matchName: 'Q1' }, T0), ActionError);
  assert.equal(pickNext(s, T0), undefined);
});

test('bad tester numbers are refused', () => {
  const s = withBatteries('1');
  assert.throws(() => reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r', at: T0, volts: 125 } }, T0), ActionError);
  assert.throws(() => reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r', at: T0 } }, T0), ActionError);
  assert.throws(() => reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r', at: T0, chargePercent: 140 } }, T0), ActionError);
});

test('warnings for low voltage, high resistance and age', () => {
  let s = withBatteries('1');
  s = reduce(s, { type: 'renameBattery', batteryId: 'b1', name: '1', yearBought: 2023 }, T0);
  s = reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r1', at: T0, volts: 12.3, resistanceMilliohms: 24 } }, T0);
  const v = viewBattery(s, s.batteries[0], T0);
  assert.equal(v.warnings.length, 3);
  assert.match(v.warnings[0], /12\.30 volts/);
  assert.match(v.warnings[1], /24 milliohms/);
  assert.match(v.warnings[2], /4 years old/);
});

test('the next battery pick prefers no warnings, then higher voltage, then fewer matches', () => {
  let s = withBatteries('1', '2', '3');
  s = reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r1', at: T0, volts: 13.2, resistanceMilliohms: 30 } }, T0);
  s = reduce(s, { type: 'addReading', batteryId: 'b2', reading: { id: 'r2', at: T0, volts: 12.9 } }, T0);
  s = reduce(s, { type: 'addReading', batteryId: 'b3', reading: { id: 'r3', at: T0, volts: 13.0 } }, T0);
  let pick = pickNext(s, T0)!;
  assert.equal(pick.view.battery.name, '3'); // 1 has high resistance, 3 beats 2 on voltage
  assert.match(pick.reason, /13\.00 volts/);

  // Same voltage: the one used less today wins.
  s = reduce(s, { type: 'addReading', batteryId: 'b2', reading: { id: 'r4', at: T0 + 1, volts: 13.0 } }, T0);
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b3', matchId: 'm1', matchName: 'Q1' }, T0 + MIN);
  s = reduce(s, { type: 'takeOffRobot', batteryId: 'b3' }, T0 + 3 * MIN);
  s = reduce(s, { type: 'setStatus', batteryId: 'b3', status: 'ready' }, T0 + 4 * MIN);
  pick = pickNext(s, T0 + 5 * MIN)!;
  assert.equal(pick.view.battery.name, '2');
});

test('summary counts what is ready and when the next one will be', () => {
  let s = withBatteries('1', '2');
  s = reduce(s, { type: 'setStatus', batteryId: 'b2', status: 'charging' }, T0);
  const sum = summarize(s, T0 + 15 * MIN);
  assert.equal(sum.ready, 1);
  assert.equal(sum.charging, 1);
  assert.equal(sum.nextReadyInMinutes, 75 - 15 + 15);
});

test('list order puts the robot battery first and sorts names as numbers', () => {
  let s = withBatteries('10', '2', '1');
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b1', matchId: 'm', matchName: 'Q1' }, T0);
  assert.deepEqual(viewAll(s, T0).map((v) => v.battery.name), ['10', '1', '2']);
});

test('deleting a battery removes its matches', () => {
  let s = withBatteries('1');
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b1', matchId: 'm', matchName: 'Q1' }, T0);
  s = reduce(s, { type: 'deleteBattery', batteryId: 'b1' }, T0);
  assert.equal(s.matches.length, 0);
});

test('loadState survives broken or old saved data', () => {
  assert.deepEqual(loadState(null), emptyState());
  assert.deepEqual(loadState({ version: 99 }), emptyState());
  const s = loadState({ version: 1, batteries: [{ id: 'a', name: 'A', status: 'ready', statusSince: 0, createdAt: 0 }, { bad: true }], matches: [{ id: 'm', batteryId: 'gone' }], settings: { lowVolts: 12.4 } });
  assert.equal(s.batteries.length, 1);
  assert.deepEqual(s.batteries[0].readings, []);
  assert.equal(s.matches.length, 0);
  assert.equal(s.settings.lowVolts, 12.4);
  assert.equal(s.settings.chargeMinutes, 75);
});

test('spreadsheet export quotes commas and blocks formulas', () => {
  let s = withBatteries('=HACK', '2');
  s = reduce(s, { type: 'putOnRobot', batteryId: 'b2', matchId: 'm', matchName: 'Q1, replay', voltsBefore: 13 }, T0);
  s = reduce(s, { type: 'takeOffRobot', batteryId: 'b2', voltsAfter: 12.4 }, T0 + 3 * MIN);
  const csv = matchLogCsv(s);
  assert.match(csv, /"Q1, replay",2,/);
  assert.match(csv, /,0\.60$/);
  s = reduce(s, { type: 'addReading', batteryId: 'b1', reading: { id: 'r', at: T0, volts: 13 } }, T0);
  assert.match(readingsCsv(s), /^'=HACK,/m);
});

test('sample batteries load and show a sensible pit', async () => {
  const { sampleState } = await import('../src/logic/sample.ts');
  const now = T0 + 6 * 60 * MIN;
  const s = sampleState(now);
  const views = viewAll(s, now);
  assert.equal(views[0].battery.name, '2025 B');
  assert.equal(views[0].shown, 'onRobot');
  assert.equal(views.find((v) => v.battery.name === '2026 A')!.shown, 'ready');
  assert.equal(views.find((v) => v.battery.name === '2023 A')!.warnings.length, 2);
  assert.equal(pickNext(s, now)!.view.battery.name, '2026 A');
  assert.equal(s.matches.length, 4);
});

test('timed steps report how far along they are', () => {
  let s = withBatteries('1');
  s = reduce(s, { type: 'setStatus', batteryId: 'b1', status: 'charging' }, T0);
  assert.equal(viewBattery(s, s.batteries[0], T0 + 30 * MIN).progress, 30 / 75);
  assert.equal(viewBattery(s, s.batteries[0], T0 + 200 * MIN).progress, 1);
  s = reduce(s, { type: 'setStatus', batteryId: 'b1', status: 'ready' }, T0);
  assert.equal(viewBattery(s, s.batteries[0], T0).progress, undefined);
});
