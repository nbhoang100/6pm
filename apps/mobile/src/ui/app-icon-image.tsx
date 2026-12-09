import { Image } from 'react-native';

import ICON from '../../assets/icon/icon-in-app.png';

export function AppIconImage({
  size,
  radius,
}: {
  readonly size: number;
  readonly radius: number;
}) {
  return (
    <Image
      source={ICON}
      accessibilityIgnoresInvertColors
      style={{
        width: size,
        height: size,
        borderRadius: radius,
      }}
    />
  );
}
