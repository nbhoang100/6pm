import { Text, View } from 'react-native';

import type { KeypadKey } from '@6pm/domain';
import type { CalculatorKey } from './calculator';
import { useI18n } from '../../i18n/i18n';
import { haptics } from '../../ui/haptics';
import { KeypadKeyCell, type KeypadCurrencyKey } from '../../ui/keypad';
import { PressScale } from '../../ui/primitives/press-scale';
import { useTheme } from '../../ui/theme/theme';
import { body } from '../../ui/type/fonts';

const GAP = 6;
const cell = { flexGrow: 1, flexBasis: 0 } as const;
const twoCells = { flexGrow: 2, flexBasis: GAP } as const;

/** Manual calculator and transaction keypad. */
export function QuickKeypad({
  onKey,
  currency,
  decimal,
  canKeep,
  onKeep,
  pending = false,
  expression = '',
}: {
  readonly onKey: (key: CalculatorKey) => void;
  readonly pending?: boolean;
  readonly expression?: string;
  readonly currency?: KeypadCurrencyKey | undefined;
  readonly decimal?: string | undefined;
  readonly canKeep: boolean;
  readonly onKeep: () => void;
}) {
  const { palette } = useTheme();
  const key = (name: KeypadKey) => (
    <KeypadKeyCell
      key={name}
      keyName={name}
      onPress={onKey}
      {...(currency ? { currency } : {})}
      decimal={decimal}
      style={cell}
    />
  );

  const { t, language } = useI18n();

  const operation = (name: CalculatorKey, label: string) => (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.tick();
        onKey(name);
      }}
      style={{
        ...cell,
        height: 48,
        borderRadius: 15,
        backgroundColor: palette.chipBg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ ...body(23, 600), color: palette.accent }}>
        {label}
      </Text>
    </PressScale>
  );

  return (
    <View style={{ gap: GAP }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 24,
      }}>
        <Text style={{ color: palette.inkSoft, fontSize: 13 }}>
          {expression}
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {currency ? (
            <PressScale onPress={() => onKey('currency')}>
              <Text style={{ color: palette.accent }}>
                {currency.label}
              </Text>
            </PressScale>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: GAP }}>
        {operation('clear', 'C')}
        {operation('/', '÷')}
        {operation('*', '×')}
        {key('back')}
      </View>
      <View style={{ flexDirection: 'row', gap: GAP }}>
        {key('7')}{key('8')}{key('9')}
        {operation('-', '−')}
      </View>
      <View style={{ flexDirection: 'row', gap: GAP }}>
        {key('4')}{key('5')}{key('6')}
        {operation('+', '+')}
      </View>

      <View style={{ flexDirection: 'row', gap: GAP }}>
        <View style={{ flex: 3, gap: GAP }}>
          <View style={{ flexDirection: 'row', gap: GAP }}>
            {key('1')}{key('2')}{key('3')}
          </View>
          <View style={{ flexDirection: 'row', gap: GAP }}>
            <KeypadKeyCell
              keyName="0"
              onPress={onKey}
              style={twoCells}
            />
            {key(decimal !== undefined || currency?.decimal ? '.' : '000')}
          </View>
        </View>
        <PressScale
          accessibilityRole="button"
          disabled={!canKeep && !pending}
          onPress={onKeep}
          style={{
            flex: 1,
            backgroundColor: palette.btnBg,
            borderRadius: 15,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: canKeep || pending ? 1 : 0.35,
          }}
        >
          <Text style={{ ...body(17, 650), color: palette.btnFg }}>
            {pending ? '=' : language === 'vi' ? 'Xong' : t('quick.keep')}
          </Text>
        </PressScale>
      </View>
    </View>
  );
}
