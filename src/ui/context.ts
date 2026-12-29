import { createContext, useContext } from 'react';
import type { AppState } from '../logic/types.ts';
import type { Action } from '../logic/state.ts';
import type { FormRequest } from './FormSheet.tsx';

export interface Pit {
  state: AppState;
  now: number;
  /** Applies a change. Shows the problem and returns false if the change is not allowed. */
  dispatch: (action: Action) => boolean;
  ask: (form: FormRequest) => void;
  form: FormRequest | null;
  closeForm: () => void;
  openBattery: (id: string) => void;
}

export const PitContext = createContext<Pit | null>(null);

export function usePit(): Pit {
  const pit = useContext(PitContext);
  if (!pit) throw new Error('usePit must be used inside the app');
  return pit;
}
