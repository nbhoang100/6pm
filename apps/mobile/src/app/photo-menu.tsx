import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Text, View } from 'react-native';
import { useI18n } from '../i18n/i18n';
import { Symbol } from '../ui/icons/symbol';
import { DashedRule } from '../ui/dashed-rule';
import { PaperEdge } from '../ui/paper-edge';
import { dropWaitingPhoto, photoInto, waitingPhotoUri } from '../features/details/photo-sources';
import { haptics } from '../ui/haptics';
import { SheetScreen } from '../ui/navigation/sheet-screen';
import { PressScale } from '../ui/primitives/press-scale';
import { useTheme } from '../ui/theme/theme';
import { body } from '../ui/type/fonts';

export default function PhotoMenu() {
  const router = useRouter();
  const opening = useRef(false);
  const { palette } = useTheme();
  const { t } = useI18n();

  const options = [
    {
      key: 'camera',
      icon: 'photo_camera',
      title: t('photo.menu.camera'),
      subtitle: t('photo.menu.cameraHint'),
    },
    {
      key: 'qr',
      icon: 'qr_code_scanner',
      title: t('photo.menu.qr'),
      subtitle: t('photo.menu.qrHint'),
    },
    {
      key: 'photos',
      icon: 'photo_library',
      title: t('photo.menu.library'),
      subtitle: t('photo.menu.libraryHint'),
    },
  ] as const;

  /**
   * Photo first: open the camera or the library straight away, then carry the picked photo
   * into Quick add, where the amount comes after the shot. Nothing taken means staying on
   * this sheet; a failure falls back to Quick add, which shows it and lets the person retry.
   */
  const pickFirst = async (key: 'camera' | 'photos') => {
    if (opening.current) return;
    opening.current = true;
    haptics.tap();
    const uri = waitingPhotoUri();
    try {
      const got = await photoInto(key, uri);
      if (!got) {
        dropWaitingPhoto(uri);
        opening.current = false;
        return;
      }
    } catch {
      opening.current = false;
      router.replace({
        pathname: '/quick-add',
        params: { face: 'out', photoSource: key },
      });
      return;
    }
    router.replace({
      pathname: '/quick-add',
      params: { face: 'out', waitingPhoto: uri },
    });
  };

  return (
    <SheetScreen
      fit
      gap={16}
      title={t('photo.menu.title')}
    >
      <Text style={{
        ...body(14),
        color: palette.inkSoft,
        textAlign: 'center',
      }}>
        {t('photo.menu.hint')}
      </Text>

      <View style={{
        backgroundColor: '#FFFDF6',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#EADFC6',
        boxShadow: palette.cardShadow,
        overflow: 'hidden',
      }}>
        {options.map((item, index) => (
          <PressScale
            key={item.key}
            accessibilityRole="button"
            highlight
            onPress={() => {
              if (item.key === 'qr') {
                if (opening.current) return;
                opening.current = true;
                haptics.tap();
                router.replace('/scan');
              } else {
                void pickFirst(item.key);
              }
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 16,
            }}
          >
            {index > 0 ? (
              <DashedRule
                color="#E7DCC3"
                style={{ position: 'absolute', top: 0, left: 16, right: 16 }}
              />
            ) : null}
            <View style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: palette.chipBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Symbol name={item.icon} size={24} color={palette.ink} />
            </View>

            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{
                ...body(16, 600),
                color: palette.ink,
              }}>{item.title}</Text>
              <Text style={{
                ...body(12.5),
                color: palette.inkSoft,
              }}>{item.subtitle}</Text>
            </View>

            <Symbol name="chevron_right" size={20} color={palette.inkSoft} />
          </PressScale>
        ))}
      </View>
      <PaperEdge color="#FFFDF6" />

      <PressScale
        accessibilityRole="button"
        onPress={() => router.back()}
        style={{
          backgroundColor: palette.chipBg,
          borderRadius: 18,
          padding: 15,
          alignItems: 'center',
        }}
      >
        <Text style={{
          ...body(16, 600),
          color: palette.ink,
        }}>{t('photo.menu.cancel')}</Text>
      </PressScale>
    </SheetScreen>
  );
}
