// Builds a spreadsheet file (comma separated) the team can open in Excel or Google Sheets.
import type { AppState } from './types.ts';

function cell(v: string | number | undefined): string {
  if (v === undefined) return '';
  const s = String(v);
  // Stop spreadsheet apps from treating a cell as a formula.
  const safe = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function when(ms: number | undefined): string {
  return ms === undefined ? '' : new Date(ms).toISOString().replace('T', ' ').slice(0, 16);
}

export function matchLogCsv(state: AppState): string {
  const names = new Map(state.batteries.map((b) => [b.id, b.name]));
  const rows = [['Match', 'Battery', 'Started', 'Ended', 'Volts before', 'Volts after', 'Volts used']];
  for (const m of [...state.matches].reverse()) {
    const used = m.voltsBefore !== undefined && m.voltsAfter !== undefined ? (m.voltsBefore - m.voltsAfter).toFixed(2) : undefined;
    rows.push([m.matchName, names.get(m.batteryId) ?? '', when(m.startedAt), when(m.endedAt), m.voltsBefore?.toString() ?? '', m.voltsAfter?.toString() ?? '', used ?? ''].map((x) => x ?? ''));
  }
  return rows.map((r) => r.map((c) => cell(c)).join(',')).join('\n');
}

export function readingsCsv(state: AppState): string {
  const rows: string[][] = [['Battery', 'Time', 'Volts', 'Internal resistance (milliohms)', 'Charge percent', 'Note']];
  for (const b of state.batteries) {
    for (const r of [...b.readings].reverse()) {
      rows.push([b.name, when(r.at), r.volts?.toString() ?? '', r.resistanceMilliohms?.toString() ?? '', r.chargePercent?.toString() ?? '', r.note ?? '']);
    }
  }
  return rows.map((r) => r.map((c) => cell(c)).join(',')).join('\n');
}
