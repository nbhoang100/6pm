import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { encodeQR } from '@6pm/domain';
import { owedInk } from '@6pm/theme';

/**
 * A payment code drawn module by module, crisp at any size, with no quiet zone of its own (the
 * paper around it is the margin a reader needs).
 */
export function QrCode({
  payload,
  size,
  color = owedInk.qrInk,
}: {
  readonly payload: string;
  readonly size: number;
  readonly color?: string;
}) {
  const path = useMemo(() => {
    const qr = encodeQR(payload);
    const cell = size / qr.size;
    const p = Skia.Path.Make();
    qr.rows.forEach((row, y) =>
      row.forEach((on, x) => {
        if (on) p.addRect(Skia.XYWHRect(x * cell, y * cell, cell + 0.02, cell + 0.02));
      }),
    );
    return p;
  }, [payload, size]);
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Path path={path} color={color} antiAlias={false} />
    </Canvas>
  );
}
