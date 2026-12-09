import { describe, expect, it } from 'vitest';

import { printedUtcOffset, readReceiptTime, withFullYears } from './receipt-time';

describe('withFullYears', () => {
  it('fills in a two-digit year after a named month, before a clock', () => {
    expect(withFullYears('14 Sep 26 08:21 +0700')).toBe('14 Sep 2026 08:21 +0700');
    expect(withFullYears('2 September 26, 18:05')).toBe('2 September 2026, 18:05');
    expect(readReceiptTime(withFullYears('14 Sep 26 08:21 +0700'))).toBe(
      new Date(2026, 8, 14, 8, 21).toISOString(),
    );
  });

  it('leaves a full year, a day with no clock and other words alone', () => {
    expect(withFullYears('14 Sep 2026 08:21')).toBe('14 Sep 2026 08:21');
    expect(withFullYears('14 Sep 26')).toBe('14 Sep 26');
    expect(withFullYears('2 thg 11 10:30')).toBe('2 thg 11 10:30');
    expect(withFullYears('27/10/26 12:30')).toBe('27/10/2026 12:30');
  });
});

describe('printedUtcOffset', () => {
  it('reads a zone named or numbered after the clock', () => {
    expect(printedUtcOffset('October 18, 2026 at 6:10:20 AM PDT')).toBe(-420);
    expect(printedUtcOffset('Jan 5, 2026 9:15 PM EST')).toBe(-300);
    expect(printedUtcOffset('14 Sep 2026 08:21 +0700')).toBe(420);
    expect(printedUtcOffset('2026-10-18 13:10:20 UTC')).toBe(0);
    expect(printedUtcOffset('21/10/2026 16:40 (GMT+7)')).toBe(420);
    expect(printedUtcOffset('21/10/2026 16:40 -03:30')).toBe(-210);
  });

  it('says nothing when no zone follows the clock', () => {
    expect(printedUtcOffset('16:40 Thứ Sáu 09/10/2026')).toBeNull();
    expect(printedUtcOffset('09/10/2026 16:40:12')).toBeNull();
    expect(printedUtcOffset('9 Oct 2026, 4:40 PM')).toBeNull();
    expect(printedUtcOffset('10/10/2026 12:30 -45,000VND')).toBeNull();
    expect(printedUtcOffset('10/10/2026 12:30 -5,000 VND')).toBeNull();
    expect(printedUtcOffset('10/10/2026 12:30 -1200 VND')).toBeNull();
    expect(printedUtcOffset('Picked up 12:30 the same day')).toBeNull();
    expect(printedUtcOffset('Delivered 12:30 Estimated 12:45')).toBeNull();
  });
});
