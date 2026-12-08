import { describe, expect, test } from '@jest/globals';

import { reminderPermissionOf } from './reminder-permission';

describe('iOS notification permission', () => {
  test.each([2, 3, 4])('accepts iOS status %i', (status) => {
    expect(reminderPermissionOf({
      granted: false,
      canAskAgain: false,
      ios: { status },
    })).toBe('granted');
  });

  test('not determined can request permission', () => {
    expect(reminderPermissionOf({
      granted: false,
      canAskAgain: true,
      ios: { status: 0 },
    })).toBe('ask');
  });

  test('denied requires system settings', () => {
    expect(reminderPermissionOf({
      granted: false,
      canAskAgain: false,
      ios: { status: 1 },
    })).toBe('denied');
  });

  test('standard granted permission is preserved', () => {
    expect(reminderPermissionOf({
      granted: true,
      canAskAgain: false,
    })).toBe('granted');
  });
});
