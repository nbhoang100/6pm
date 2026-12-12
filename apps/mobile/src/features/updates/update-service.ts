export const RELEASE_PAGE =
  'https://github.com/nbhoang100/SpendMate/releases/latest';

export const SOURCE_URL =
  `${RELEASE_PAGE}/download/spendmate-source.json`;

const BUNDLE_ID = 'com.nbhoang.spendmate';

export interface AppRelease {
  readonly version: string;
  readonly localizedDescription: string;
  readonly downloadURL: string;
  readonly size: number;
  /**
   * The oldest version allowed to keep running, when the release declares one. Below it
   * the update is required (after the grace period); at or above it a newer release is
   * only ever an optional prompt. Absent in today's source JSON — the workflow does not
   * emit it yet — so the grace period alone decides.
   */
  readonly minVersion?: string;
}

function versionParts(version: string): number[] | null {
  if (!/^\d+\.\d+\.\d+$/.test(version)) return null;
  const parts = version.split('.').map(Number);
  return parts.every(Number.isSafeInteger) ? parts : null;
}

export function resolveInstalledVersion(
  bundled: string | null | undefined,
  native: string | null | undefined,
): string {
  return [bundled, native].find(
    value => typeof value === 'string' && versionParts(value) !== null,
  ) ?? '';
}

export const CHECK_INTERVAL = 24 * 60 * 60 * 1000;

export function shouldCheckForUpdate(
  now: number,
  last: number,
): boolean {
  if (!Number.isFinite(last) || last <= 0) return true;
  const elapsed = now - last;
  return elapsed < 0 || elapsed >= CHECK_INTERVAL;
}

export function isNewerVersion(
  latest: string,
  current: string,
): boolean {
  const a = versionParts(latest);
  const b = versionParts(current);

  if (!a || !b) return false;

  for (let i = 0; i < 3; i++) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left !== right) return left > right;
  }

  return false;
}

/**
 * How long a newer release stays an optional, dismissible prompt before it may block
 * the app. Anchored to when this phone first saw the version (stored locally), never to
 * a date in the source JSON: a compromised or mistaken release cannot backdate its way
 * into an instant hard block.
 */
export const UPDATE_GRACE_PERIOD = 3 * 24 * 60 * 60 * 1000;

export type UpdateRequirement = 'none' | 'optional' | 'required';

/**
 * Whether `latest` may block `current` yet. No newer release: none. A release declaring
 * `minVersion` only ever requires phones below it; without one, every older phone is
 * eventually required. Either way nothing blocks until the grace period since
 * `firstSeenAt` (this phone's first sight of this version) has passed; an unknown or
 * future `firstSeenAt` never blocks.
 */
export function updateRequirement(
  latest: AppRelease,
  current: string,
  now: number,
  firstSeenAt: number,
): UpdateRequirement {
  if (!isNewerVersion(latest.version, current)) return 'none';
  if (
    latest.minVersion !== undefined &&
    !isNewerVersion(latest.minVersion, current)
  ) {
    return 'optional';
  }
  const graceElapsed =
    Number.isFinite(firstSeenAt) &&
    firstSeenAt > 0 &&
    now - firstSeenAt >= UPDATE_GRACE_PERIOD;
  return graceElapsed ? 'required' : 'optional';
}

/** What the phone remembers between update checks, stored locally. */
export interface UpdateState {
  /** When the last successful check finished (the 24h throttle). */
  readonly lastCheckAt: number;
  /** The newest version this phone has seen, and when it first saw it. */
  readonly seenVersion: string;
  readonly firstSeenAt: number;
}

export const EMPTY_UPDATE_STATE: UpdateState = {
  lastCheckAt: 0,
  seenVersion: '',
  firstSeenAt: 0,
};

/** The stored update state; anything unreadable is no state at all (never blocks). */
export function parseUpdateState(
  raw: string | null | undefined,
): UpdateState {
  if (!raw) return EMPTY_UPDATE_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_UPDATE_STATE;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return EMPTY_UPDATE_STATE;
  }
  const { lastCheckAt, seenVersion, firstSeenAt } = parsed as {
    lastCheckAt?: unknown;
    seenVersion?: unknown;
    firstSeenAt?: unknown;
  };
  const stamp = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? value
      : 0;
  return {
    lastCheckAt: stamp(lastCheckAt),
    seenVersion:
      typeof seenVersion === 'string' && versionParts(seenVersion) !== null
        ? seenVersion
        : '',
    firstSeenAt: stamp(firstSeenAt),
  };
}

export function parseRelease(data: unknown): AppRelease {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid update source');
  }

  const source = data as {
    apps?: {
      bundleIdentifier?: string;
      versions?: AppRelease[];
    }[];
  };

  const app = source.apps?.find(
    item => item.bundleIdentifier === BUNDLE_ID,
  );

  const release = app?.versions?.[0];

  if (
    !release ||
    typeof release.version !== 'string' ||
    !versionParts(release.version) ||
    typeof release.localizedDescription !== 'string' ||
    typeof release.downloadURL !== 'string' ||
    release.downloadURL !==
      `https://github.com/nbhoang100/SpendMate/releases/download/spendmate-v${release.version}/SpendMate-${release.version}.ipa` ||
    !Number.isSafeInteger(release.size) ||
    release.size <= 0 ||
    (release.minVersion !== undefined &&
      (typeof release.minVersion !== 'string' ||
        !versionParts(release.minVersion) ||
        isNewerVersion(release.minVersion, release.version)))
  ) {
    throw new Error('Invalid release metadata');
  }

  return {
    version: release.version,
    localizedDescription: release.localizedDescription,
    downloadURL: release.downloadURL,
    size: release.size,
    ...(release.minVersion === undefined
      ? {}
      : { minVersion: release.minVersion }),
  };
}

export async function fetchRelease(): Promise<AppRelease> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(SOURCE_URL, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      throw new Error(`Update HTTP ${response.status}`);
    }

    return parseRelease(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}
