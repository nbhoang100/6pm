import { describe, expect, it } from '@jest/globals';

import { designBottom, sheetBottomOffset, tabBarTopOffset } from './design-insets';

describe('designBottom', () => {
  it("keeps the design's offsets on the design iPhone", () => {
    expect(designBottom(30, 34, false)).toBe(30);
    expect(designBottom(26, 34, false)).toBe(26);
  });

  it('shifts by the difference in safe area on another iPhone', () => {
    expect(designBottom(30, 21, false)).toBe(17);
  });

  it("keeps a gap above Android's three-button bar", () => {
    expect(designBottom(30, 48, true)).toBe(64);
    expect(designBottom(26, 48, true)).toBe(64);
  });

  it('keeps a gap above a thin gesture strip', () => {
    // Shifted alone would be 8 and 12: inside the 16 dp strip.
    expect(designBottom(26, 16, true)).toBe(26);
    expect(designBottom(30, 16, true)).toBe(26);
  });

  it('never goes below the screen where Android reports no inset', () => {
    expect(designBottom(26, 0, true)).toBe(10);
    expect(designBottom(8, 0, true)).toBe(10);
  });

  it('leaves an offset that is already clear of the bar', () => {
    expect(designBottom(124, 24, true)).toBe(114);
  });
});

describe('tabBarTopOffset', () => {
  it('sits 26 pt of stand-off plus 64 pt of bar above the bottom edge on the design iPhone', () => {
    expect(tabBarTopOffset(34, false)).toBe(90);
  });

  it('shifts with the safe area on another iPhone', () => {
    expect(tabBarTopOffset(21, false)).toBe(77);
  });

  it("stays clear of Android's three-button bar", () => {
    expect(tabBarTopOffset(48, true)).toBe(128);
  });
});

describe('sheetBottomOffset', () => {
  it('clears the tab bar band with breathing room on the design iPhone', () => {
    expect(sheetBottomOffset(34, false)).toBe(106);
  });

  it("stays clear of Android's three-button bar", () => {
    expect(sheetBottomOffset(48, true)).toBe(144);
  });

  it('never goes below the screen where Android reports no inset', () => {
    expect(sheetBottomOffset(0, true)).toBe(90);
  });
});
