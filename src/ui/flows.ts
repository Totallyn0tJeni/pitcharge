// Forms shared by more than one screen.
import { Alert } from 'react-native';
import type { Pit } from './context.ts';
import { newId, parseNumber } from '../storage.ts';
import type { Battery } from '../logic/types.ts';

function badNumber(): false {
  Alert.alert('Check the number', 'Type a number like 12.9, or leave the box empty.');
  return false;
}

export function askPutOnRobot(pit: Pit, battery: Battery) {
  const count = pit.state.matches.length + 1;
  pit.ask({
    title: `Put ${battery.name} on the robot`,
    fields: [
      { key: 'match', label: 'Match', placeholder: `Qualification ${count}` },
      { key: 'volts', label: 'Volts before the match (optional)', placeholder: '13.0', keyboard: 'decimal-pad' },
    ],
    submitLabel: 'Put it on the robot',
    onSubmit: (v) => {
      const volts = parseNumber(v.volts);
      if (Number.isNaN(volts)) return badNumber();
      return pit.dispatch({
        type: 'putOnRobot',
        batteryId: battery.id,
        matchId: newId(),
        matchName: v.match.trim() || `Qualification ${count}`,
        ...(volts !== undefined ? { voltsBefore: volts } : {}),
      });
    },
  });
}

export function askTakeOff(pit: Pit, battery: Battery) {
  pit.ask({
    title: `Take ${battery.name} off the robot`,
    message: 'It will rest before it goes on the charger.',
    fields: [{ key: 'volts', label: 'Volts after the match (optional)', placeholder: '12.3', keyboard: 'decimal-pad' }],
    submitLabel: 'Take it off',
    onSubmit: (v) => {
      const volts = parseNumber(v.volts);
      if (Number.isNaN(volts)) return badNumber();
      return pit.dispatch({ type: 'takeOffRobot', batteryId: battery.id, ...(volts !== undefined ? { voltsAfter: volts } : {}) });
    },
  });
}

export function askReading(pit: Pit, battery: Battery) {
  pit.ask({
    title: `Tester reading for ${battery.name}`,
    message: 'Fill in whatever your battery tester shows.',
    fields: [
      { key: 'volts', label: 'Volts', placeholder: '12.9', keyboard: 'decimal-pad' },
      { key: 'resistance', label: 'Internal resistance (milliohms)', placeholder: '14', keyboard: 'decimal-pad', hint: 'A tester showing 0.014 ohms means 14 milliohms.' },
      { key: 'charge', label: 'Charge percent', placeholder: '100', keyboard: 'number-pad' },
      { key: 'note', label: 'Note (optional)', placeholder: 'After practice field' },
    ],
    submitLabel: 'Save reading',
    onSubmit: (v) => {
      const volts = parseNumber(v.volts);
      let resistance = parseNumber(v.resistance);
      const charge = parseNumber(v.charge);
      if ([volts, resistance, charge].some((n) => Number.isNaN(n))) return badNumber();
      // Some testers show ohms (0.014). Turn that into milliohms.
      if (resistance !== undefined && resistance > 0 && resistance < 1) resistance = Math.round(resistance * 10000) / 10;
      return pit.dispatch({
        type: 'addReading',
        batteryId: battery.id,
        reading: {
          id: newId(),
          at: Date.now(),
          ...(volts !== undefined ? { volts } : {}),
          ...(resistance !== undefined ? { resistanceMilliohms: resistance } : {}),
          ...(charge !== undefined ? { chargePercent: charge } : {}),
          ...(v.note.trim() ? { note: v.note.trim() } : {}),
        },
      });
    },
  });
}

export function askBattery(pit: Pit, battery?: Battery) {
  pit.ask({
    title: battery ? `Edit ${battery.name}` : 'Add a battery',
    message: battery ? undefined : 'Use the name or number written on the battery.',
    fields: [
      { key: 'name', label: 'Name', placeholder: '2026 A', initial: battery?.name },
      { key: 'year', label: 'Year bought (optional)', placeholder: String(new Date().getFullYear()), keyboard: 'number-pad', initial: battery?.yearBought ? String(battery.yearBought) : '' },
    ],
    submitLabel: battery ? 'Save' : 'Add battery',
    onSubmit: (v) => {
      const year = parseNumber(v.year);
      const thisYear = new Date().getFullYear();
      if (Number.isNaN(year) || (year !== undefined && (year < 2000 || year > thisYear + 1 || !Number.isInteger(year)))) {
        Alert.alert('Check the year', `Type a year like ${thisYear}, or leave it empty.`);
        return false;
      }
      return battery
        ? pit.dispatch({ type: 'renameBattery', batteryId: battery.id, name: v.name, ...(year ? { yearBought: year } : {}) })
        : pit.dispatch({ type: 'addBattery', id: newId(), name: v.name, ...(year ? { yearBought: year } : {}) });
    },
  });
}
