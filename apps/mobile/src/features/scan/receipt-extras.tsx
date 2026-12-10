import { Text } from 'react-native';

import { CategoryTile } from '../../ui/category-tile';
import { haptics } from '../../ui/haptics';
import { isSymbolName } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { scanColours as c } from './scan-colours';

/**
 * A paper bill's chip: "Pays your Power & water" for a plan bill it matched, or "Add Power & water
 * to bills" for the kind of bill it reads as. Outlined in ink while on, as a picked category is.
 */
export function BillChip({
  label,
  icon,
  hue,
  on,
  onPress,
}: {
  readonly label: string;
  readonly icon: string;
  readonly hue: number;
  readonly on: boolean;
  readonly onPress: () => void;
}) {
  return (
    <PressScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={() => {
        haptics.tick();
        onPress();
      }}
      style={{
        alignSelf: 'flex-start',
        maxWidth: '100%',
        height: 44,
        paddingLeft: 6,
        paddingRight: 14,
        borderRadius: 99,
        borderWidth: 1.5,
        borderColor: on ? c.cardInk : c.walletBorder,
        backgroundColor: on ? c.walletPicked : 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <CategoryTile
        icon={isSymbolName(icon) ? icon : 'receipt_long'}
        hue={hue}
        size={30}
        radius={99}
        glyph={17}
      />
      <Text numberOfLines={1} style={{ ...body(14, 600), color: c.cardInk, flexShrink: 1 }}>
        {label}
      </Text>
    </PressScale>
  );
}
