import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { normalizeProfileName } from '../../data/profile-name';
import { useI18n } from '../../i18n/i18n';
import { riseEntering } from '../onboarding/onboarding-motion';
import { body, mono } from '../../ui/type/fonts';

/**
 * The name form shared by the onboarding name step and the one-time name prompt:
 * a waving hand, the "Bạn tên gì?" question, the name input and a live preview of
 * the home title. Light animations only (transform + opacity): the hand waves twice
 * and then rests, the rows rise in with a 120ms stagger, the preview line bumps when
 * the name changes. Reduce Motion disables them all.
 */
export function NameForm({
  name,
  onName,
}: {
  readonly name: string;
  readonly onName: (value: string) => void;
}) {
  const { language } = useI18n();
  const vi = language === 'vi';
  const reduceMotion = useReducedMotion();

  const [focused, setFocused] = useState(false);

  // The hand waves twice, then rests.
  const wave = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    wave.value = withRepeat(
      withSequence(
        withTiming(20, { duration: 350 }),
        withTiming(-10, { duration: 350 }),
        withTiming(20, { duration: 350 }),
        withTiming(0, { duration: 350 }),
      ),
      2,
    );
  }, [wave, reduceMotion]);
  const handStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wave.value}deg` }],
  }));

  const trimmed = normalizeProfileName(name);
  const month = new Date().getMonth() + 1;
  const monthName = new Date().toLocaleDateString('en', { month: 'long' });
  const preview = trimmed
    ? vi
      ? `Tiêu đề trang chính sẽ là: "Chi tiêu của ${trimmed} ✍️"`
      : `The home title will be: "${trimmed}'s spending ✍️"`
    : vi
      ? `Chưa nhập tên — tiêu đề giữ nguyên: "Sổ của tháng ${month} ✍️"`
      : `No name yet — the title stays: "${monthName}'s book ✍️"`;

  // The preview line bumps when the name changes.
  const bump = useSharedValue(1);
  const prevPreview = useRef(preview);
  useEffect(() => {
    if (prevPreview.current === preview) return;
    prevPreview.current = preview;
    if (reduceMotion) return;
    bump.value = withSequence(
      withTiming(1.045, { duration: 125 }),
      withTiming(1, { duration: 125 }),
    );
  }, [preview, bump, reduceMotion]);
  const previewStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bump.value }],
  }));

  // The input's font, picked key by key (see the TextInput style below):
  // spreading body() wholesale widens the style literal with web CSS props
  // (backdropFilter, animationDelay, …) that TextInput's style prop
  // (___TextStyleProp_Internal) does not accept. body() can only set these
  // six keys (see ui/type/fonts), so picking them keeps the exact same look.
  // Conditional spreads: body() omits fontFamily / fontVariationSettings on
  // the iOS system face, and exactOptionalPropertyTypes forbids passing
  // explicit undefined.
  const inputFont = body(18, 600);

  return (
    <View style={{ gap: 12 }}>
      <Animated.View
        entering={riseEntering(450, 0, reduceMotion, 10)}
        style={{ alignItems: 'flex-start' }}
      >
        <Animated.Text style={[{ fontSize: 40 }, handStyle]}>👋</Animated.Text>
      </Animated.View>

      <Animated.View entering={riseEntering(450, 120, reduceMotion, 10)}>
        <Text style={{ ...body(24, 800), color: '#171717' }}>
          {vi ? 'Bạn tên gì?' : "What's your name?"}
        </Text>
      </Animated.View>

      <Animated.View entering={riseEntering(450, 240, reduceMotion, 10)}>
        <Text style={{ ...body(13.5, 400), lineHeight: 19, color: '#7A756A' }}>
          {vi
            ? 'Cho SpendMate biết tên để gọi bạn cho thân — tên này sẽ hiện ngay trên trang chính.'
            : 'Tell SpendMate your name so it can greet you — it will show right on the home screen.'}
        </Text>
      </Animated.View>

      <Animated.View
        entering={riseEntering(450, 360, reduceMotion, 10)}
        style={{ gap: 6 }}
      >
        <Text
          style={{
            ...body(12.5, 700),
            letterSpacing: 0.4,
            color: '#171717',
          }}
        >
          {vi ? 'TÊN CỦA BẠN' : 'YOUR NAME'}
        </Text>
        <TextInput
          value={name}
          onChangeText={onName}
          placeholder={vi ? 'Ví dụ: Hoàng' : 'For example: Hoàng'}
          placeholderTextColor="#A8A29A"
          maxLength={24}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            ...(inputFont.fontFamily !== undefined
              ? { fontFamily: inputFont.fontFamily }
              : {}),
            ...(inputFont.fontSize !== undefined
              ? { fontSize: inputFont.fontSize }
              : {}),
            ...(inputFont.fontWeight !== undefined
              ? { fontWeight: inputFont.fontWeight }
              : {}),
            ...(inputFont.fontVariationSettings !== undefined
              ? { fontVariationSettings: inputFont.fontVariationSettings }
              : {}),
            ...(inputFont.includeFontPadding !== undefined
              ? { includeFontPadding: inputFont.includeFontPadding }
              : {}),
            ...(inputFont.letterSpacing !== undefined
              ? { letterSpacing: inputFont.letterSpacing }
              : {}),
            color: '#171717',
            backgroundColor: '#FFFFFF',
            borderWidth: 1.5,
            borderColor: focused ? '#1E7A46' : '#D8CFBA',
            borderRadius: 10,
            paddingVertical: 13,
            paddingHorizontal: 14,
          }}
        />
        <Text style={{ ...body(12.5, 400), lineHeight: 17, color: '#8A8172' }}>
          {vi
            ? `Để trống cũng được — khi đó trang chính giữ tiêu đề cũ "Sổ của tháng ${month}".`
            : `You can leave it blank — the home screen then keeps its old title "${monthName}'s book".`}
        </Text>
      </Animated.View>

      <Animated.View entering={riseEntering(450, 480, reduceMotion, 10)}>
        <Animated.View
          style={[
            {
              borderTopWidth: 1.5,
              borderTopColor: '#DDD2BA',
              borderStyle: 'dashed',
              paddingTop: 10,
            },
            previewStyle,
          ]}
        >
          <Text style={{ ...mono(12, 500), color: '#8A8172' }}>{preview}</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
