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
    release.size <= 0
  ) {
    throw new Error('Invalid release metadata');
  }

  return release;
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
