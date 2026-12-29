// Every change to the app's data goes through `reduce`, a pure function,
// so the rules can be tested without a phone.
import type { AppState, Battery, BatteryStatus, MatchUse, Reading, Settings } from './types.ts';
import { DEFAULT_SETTINGS, emptyState } from './types.ts';

export type Action =
  | { type: 'addBattery'; id: string; name: string; yearBought?: number }
  | { type: 'renameBattery'; batteryId: string; name: string; yearBought?: number }
  | { type: 'deleteBattery'; batteryId: string }
  | { type: 'putOnRobot'; batteryId: string; matchId: string; matchName: string; voltsBefore?: number }
  | { type: 'takeOffRobot'; batteryId: string; voltsAfter?: number }
  | { type: 'setStatus'; batteryId: string; status: Exclude<BatteryStatus, 'onRobot'> }
  | { type: 'addReading'; batteryId: string; reading: Reading }
  | { type: 'deleteReading'; batteryId: string; readingId: string }
  | { type: 'updateSettings'; settings: Partial<Settings> }
  | { type: 'replaceAll'; state: AppState };

export class ActionError extends Error {}

function findBattery(state: AppState, id: string): Battery {
  const b = state.batteries.find((x) => x.id === id);
  if (!b) throw new ActionError('That battery no longer exists.');
  return b;
}

function withBattery(state: AppState, id: string, change: (b: Battery) => Battery): AppState {
  findBattery(state, id);
  return { ...state, batteries: state.batteries.map((b) => (b.id === id ? change(b) : b)) };
}

function closeOpenMatch(matches: MatchUse[], batteryId: string, now: number, voltsAfter?: number): MatchUse[] {
  return matches.map((m) =>
    m.batteryId === batteryId && m.endedAt === undefined
      ? { ...m, endedAt: now, ...(voltsAfter !== undefined ? { voltsAfter } : {}) }
      : m,
  );
}

function readingFromVolts(id: string, at: number, volts: number, note: string): Reading {
  return { id, at, volts, note };
}

export function isValidVolts(v: number): boolean {
  return Number.isFinite(v) && v > 0 && v < 20;
}

export function reduce(state: AppState, action: Action, now: number): AppState {
  switch (action.type) {
    case 'addBattery': {
      const name = action.name.trim();
      if (!name) throw new ActionError('Give the battery a name, like the number written on it.');
      if (state.batteries.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
        throw new ActionError(`You already have a battery called ${name}.`);
      }
      const battery: Battery = {
        id: action.id,
        name,
        ...(action.yearBought ? { yearBought: action.yearBought } : {}),
        status: 'ready',
        statusSince: now,
        createdAt: now,
        readings: [],
      };
      return { ...state, batteries: [...state.batteries, battery] };
    }

    case 'renameBattery': {
      const name = action.name.trim();
      if (!name) throw new ActionError('The name cannot be empty.');
      if (state.batteries.some((b) => b.id !== action.batteryId && b.name.toLowerCase() === name.toLowerCase())) {
        throw new ActionError(`You already have a battery called ${name}.`);
      }
      return withBattery(state, action.batteryId, (b) => {
        const { yearBought: _old, ...rest } = b;
        return { ...rest, name, ...(action.yearBought ? { yearBought: action.yearBought } : {}) };
      });
    }

    case 'deleteBattery': {
      findBattery(state, action.batteryId);
      return {
        ...state,
        batteries: state.batteries.filter((b) => b.id !== action.batteryId),
        matches: state.matches.filter((m) => m.batteryId !== action.batteryId),
      };
    }

    case 'putOnRobot': {
      const battery = findBattery(state, action.batteryId);
      if (battery.status === 'retired') throw new ActionError(`${battery.name} is retired. Bring it back first.`);
      if (battery.status === 'onRobot') throw new ActionError(`${battery.name} is already on the robot.`);
      const matchName = action.matchName.trim() || 'Practice';
      if (action.voltsBefore !== undefined && !isValidVolts(action.voltsBefore)) {
        throw new ActionError('That voltage does not look right. Robot batteries read about 12 to 13.5 volts.');
      }
      // Only one battery fits in the robot, so the old one comes out.
      let matches = state.matches;
      let batteries = state.batteries;
      for (const other of state.batteries.filter((b) => b.status === 'onRobot')) {
        matches = closeOpenMatch(matches, other.id, now);
        batteries = batteries.map((b) => (b.id === other.id ? { ...b, status: 'needsCharge', statusSince: now } : b));
      }
      const use: MatchUse = {
        id: action.matchId,
        batteryId: battery.id,
        matchName,
        startedAt: now,
        ...(action.voltsBefore !== undefined ? { voltsBefore: action.voltsBefore } : {}),
      };
      batteries = batteries.map((b) => {
        if (b.id !== battery.id) return b;
        const readings =
          action.voltsBefore !== undefined
            ? [readingFromVolts(`${action.matchId}-before`, now, action.voltsBefore, `Before ${matchName}`), ...b.readings]
            : b.readings;
        return { ...b, status: 'onRobot', statusSince: now, readings };
      });
      return { ...state, batteries, matches: [use, ...matches] };
    }

    case 'takeOffRobot': {
      const battery = findBattery(state, action.batteryId);
      if (battery.status !== 'onRobot') throw new ActionError(`${battery.name} is not on the robot.`);
      if (action.voltsAfter !== undefined && !isValidVolts(action.voltsAfter)) {
        throw new ActionError('That voltage does not look right. Robot batteries read about 11 to 13.5 volts.');
      }
      const open = state.matches.find((m) => m.batteryId === battery.id && m.endedAt === undefined);
      return {
        ...state,
        matches: closeOpenMatch(state.matches, battery.id, now, action.voltsAfter),
        batteries: state.batteries.map((b) => {
          if (b.id !== battery.id) return b;
          const readings =
            action.voltsAfter !== undefined
              ? [
                  readingFromVolts(`${open?.id ?? now}-after`, now, action.voltsAfter, `After ${open?.matchName ?? 'match'}`),
                  ...b.readings,
                ]
              : b.readings;
          return { ...b, status: 'needsCharge', statusSince: now, readings };
        }),
      };
    }

    case 'setStatus': {
      const battery = findBattery(state, action.batteryId);
      let matches = state.matches;
      if (battery.status === 'onRobot') matches = closeOpenMatch(matches, battery.id, now);
      if (battery.status === action.status) return state;
      return {
        ...state,
        matches,
        batteries: state.batteries.map((b) =>
          b.id === battery.id ? { ...b, status: action.status, statusSince: now } : b,
        ),
      };
    }

    case 'addReading': {
      const r = action.reading;
      if (r.volts === undefined && r.resistanceMilliohms === undefined && r.chargePercent === undefined) {
        throw new ActionError('Enter at least one number from the tester.');
      }
      if (r.volts !== undefined && !isValidVolts(r.volts)) {
        throw new ActionError('That voltage does not look right. Robot batteries read about 11 to 13.5 volts.');
      }
      if (r.resistanceMilliohms !== undefined && !(r.resistanceMilliohms > 0 && r.resistanceMilliohms < 500)) {
        throw new ActionError('Internal resistance should be a number of milliohms, usually between 8 and 40.');
      }
      if (r.chargePercent !== undefined && !(r.chargePercent >= 0 && r.chargePercent <= 100)) {
        throw new ActionError('Charge should be between 0 and 100 percent.');
      }
      return withBattery(state, action.batteryId, (b) => ({ ...b, readings: [r, ...b.readings] }));
    }

    case 'deleteReading':
      return withBattery(state, action.batteryId, (b) => ({
        ...b,
        readings: b.readings.filter((r) => r.id !== action.readingId),
      }));

    case 'updateSettings': {
      const next = { ...state.settings, ...action.settings };
      for (const key of [
        'restBeforeChargeMinutes',
        'chargeMinutes',
        'restAfterChargeMinutes',
        'lowVolts',
        'highResistanceMilliohms',
        'oldAfterYears',
      ] as const) {
        const v = next[key];
        if (!Number.isFinite(v) || v < 0) throw new ActionError('Settings need to be numbers of zero or more.');
      }
      return { ...state, settings: next };
    }

    case 'replaceAll':
      return action.state;
  }
}

/** Turns whatever was saved on the phone into a safe AppState. */
export function loadState(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  if (r.version !== 1) return base;
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) };
  const batteries = Array.isArray(r.batteries)
    ? r.batteries.filter((b): b is Battery => !!b && typeof b.id === 'string' && typeof b.name === 'string').map((b) => ({
        ...b,
        readings: Array.isArray(b.readings) ? b.readings : [],
      }))
    : [];
  const ids = new Set(batteries.map((b) => b.id));
  const matches = Array.isArray(r.matches)
    ? r.matches.filter((m): m is MatchUse => !!m && typeof m.id === 'string' && ids.has(m.batteryId))
    : [];
  return { version: 1, settings, batteries, matches };
}
