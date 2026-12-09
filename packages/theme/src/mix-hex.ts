/** Mix two RGB hex colours without the legacy look engine. */
export function mixHex(a: string, b: string, t: number): string {
  const parse = (value: string): number[] => {
    let hex = value.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (!/^[0-9a-f]{6}$/i.test(hex)) {
      throw new Error(`Invalid hex colour: ${value}`);
    }
    return [0, 2, 4].map((i) =>
      parseInt(hex.slice(i, i + 2), 16),
    );
  };

  const from = parse(a);
  const to = parse(b);
  const weight = Math.max(0, Math.min(1, t));

  return '#' + from.map((value, i) =>
    Math.round(value + (to[i]! - value) * weight)
      .toString(16)
      .padStart(2, '0'),
  ).join('');
}
