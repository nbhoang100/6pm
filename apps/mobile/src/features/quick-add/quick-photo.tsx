import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { FlatList, Image, Pressable, Text, View } from 'react-native';

import { keepPhotoAt } from '../../data/device-photo-files';
import { File, Paths } from 'expo-file-system';
import { scanCamera } from '../../../modules/scan-camera';
import { useMoneyActions } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useTheme } from '../../ui/theme/theme';
import { useToast } from '../../ui/toast/toast-host';
import {
  CameraOff,
  dropWaitingPhoto,
  photoInto,
  waitingPhotoUri,
} from '../details/photo-sources';

export function useWaitingPhoto(
  saving: RefObject<boolean>,
  savedSpend: RefObject<string | null>,
  /** A photo already taken before Quick add opened (photo first): it waits with the rest. */
  initialPhoto?: string | null,
) {
  const { t } = useI18n();
  const toast = useToast();
  const actions = useMoneyActions();
  const [photos, setPhotos] = useState<string[]>(initialPhoto ? [initialPhoto] : []);
  const waiting = useRef<string[]>(initialPhoto ? [initialPhoto] : []);
  const picking = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (!saving.current && savedSpend.current === null) {
        waiting.current.forEach(dropWaitingPhoto);
        waiting.current = [];
      }
    };
  }, [saving, savedSpend]);

  const failed = (error: unknown) =>
    toast(t(error instanceof CameraOff ? 'photo.cameraOff' : 'photo.failed'));

  const update = (next: string[]) => {
    waiting.current = next;
    if (mounted.current) setPhotos(next);
  };

  return {
    photo: photos[0] ?? null,
    photos,
    pick: (key: string) => {
      if (picking.current || saving.current) return;
      picking.current = true;
      const uri = waitingPhotoUri();
      void photoInto(key === 'camera' ? 'camera' : 'photos', uri)
        .then((got) => {
          if (!got || !mounted.current || saving.current) {
            dropWaitingPhoto(uri);
            return;
          }
          update([...waiting.current, uri]);
        })
        .catch((error) => {
          dropWaitingPhoto(uri);
          failed(error);
        })
        .finally(() => { picking.current = false; });
    },
    drop: (uri?: string) => {
      const removed = uri ? waiting.current.filter(p => p === uri) : waiting.current;
      removed.forEach(dropWaitingPhoto);
      update(uri ? waiting.current.filter(p => p !== uri) : []);
    },
    keepWith: async (spendId: string): Promise<boolean> => {
      const pending = [...waiting.current];
      for (const from of pending) {
        try {
          const saved = await actions.appendPhoto(
            spendId,
            to => keepPhotoAt(from, to).then(() => true),
          );
          if (!saved) {
            toast(t('photo.failed'));
            continue;
          }
        } catch (error) {
          failed(error);
          continue;
        }

        // Remove from the retry queue only after the DB commit.
        update(waiting.current.filter(uri => uri !== from));
        try {
          dropWaitingPhoto(from);
        } catch {
          // Cache cleanup must not retry a committed photo.
        }
      }
      return waiting.current.length === 0;
    },
  };
}

function WaitingThumbnail({
  uri,
  style,
}: {
  readonly uri: string;
  readonly style: React.ComponentProps<typeof Image>['style'];
}) {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setPreview(null);
    const name = uri.split('/').pop();
    if (!name || !scanCamera?.makeThumbnail) {
      setPreview(uri);
      return;
    }

    const target = new File(Paths.cache, `thumb-${name}`);
    const native = scanCamera;

    void (async () => {
      try {
        if (!target.exists || target.size <= 0) {
          if (target.exists) target.delete();
          await native.makeThumbnail?.(uri, target.uri, 256);
        }
        if (active) {
          setPreview(target.exists && target.size > 0 ? target.uri : uri);
        }
      } catch {
        if (active) setPreview(uri);
      }
    })();

    return () => { active = false; };
  }, [uri]);

  return (
    <Image
      source={preview ? { uri: preview } : undefined}
      style={style}
      onError={() => {
        if (preview !== uri) setPreview(uri);
      }}
    />
  );
}

export function TicketWithPrint({
  photos,
  onPick,
  onDrop,
  children,
}: {
  readonly photos: readonly string[];
  readonly onPick: (key: string) => void;
  readonly onDrop: (uri?: string) => void;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, photos.length - 1));
  const uri = photos[current];

  return (
    <View style={{ gap: 8 }}>
      <View style={{
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: palette.chipBg,
      }}>
        {uri ? (
          <>
            <Image
              source={{ uri }}
              resizeMode="cover"
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
              }}
            />
            <View pointerEvents="none" style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,.55)',
            }} />
          </>
        ) : null}

        <View style={{
          minHeight: uri ? 220 : 0,
          justifyContent: 'space-between',
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 10,
          }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable onPress={() => onPick('camera')}
                    style={{
                      padding: 9,
                      borderRadius: 12,
                      backgroundColor: uri ? '#0008' : palette.sheet,
                    }}>
                    <Text style={{ color: uri ? '#fff' : palette.ink }}>
                      {t('photo.take')}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => onPick('photos')}
                    style={{
                      padding: 9,
                      borderRadius: 12,
                      backgroundColor: uri ? '#0008' : palette.sheet,
                    }}>
                    <Text style={{ color: uri ? '#fff' : palette.ink }}>
                      {t('photo.choose')}
                    </Text>
                  </Pressable>
            </View>
            <Text style={{
              color: uri ? '#fff' : palette.inkSoft,
              fontWeight: '600',
            }}>
              {photos.length}
            </Text>
          </View>

          {children}
        </View>
      </View>

      {photos.length > 0 ? (
        <View style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 8,
        }}>
          <FlatList
            horizontal
            data={photos}
            keyExtractor={(photo) => photo}
            extraData={current}
            showsHorizontalScrollIndicator={false}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={3}
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: 8, alignItems: 'center' }}
            renderItem={({ item: photo, index: i }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('photo.open')} ${i + 1}`}
                onPress={() => setIndex(i)}
              >
                <WaitingThumbnail uri={photo} style={{
                  width: 42,
                  height: 42,
                  borderRadius: 9,
                  borderWidth: i === current ? 2 : 0,
                  borderColor: palette.accent,
                  opacity: i === current ? 1 : 0.6,
                }} />
              </Pressable>
            )}
          />
          <Pressable onPress={() => onDrop(uri)}
            style={{ padding: 10 }}>
            <Text style={{ color: palette.ink, fontSize: 22 }}>
              ×
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
