import { Text, View } from 'react-native';

import type { LookConfig, LookId } from '@6pm/theme';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body, display, leading } from '../../ui/type/fonts';
import type { MaxFrom } from './max-context';
import { MaxGlow } from './max-glow';
import { HeroArt } from './max-hero-art';
import { MAX_CREAM, MAX_FONT, MAX_INK, MAX_PAGE } from './max-colours';

/** How far the glow reaches down the page behind the headline and the tiles. */
const GLOW = 560;

/**
 * The top of the Max sheet (prototype `App:1048-1079`): the paid skies blurred into a glow that
 * fades down behind the page, a picture of the reason it was opened (the living scenes, live,
 * with the companion, for the looks), the grabber, the close button and the wordmark.
 */
export function MaxHero({
  from,
  hour,
  configs,
  safe,
  onClose,
  bare = false,
}: {
  readonly from: MaxFrom;
  readonly hour: number;
  readonly configs: Readonly<Partial<Record<LookId, Partial<LookConfig>>>>;
  readonly safe: string;
  readonly onClose: () => void;
  /** On a page of its own rather than a sheet: no grabber, and the page draws the close button. */
  readonly bare?: boolean;
}) {
  const { t } = useI18n();
  return (
    <View style={{ height: 300, zIndex: 0 }}>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: -50, right: -50, top: -50, height: GLOW }}
      >
        <MaxGlow hour={hour} configs={configs} blur={44} saturation={1.3} opacity={0.7} inset={0} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: GLOW,
          backgroundImage:
            'radial-gradient(80% 45% at 50% 22%, rgba(15,12,20,0) 0%, rgba(15,12,20,.4) 100%)',
        }}
      />
      {/* The prototype masks the glow out from halfway down; on the page's own colour that is
          the page colour coming in. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: -50,
          right: -50,
          top: -50,
          height: GLOW,
          backgroundImage: `linear-gradient(180deg, rgba(15,12,20,0) 45%, ${MAX_PAGE} 100%)`,
        }}
      />
      {bare ? null : (
        <>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 8,
              alignSelf: 'center',
              width: 36,
              height: 5,
              borderRadius: 9,
              backgroundColor: 'rgba(255,255,255,.4)',
            }}
          />
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={t('max.close')}
            scaleTo={0.92}
            onPress={onClose}
            hitSlop={8}
            style={{
              position: 'absolute',
              zIndex: 3,
              top: 16,
              right: 16,
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: 'rgba(10,8,16,.45)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="close" size={19} color="#ffffff" />
          </PressScale>
        </>
      )}

      <HeroArt from={from === 'looks' ? 'ask' : from} safe={safe} />

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 14,
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 9,
        }}
      >
        <Text style={{ ...leading(display(32, 700, -0.03, MAX_FONT), 32), color: MAX_CREAM }}>
          SpendMate
        </Text>
        <View
          style={{
            height: 24,
            paddingHorizontal: 9,
            borderRadius: 8,
            backgroundColor: MAX_CREAM,
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(13, 800, 0.12), color: MAX_INK }}>MAX</Text>
        </View>
      </View>
    </View>
  );
}
