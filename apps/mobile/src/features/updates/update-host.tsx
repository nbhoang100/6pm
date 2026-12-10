import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import {
  createContext, useContext, useCallback,
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import {
  AppState, Linking, Platform,
  ScrollView, Text, View,
} from 'react-native';

import { useDay } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useTheme } from '../../ui/theme/theme';
import { useToast } from '../../ui/toast/toast-host';
import { PressScale } from '../../ui/primitives/press-scale';
import { PaperEdge } from '../../ui/paper-edge';
import { Symbol } from '../../ui/icons/symbol';
import { body, mono } from '../../ui/type/fonts';
import { SettingRow } from '../settings/setting-rows';
import {
  fetchRelease, isNewerVersion, RELEASE_PAGE,
  resolveInstalledVersion,
  type AppRelease,
} from './update-service';

export function installedVersion(): string {
  return resolveInstalledVersion(
    Constants.expoConfig?.version,
    Application.nativeApplicationVersion,
  );
}

export const UpdateContext = createContext<{
  check: () => void;
  checking: boolean;
} | null>(null);

export function UpdateHost({
  children,
}: { readonly children: ReactNode }) {
  const { t, language } = useI18n();
  const { palette } = useTheme();
  const toast = useToast();
  const day = useDay();
  const ready = day !== null;
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const current = installedVersion();

  const [release, setRelease] = useState<AppRelease | null>(null);
  const [checking, setChecking] = useState(false);
  const busy = useRef(false);

  const check = useCallback(async (manual: boolean) => {
    if (Platform.OS !== 'ios' || busy.current) return;

    if (!current) {
      if (manual) toast(t('update.failed'));
      return;
    }

    if (!manual && pathRef.current !== '/') return;

    busy.current = true;

    try {
      if (!mounted.current) return;
      setChecking(true);

      const latest = await fetchRelease();

      if (!mounted.current || AppState.currentState !== 'active') return;
      if (!manual && pathRef.current !== '/') return;

      if (isNewerVersion(latest.version, current)) {
        setRelease(latest);
      } else if (manual) {
        toast(t('update.current'));
      }
    } catch {
      if (manual && mounted.current) toast(t('update.failed'));
    } finally {
      busy.current = false;
      if (mounted.current) setChecking(false);
    }
  }, [current, t, toast]);

  useEffect(() => {
    if (!ready || pathname !== '/' || __DEV__ || Platform.OS !== 'ios') return;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (AppState.currentState === 'active') {
          void check(false);
        }
      }, 3000);
    };

    schedule();

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') schedule();
      else clearTimeout(timer);
    });

    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [ready, pathname, check]);

  const install = async () => {
    if (!release) return;

    try {
      // The blocking screen stays up on return from the browser: the update is
      // not done until the new version is actually installed.
      await Linking.openURL(RELEASE_PAGE);
    } catch {
      toast(t('update.failed'));
    }
  };

  return (
    <UpdateContext.Provider value={{
      check: () => void check(true),
      checking,
    }}>
      {release !== null ? (
        <View style={{
          flex: 1,
          backgroundColor: '#FAF5EC',
        }}>
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              paddingHorizontal: 24,
              paddingVertical: 32,
            }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{
              width: '100%',
              maxWidth: 440,
              alignSelf: 'center',
              gap: 16,
            }}>
              <View style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                backgroundColor: '#1E9E62',
                alignSelf: 'center',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Symbol name="arrow_upward" size={30} color="#FFFFFF" />
              </View>

              <Text accessibilityRole="header" style={{
                ...body(19, 800),
                color: palette.ink,
                textAlign: 'center',
              }}>
                {language === 'vi'
                  ? 'Cần cập nhật SpendMate'
                  : 'SpendMate needs an update'}
              </Text>

              <Text style={{
                ...body(13.5),
                color: palette.inkSoft,
                textAlign: 'center',
                lineHeight: 20,
              }}>
                {language === 'vi'
                  ? 'Bản bạn đang dùng đã cũ. Cập nhật lên bản mới nhất để tiếp tục dùng app.'
                  : 'Your version is out of date. Update to the latest version to keep using the app.'}
              </Text>

              <View>
                <View style={{
                  backgroundColor: '#FFFDF6',
                  borderWidth: 1,
                  borderColor: '#E9DFC9',
                  borderRadius: 6,
                  paddingHorizontal: 16,
                  paddingTop: 6,
                  paddingBottom: 10,
                }}>
                  <View style={{
                    position: 'absolute',
                    top: -13,
                    left: '50%',
                    marginLeft: -59,
                    width: 118,
                    height: 24,
                    backgroundColor: 'rgba(246,220,141,0.75)',
                    transform: [{ rotate: '-2deg' }],
                  }} />
                  <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: 8,
                  }}>
                    <Text style={{ ...mono(11, 500, 0.14), color: '#8A8172' }}>
                      SPENDMATE
                    </Text>
                    <Text style={{ ...mono(11, 500, 0.14), color: '#8A8172' }}>
                      {language === 'vi' ? 'BẢN MỚI NHẤT' : 'LATEST VERSION'}
                    </Text>
                  </View>
                  {[
                    [t('update.installed'), current, palette.ink],
                    [t('update.latest'), release?.version ?? '', '#1E9E62'],
                    [
                      t('update.size'),
                      `${((release?.size ?? 0) / 1000000).toFixed(1)} MB`,
                      palette.ink,
                    ],
                  ].map(([label, value, valueColor], index) => (
                    <View key={index} style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      borderTopWidth: index === 0 ? 0 : 1.5,
                      borderTopColor: '#DDD2BA',
                      borderStyle: 'dashed',
                      paddingVertical: 8,
                    }}>
                      <Text style={{
                        ...mono(11.5, 500, 0.08),
                        color: '#8A8172',
                        flex: 1,
                      }}>
                        {(label ?? '').toUpperCase()}
                      </Text>
                      <Text style={{
                        ...mono(13, 600),
                        color: valueColor,
                      }}>
                        {value}
                      </Text>
                    </View>
                  ))}
                  <Text style={{
                    ...mono(11.5, 600, 0.08),
                    color: palette.ink,
                    paddingTop: 10,
                  }}>
                    {t('update.whatsNew').toUpperCase()}
                  </Text>
                  <Text selectable style={{
                    ...body(14),
                    color: palette.inkSoft,
                    lineHeight: 22,
                    paddingTop: 6,
                  }}>
                    {release?.localizedDescription}
                  </Text>
                </View>
                <PaperEdge color="#FFFDF6" height={9} step={14} />
              </View>

              <PressScale
                accessibilityRole="button"
                onPress={() => void install()}
                style={{
                  minHeight: 52,
                  borderRadius: 13,
                  backgroundColor: '#1E9E62',
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 12,
                }}
              >
                <Text style={{
                  ...body(15.5, 700),
                  color: '#FFFFFF',
                  textAlign: 'center',
                }}>
                  {language === 'vi' ? 'Cập nhật ngay' : 'Update now'}
                </Text>
              </PressScale>

              <Text style={{
                ...body(12.5),
                color: palette.inkSoft,
                textAlign: 'center',
              }}>
                {language === 'vi'
                  ? '🔒 Không có nút bỏ qua — chưa cập nhật thì chưa vào được app.'
                  : '🔒 No skip button — you can’t use the app until you update.'}
              </Text>
            </View>
          </ScrollView>
        </View>
      ) : children}
    </UpdateContext.Provider>
  );
}

export function UpdateSettingsRow() {
  const { t } = useI18n();
  const update = useContext(UpdateContext);

  if (!update || Platform.OS !== 'ios') return null;

  return (
    <SettingRow
      first
      icon="download"
      label={t('update.check')}
      value={update.checking
        ? t('update.checking')
        : installedVersion()}
      {...(update.checking ? {} : { onPress: update.check })}
    />
  );
}
