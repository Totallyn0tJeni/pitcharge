// Works out what the pit crew needs to know: what each battery is doing now,
// what is wrong with it, and which battery should go in next.
import type { AppState, Battery, BatteryStatus, MatchUse, Settings } from './types.ts';

const MINUTE = 60_000;

export interface BatteryView {
  battery: Battery;
  /** What the battery is doing now. A battery that has finished resting shows as ready. */
  shown: BatteryStatus;
  /** One line for the list, like "Can go on the charger in 4 minutes". */
  line: string;
  /** Minutes until the next step, when there is one. */
  minutesLeft?: number;
  /** How far through the current timed step, from 0 to 1. */
  progress?: number;
  warnings: string[];
  latestVolts?: number;
  latestResistance?: number;
  matchesToday: number;
}

export function formatMinutes(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  if (m < 1) return 'less than a minute';
  const hours = Math.floor(m / 60);
  const minutes = m % 60;
  const h = hours === 1 ? '1 hour' : `${hours} hours`;
  const mm = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  if (hours === 0) return mm;
  if (minutes === 0) return h;
  return `${h} ${mm}`;
}

export function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function latestValue<K extends 'volts' | 'resistanceMilliohms'>(b: Battery, key: K): number | undefined {
  for (const r of b.readings) {
    const v = r[key];
    if (typeof v === 'number') return v;
  }
  return undefined;
}

export function matchesToday(matches: MatchUse[], batteryId: string, now: number): number {
  const start = startOfDay(now);
  return matches.filter((m) => m.batteryId === batteryId && m.startedAt >= start).length;
}

export function warningsFor(b: Battery, s: Settings, now: number, shown: BatteryStatus): string[] {
  if (b.status === 'retired') return [];
  const out: string[] = [];
  const volts = latestValue(b, 'volts');
  const resistance = latestValue(b, 'resistanceMilliohms');
  if (shown === 'ready' && volts !== undefined && volts < s.lowVolts) {
    out.push(`Last reading was ${volts.toFixed(2)} volts, under your ${s.lowVolts} volt limit. Charge it again.`);
  }
  if (resistance !== undefined && resistance > s.highResistanceMilliohms) {
    out.push(`Internal resistance is ${resistance} milliohms, over your ${s.highResistanceMilliohms} milliohm limit. Use it for practice only.`);
  }
  if (b.yearBought) {
    const age = new Date(now).getFullYear() - b.yearBought;
    if (age >= s.oldAfterYears) out.push(`Bought in ${b.yearBought}, so it is ${age} years old. Test it before a match.`);
  }
  if (b.status === 'charging' && now - b.statusSince > (s.chargeMinutes * 2 + 60) * MINUTE) {
    out.push('It has been on the charger a long time. Check that the charger finished.');
  }
  return out;
}

export function viewBattery(state: AppState, b: Battery, now: number): BatteryView {
  const s = state.settings;
  const since = (now - b.statusSince) / MINUTE;
  let shown: BatteryStatus = b.status;
  let line = '';
  let minutesLeft: number | undefined;
  let progress: number | undefined;
  const fraction = (total: number) => (total > 0 ? Math.min(1, Math.max(0, since / total)) : 1);

  switch (b.status) {
    case 'onRobot': {
      const open = state.matches.find((m) => m.batteryId === b.id && m.endedAt === undefined);
      line = `On the robot for ${open?.matchName ?? 'a match'}, ${formatMinutes(since)} so far`;
      break;
    }
    case 'needsCharge': {
      const left = s.restBeforeChargeMinutes - since;
      progress = fraction(s.restBeforeChargeMinutes);
      if (left > 0) {
        minutesLeft = left;
        line = `Resting after the match. Can go on the charger in ${formatMinutes(left)}`;
      } else {
        line = 'Ready to go on the charger';
      }
      break;
    }
    case 'charging': {
      const left = s.chargeMinutes - since;
      progress = fraction(s.chargeMinutes);
      if (left > 0) {
        minutesLeft = left;
        line = `Charging. About ${formatMinutes(left)} until full`;
      } else {
        line = `Charging for ${formatMinutes(since)}. Probably full, so check the charger`;
      }
      break;
    }
    case 'coolingDown': {
      const left = s.restAfterChargeMinutes - since;
      if (left > 0) {
        minutesLeft = left;
        progress = fraction(s.restAfterChargeMinutes);
        line = `Resting after charging. Ready in ${formatMinutes(left)}`;
      } else {
        shown = 'ready';
        line = `Charged and rested for ${formatMinutes(since)}`;
      }
      break;
    }
    case 'ready':
      line = `Ready for ${formatMinutes(since)}`;
      break;
    case 'retired':
      line = 'Retired';
      break;
  }

  return {
    battery: b,
    shown,
    line,
    ...(minutesLeft !== undefined ? { minutesLeft } : {}),
    ...(progress !== undefined ? { progress } : {}),
    warnings: warningsFor(b, s, now, shown),
    latestVolts: latestValue(b, 'volts'),
    latestResistance: latestValue(b, 'resistanceMilliohms'),
    matchesToday: matchesToday(state.matches, b.id, now),
  };
}

export function viewAll(state: AppState, now: number): BatteryView[] {
  const order: BatteryStatus[] = ['onRobot', 'ready', 'coolingDown', 'charging', 'needsCharge', 'retired'];
  return state.batteries
    .map((b) => viewBattery(state, b, now))
    .sort((a, z) => order.indexOf(a.shown) - order.indexOf(z.shown) || a.battery.name.localeCompare(z.battery.name, undefined, { numeric: true }));
}

export interface Pick {
  view: BatteryView;
  reason: string;
}

/**
 * Picks the battery to put in next. A ready battery with no warnings comes
 * first, then the highest voltage, then the one used in fewest matches today,
 * then the one that has been ready longest.
 */
export function pickNext(state: AppState, now: number): Pick | undefined {
  const ready = viewAll(state, now).filter((v) => v.shown === 'ready');
  if (ready.length === 0) return undefined;
  const ranked = [...ready].sort((a, z) => {
    const warn = Number(a.warnings.length > 0) - Number(z.warnings.length > 0);
    if (warn) return warn;
    const av = a.latestVolts ?? -1;
    const zv = z.latestVolts ?? -1;
    if (Math.abs(av - zv) >= 0.05) return zv - av;
    if (a.matchesToday !== z.matchesToday) return a.matchesToday - z.matchesToday;
    return a.battery.statusSince - z.battery.statusSince;
  });
  const best = ranked[0];
  const parts: string[] = [];
  if (best.warnings.length > 0) parts.push('Every ready battery has a warning, so check it first');
  if (best.latestVolts !== undefined) parts.push(`${best.latestVolts.toFixed(2)} volts at last reading`);
  else parts.push('No voltage reading yet');
  parts.push(best.matchesToday === 1 ? 'used in 1 match today' : `used in ${best.matchesToday} matches today`);
  return { view: best, reason: parts.join(', ') };
}

export interface Summary {
  ready: number;
  charging: number;
  waiting: number;
  onRobot?: BatteryView;
  nextReadyInMinutes?: number;
}

export function summarize(state: AppState, now: number): Summary {
  const views = viewAll(state, now);
  const soonest = views
    .filter((v) => (v.shown === 'coolingDown' || v.shown === 'charging') && v.minutesLeft !== undefined)
    .map((v) => (v.shown === 'charging' ? (v.minutesLeft ?? 0) + state.settings.restAfterChargeMinutes : v.minutesLeft ?? 0));
  return {
    ready: views.filter((v) => v.shown === 'ready').length,
    charging: views.filter((v) => v.shown === 'charging').length,
    waiting: views.filter((v) => v.shown === 'needsCharge' || v.shown === 'coolingDown').length,
    onRobot: views.find((v) => v.shown === 'onRobot'),
    ...(soonest.length ? { nextReadyInMinutes: Math.min(...soonest) } : {}),
  };
}

export const STATUS_LABEL: Record<BatteryStatus, string> = {
  onRobot: 'On the robot',
  needsCharge: 'Needs a charge',
  charging: 'Charging',
  coolingDown: 'Resting',
  ready: 'Ready',
  retired: 'Retired',
};
