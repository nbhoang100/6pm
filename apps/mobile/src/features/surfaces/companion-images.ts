
import type { CompanionForm } from '../../ui/companion/companion-mood';

/** The moods the surfaces show: the widgets follow the hour, a waiting payment thinks. */
export const SURFACE_MOODS = ['calm', 'happy', 'wave', 'nod', 'sleepy', 'think'] as const;
export type SurfaceMood = (typeof SURFACE_MOODS)[number];

/**
 * Each picture a surface draws, in points: the small widget's (36) and the large one's title (22)
 * in every mood the hour can bring; the waiting payment's Dynamic Island (24, 26, 46) and Lock
 * Screen (52); the share card's (40) and the Siri snippet's (44).
 */
export function companionImageName(mood: SurfaceMood, size: number): string {
  return `companion-${mood}-${size}`;
}

/** One still companion as a PNG, base64, drawn off screen with the app's own drawing. */
export function renderCompanion(
  _mood: SurfaceMood,
  _size: number,
  _form: CompanionForm,
): string | null {
  return null;
}

export function renderCompanions(
  _form: CompanionForm,
): { name: string; png: string }[] {
  return [];
}
