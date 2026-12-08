import { type Ref, useState } from 'react';
import { TextInput, type TextInputInstance, View } from 'react-native';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { useTheme } from '../../ui/theme/theme';

const MAX_QUESTION = 300;

export function AskInput({
  onSend,
  disabled,
  inputRef,
}: {
  readonly onSend: (question: string) => void;
  readonly disabled: boolean;
  readonly inputRef: Ref<TextInputInstance>;
}) {
  const { palette } = useTheme();
  const { t, language } = useI18n();
  const [text, setText] = useState('');
  const canSend = text.trim() !== '' && !disabled;

  const submit = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 6,
        paddingLeft: 18,
        paddingRight: 6,
        borderRadius: 30,
        backgroundColor: palette.cell,
      }}
    >
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder={t('ask.placeholder')}
        placeholderTextColor={palette.inkSoft}
        returnKeyType="send"
        submitBehavior="submit"
        maxLength={MAX_QUESTION}
        autoCorrect={false}
        selectionColor={palette.accent}
        style={{
          flex: 1,
          minWidth: 0,
          height: 40,
          padding: 0,
          fontSize: 16,
          color: palette.ink,
        }}
      />
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={language === 'vi' ? 'Gửi câu hỏi' : 'Send question'}
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPress={submit}
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          backgroundColor: palette.btnBg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canSend ? 1 : 0.4,
        }}
      >
        <Symbol name="arrow_upward" size={22} color={palette.btnFg} />
      </PressScale>
    </View>
  );
}
