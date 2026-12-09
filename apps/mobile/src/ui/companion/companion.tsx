import type {
  CompanionForm,
  CompanionMood,
} from './companion-mood';

/**
 * SpendMate 5.0: companions are no longer rendered.
 * Temporary compatibility until all legacy callers are removed.
 */
export interface CompanionProps {
  readonly size: number;
  readonly mood: CompanionMood;
  readonly form?: CompanionForm;
  readonly serious?: boolean;
  readonly cue?: number;
}

export function Companion(_props: CompanionProps) {
  return null;
}
