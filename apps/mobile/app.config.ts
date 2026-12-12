
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppVariant = 'dev' | 'prd' | 'e2e-test' | 'spendmate';

interface VariantConfig {
  name: string;
  bundleIdentifier: string;
  androidPackage: string;
  appGroup: string;
  scheme: string;
  /** Upstream host for applinks/API, or null when this build talks to no server. */
  host: string | null;
  legacyHost: string | null;
  updates: boolean;
  increasedMemory: boolean;
}

const APPLE_TEAM_ID = process.env['APPLE_TEAM_ID'];
const IOS_DEPLOYMENT_TARGET = '17.0';

const APP_NAME = 'SpendMate';
const APP_VERSION = '6.0.6';
const APP_ID = 'com.nbhoang.spendmate';
const APP_GROUP = 'group.com.nbhoang.spendmate';
const APP_SCHEME = 'spendmate';

const DEV: VariantConfig = {
  name: APP_NAME,
  bundleIdentifier: APP_ID,
  androidPackage: APP_ID,
  appGroup: APP_GROUP,
  scheme: APP_SCHEME,
  host: 'dev.at6pm.app',
  legacyHost: '6pm-dev.oddeggs.studio',
  updates: false,
  increasedMemory: false,
};

/**
 * The release configuration: no server at all. `apiBase` is null and there are no upstream
 * associated domains, so backup/together/FX/funnel have nowhere to send anything (ADR-0001).
 * The build workflow sets APP_VARIANT=e2e-test, so that variant resolves here too and the
 * shipped IPA can never reach the upstream 6pm hosts.
 */
const SPENDMATE: VariantConfig = {
  name: APP_NAME,
  bundleIdentifier: APP_ID,
  androidPackage: APP_ID,
  appGroup: APP_GROUP,
  scheme: APP_SCHEME,
  host: null,
  legacyHost: null,
  updates: false,
  increasedMemory: false,
};

const VARIANTS: Record<AppVariant, VariantConfig> = {
  dev: DEV,
  spendmate: SPENDMATE,
  'e2e-test': SPENDMATE,
  prd: {
    name: APP_NAME,
    bundleIdentifier: APP_ID,
    androidPackage: APP_ID,
    appGroup: APP_GROUP,
    scheme: APP_SCHEME,
    host: 'at6pm.app',
    legacyHost: '6pm.oddeggs.studio',
    updates: false,
    increasedMemory: false,
  },
};

function resolveVariant(): AppVariant {
  const raw = process.env['APP_VARIANT'];

  if (raw === undefined || raw === '') return 'dev';

  if (
    raw === 'dev' ||
    raw === 'prd' ||
    raw === 'e2e-test' ||
    raw === 'spendmate'
  ) {
    return raw;
  }

  throw new Error(
    `APP_VARIANT must be dev, prd, e2e-test or spendmate, not "${raw}"`,
  );
}

const appVariant = resolveVariant();
const variant = VARIANTS[appVariant];

const PERMISSION = (
  JSON.parse(
    readFileSync(join(__dirname, 'locales/en.json'), 'utf8'),
  ) as {
    ios: Record<
      | 'NSCameraUsageDescription'
      | 'NSPhotoLibraryUsageDescription'
      | 'NSPhotoLibraryAddUsageDescription'
      | 'NSLocationWhenInUseUsageDescription',
      string
    >;
  }
).ios;


const LAUNCH_BACKGROUND = '#FFFFFF';
const NOTIFICATION_ACCENT = '#007AFF';

const FONTS = [
  'BricolageGrotesque-Variable',
  'BeVietnamPro-Regular',
  'BeVietnamPro-Medium',
  'BeVietnamPro-SemiBold',
  'BeVietnamPro-Bold',
  'IBMPlexMono-Regular',
  'IBMPlexMono-Medium',
  'IBMPlexMono-SemiBold',
  'PatrickHand-Regular',
  'MaterialSymbolsRounded-Variable',
  'Prata-Regular',
  'Newsreader-Variable',
  'DelaGothicOne-Regular',
  'DarkerGrotesque-Variable',
  'Alegreya-Variable',
  'TiltNeon',
  'BigShouldersDisplay-Variable',
  'Grandstander-Variable',
  'Spectral-Regular',
  'Spectral-Medium',
  'Spectral-SemiBold',
  'Literata-Variable',
  'Epilogue-Variable',
  'Archivo-Variable',
  'PlusJakartaSans-Variable',
  'AlegreyaSans-Regular',
  'AlegreyaSans-Medium',
  'AlegreyaSans-Bold',
  'AlegreyaSans-ExtraBold',
  'BaiJamjuree-Regular',
  'BaiJamjuree-Medium',
  'BaiJamjuree-SemiBold',
  'BaiJamjuree-Bold',
  'Geist-Variable',
  'Lexend-Variable',
].map((name) => `./assets/fonts/${name}.ttf`);

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,

  name: variant.name,
  slug: 'spendmate',
  scheme: variant.scheme,
  version: APP_VERSION,

  orientation: 'portrait',
  icon: './assets/icon/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: LAUNCH_BACKGROUND,

  runtimeVersion: process.env.EXPO_LOCAL_RUNTIME
    ? 'local'
    : { policy: 'fingerprint' },

  updates: {
    enabled: false,
    checkAutomatically: 'NEVER',
  },

  ios: {
    bundleIdentifier: variant.bundleIdentifier,

    icon: {
      light: './assets/icon/icon.png',
      dark: './assets/icon/icon-dark.png',
      tinted: './assets/icon/icon-tinted.png',
    },

    ...(APPLE_TEAM_ID
      ? { appleTeamId: APPLE_TEAM_ID }
      : {}),

    deploymentTarget: IOS_DEPLOYMENT_TARGET,
    supportsTablet: true,

    associatedDomains: variant.host
      ? [
          `applinks:${variant.host}`,
          `webcredentials:${variant.host}`,
          ...(variant.legacyHost
            ? [`applinks:${variant.legacyHost}`]
            : []),
        ]
      : [],

    usesAppleSignIn: false,

    entitlements: {
      'com.apple.security.application-groups': [
        variant.appGroup,
      ],
      'com.apple.developer.usernotifications.time-sensitive': true,

      ...(variant.increasedMemory
        ? {
            'com.apple.developer.kernel.increased-memory-limit': true,
          }
        : {}),
    },

    config: {
      usesNonExemptEncryption: false,
    },

    infoPlist: {
      CFBundleAllowMixedLocalizations: true,
      NSSupportsLiveActivities: true,

      CFBundleDocumentTypes: [
        {
          CFBundleTypeName: 'Spending history',
          CFBundleTypeRole: 'Viewer',
          LSHandlerRank: 'Alternate',
          LSItemContentTypes: [
            'public.comma-separated-values-text',
            'org.openxmlformats.spreadsheetml.sheet',
          ],
        },
      ],

      LSSupportsOpeningDocumentsInPlace: false,
    },
  },

  android: {
    package: variant.androidPackage,

    adaptiveIcon: {
      foregroundImage:
        './assets/android/adaptive-foreground.png',
      backgroundImage:
        './assets/android/adaptive-background.png',
      monochromeImage:
        './assets/android/adaptive-monochrome.png',
    },

    allowBackup: false,

    permissions: [
      'android.permission.SCHEDULE_EXACT_ALARM',
    ],

    intentFilters: variant.host
      ? [
          {
            action: 'VIEW',
            autoVerify: true,
            data: [
              {
                scheme: 'https',
                host: variant.host,
                path: '/app',
              },
              {
                scheme: 'https',
                host: variant.host,
                pathPrefix: '/app/',
              },
            ],
            category: ['BROWSABLE', 'DEFAULT'],
          },
        ]
      : [],

    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },

  locales: {
    en: './locales/en.json',
    vi: './locales/vi.json',
    'zh-Hans': './locales/zh-Hans.json',
    ja: './locales/ja.json',
    ko: './locales/ko.json',
    th: './locales/th.json',
    id: './locales/id.json',
    es: './locales/es.json',
    fr: './locales/fr.json',
    de: './locales/de.json',
  },

  plugins: [
    'expo-router',

    [
      'expo-sqlite',
      { useSQLCipher: true },
    ],

    [
      'expo-font',
      { fonts: FONTS },
    ],

    [
      'expo-splash-screen',
      {
        backgroundColor: LAUNCH_BACKGROUND,
        dark: {
          backgroundColor: LAUNCH_BACKGROUND,
        },
      },
    ],

    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 37,
          targetSdkVersion: 36,
          minSdkVersion: 26,
        },
      },
    ],

    [
      'expo-localization',
      {
        supportedLocales: [
          'en',
          'vi',
          'zh-Hans',
          'ja',
          'ko',
          'th',
          'id',
          'es',
          'fr',
          'de',
        ],
      },
    ],

    [
      'expo-camera',
      {
        cameraPermission:
          PERMISSION.NSCameraUsageDescription,
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],


    [
      'expo-media-library',
      {
        photosPermission:
          PERMISSION.NSPhotoLibraryUsageDescription,
        savePhotosPermission:
          PERMISSION.NSPhotoLibraryAddUsageDescription,
        granularPermissions: ['photo'],
      },
    ],

    [
      'expo-location',
      {
        locationWhenInUsePermission:
          PERMISSION.NSLocationWhenInUseUsageDescription,
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
      },
    ],

    'expo-apple-authentication',

    './plugins/with-extension-versions',

    [
      '@bacons/apple-targets',
      APPLE_TEAM_ID
        ? { appleTeamId: APPLE_TEAM_ID }
        : {},
    ],

    [
      '@sentry/react-native/expo',
      {
        organization: 'quocs',
        project: '6pm',
        url: 'https://sentry.io/',
        disableAutoUpload: true,
      },
    ],


    './plugins/with-app-intents',

    [
      'expo-notifications',
      {
        enableBackgroundRemoteNotifications: false,
        icon: './assets/android/notification-icon.png',
        color: NOTIFICATION_ACCENT,
      },
    ],

    [
      './plugins/with-android-shortcuts',
      { background: LAUNCH_BACKGROUND },
    ],

    './plugins/with-android-widgets',

    './plugins/with-android-large-screens',
  ],

  experiments: {
    typedRoutes: true,
  },

  extra: {
    ...config.extra,
    appVariant,
    // No apiBase key at all in the no-server variants: apiBase() reads it as null.
    ...(variant.host ? { apiBase: `https://${variant.host}/api` } : {}),
    appGroup: variant.appGroup,
  },
});
