// Core data types for Pitcharge. No React Native imports here, so the
// logic can be tested with Node's own test runner.

/** Where a battery is in the pit cycle. */
export type BatteryStatus =
  | 'onRobot' // in the robot for a match
  | 'needsCharge' // just came off the robot, resting before it goes on the charger
  | 'charging' // on the charger
  | 'coolingDown' // off the charger, resting before it is used
  | 'ready' // charged and rested
  | 'retired'; // no longer used in matches

export interface Reading {
  id: string;
  at: number; // milliseconds since 1970
  volts?: number;
  /** Internal resistance in milliohms, as a battery tester shows it. */
  resistanceMilliohms?: number;
  chargePercent?: number;
  note?: string;
}

export interface Battery {
  id: string;
  name: string;
  /** Year the battery was bought, for example 2025. */
  yearBought?: number;
  status: BatteryStatus;
  statusSince: number;
  createdAt: number;
  readings: Reading[]; // newest first
}

export interface MatchUse {
  id: string;
  batteryId: string;
  matchName: string;
  startedAt: number;
  endedAt?: number;
  voltsBefore?: number;
  voltsAfter?: number;
}

export interface Settings {
  teamName: string;
  /** Minutes a battery rests after a match before it goes on the charger. */
  restBeforeChargeMinutes: number;
  /** Rough time a full charge takes on your chargers. */
  chargeMinutes: number;
  /** Minutes a battery rests after charging before it is used. */
  restAfterChargeMinutes: number;
  /** A ready battery below this voltage gets a warning. */
  lowVolts: number;
  /** A battery above this internal resistance gets a warning. */
  highResistanceMilliohms: number;
  /** A battery older than this many years gets a warning. */
  oldAfterYears: number;
}

export interface AppState {
  version: 1;
  batteries: Battery[];
  matches: MatchUse[]; // newest first
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  teamName: '',
  restBeforeChargeMinutes: 10,
  chargeMinutes: 75,
  restAfterChargeMinutes: 15,
  lowVolts: 12.5,
  highResistanceMilliohms: 20,
  oldAfterYears: 3,
};

export function emptyState(): AppState {
  return { version: 1, batteries: [], matches: [], settings: { ...DEFAULT_SETTINGS } };
}
