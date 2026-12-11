import { describe, expect, it } from '@jest/globals';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import {
  diaryDayLabel,
  diarySourceLabel,
  diarySpendNote,
  diarySpendTitle,
  filterDiarySpends,
  foldDiarySearch,
  groupDiarySpends,
} from './diary-v2-model';

const category: CategoryRow = {
  id: 'food',
  name: 'Ăn uống',
  icon: 'restaurant',
  hue: 45,
  countsDaily: true,
  sort: 0,
  archivedAt: null,
};

const spend = (patch: Partial<SpendRow>): SpendRow => ({
  id: 's1',
  day: '2026-12-10',
  at: '2026-12-10T15:30:00.000Z',
  amount: 112000,
  categoryId: 'food',
  merchant: 'Ăn uống',
  note: 'Trà sữa',
  source: 'manual',
  status: 'kept',
  previousStatus: null,
  wallet: null,
  forWork: false,
  detail: null,
  foreignAmount: null,
  direction: 'out',
  createdAt: '2026-12-10T15:30:00.000Z',
  updatedAt: '2026-12-10T15:30:00.000Z',
  ...patch,
});

describe('diary v2 model', () => {
  it('folds Vietnamese accents and đ for search', () => {
    expect(foldDiarySearch('  Đổ xăng ĂN UỐNG ')).toBe('do xang an uong');
  });

  it('keeps only kept expenses and searches name, note and category without accents', () => {
    const rows = [
      spend({ id: 'kept' }),
      spend({ id: 'pending', status: 'pending' }),
      spend({ id: 'caught', status: 'caught' }),
      spend({ id: 'income', direction: 'in', note: 'Tiền vào' }),
      spend({ id: 'other', note: 'Cà phê', merchant: 'Quán quen' }),
    ];
    const categories = new Map([[category.id, category]]);
    const photos = new Map<string, readonly string[]>();

    expect(
      filterDiarySpends({
        spends: rows,
        categories,
        photosBySpend: photos,
        filter: 'chi',
        query: 'tra sua',
      }).map((row) => row.id),
    ).toEqual(['kept']);
    expect(
      filterDiarySpends({
        spends: rows,
        categories,
        photosBySpend: photos,
        filter: 'chi',
        query: 'an uong',
      }).map((row) => row.id),
    ).toEqual(['other', 'kept']);
    expect(
      filterDiarySpends({
        spends: rows,
        categories,
        photosBySpend: photos,
        filter: 'chi',
        query: 'quan quen',
      }).map((row) => row.id),
    ).toEqual(['other']);
  });

  it('photo filter uses every attached photo, not only the legacy photo field', () => {
    const rows = [spend({ id: 'a' }), spend({ id: 'b', note: 'Cơm trưa' })];
    const result = filterDiarySpends({
      spends: rows,
      categories: new Map([[category.id, category]]),
      photosBySpend: new Map([['b', ['photo-b.jpg']]]),
      filter: 'photo',
      query: '',
    });
    expect(result.map((row) => row.id)).toEqual(['b']);
  });

  it('groups newest day first and totals each visible day', () => {
    const groups = groupDiarySpends([
      spend({ id: 'old', day: '2026-12-09', amount: 99000 }),
      spend({ id: 'new-b', at: '2026-12-10T19:05:00.000Z', amount: 567000 }),
      spend({ id: 'new-a', amount: 112000 }),
    ]);
    expect(groups.map((group) => [group.day, group.total])).toEqual([
      ['2026-12-10', 679000],
      ['2026-12-09', 99000],
    ]);
  });

  it('uses the person note as title for item 1 rows and keeps a distinct detail note', () => {
    expect(diarySpendTitle(spend({}), category)).toBe('Trà sữa');
    expect(diarySpendNote(spend({ memo: 'Đi cùng bạn' }), category)).toBe('Đi cùng bạn');
    expect(diarySpendTitle(spend({ merchant: 'Circle K', note: 'Nước suối' }), category)).toBe(
      'Circle K',
    );
    expect(diarySpendNote(spend({ merchant: 'Circle K', note: 'Nước suối' }), category)).toBe(
      'Nước suối',
    );
  });

  it('labels source and day like the sketch', () => {
    expect(diarySourceLabel(spend({}))).toBe('Tự nhập');
    expect(diarySourceLabel(spend({ source: 'qr' }))).toBe('Quét QR');
    expect(diaryDayLabel('2026-12-10')).toBe('Thứ Năm, 10/12/2026');
  });

  it('labels source and day in the interface language', () => {
    expect(diarySourceLabel(spend({}), 'en')).toBe('Entered by hand');
    expect(diarySourceLabel(spend({ source: 'qr' }), 'en')).toBe('QR scan');
    expect(diarySourceLabel(spend({ source: 'email' }), 'en')).toBe('Email');
    expect(diarySourceLabel(spend({ source: 'applePay' }), 'en')).toBe('Apple Pay');
    // The test VM's ICU writes the English date day-first; iOS writes it month-first
    // ("Thursday, 12/10/2026") — both are the same Intl weekday date in the language.
    expect(diaryDayLabel('2026-12-10', 'en')).toBe('Thursday, 10/12/2026');
  });

  it('keeps the person’s words and translates a bare category title', () => {
    expect(diarySpendTitle(spend({}), category, 'en')).toBe('Trà sữa');
    expect(diarySpendTitle(spend({ note: null, merchant: '' }), category, 'en')).toBe(
      'Food & drink',
    );
    expect(diarySpendTitle(spend({ note: null, merchant: '' }), category)).toBe('Ăn uống');
  });
});
