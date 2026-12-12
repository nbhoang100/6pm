import { useSurfaceWriters } from './use-surface-writers';

/**
 * The app's side of its extensions: writes what they show.
 */
export function SurfacesSync() {
  useSurfaceWriters();
  return null;
}
