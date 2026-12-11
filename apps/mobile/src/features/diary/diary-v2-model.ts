import type { CategoryRow, SpendRow } from '@6pm/domain';
import { t, type Language } from '@6pm/i18n';

import { displayCategoryName, isKeptExpense } from '../today/home-v2-model';
import { dayLabel } from '../../i18n/month-labels';

export type DiaryV2Filter = 'chi' | 'photo';

export interface DiaryPhotoSelection {
  readonly spend: SpendRow;
  readonly name: string;
}

export interface DiaryV2Day {
  readonly day: string;
  readonly total: number;
  readonly spends: readonly SpendRow[];
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Vietnamese search folding: case and accents (including đ) do not matter. */
export function foldDiarySearch(value: string): string {
  return value
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function diarySpendTitle(
  spend: SpendRow,
  category: CategoryRow | undefined,
  language: Language = 'vi',
): string {
  const note = spend.note?.trim();
  const merchant = spend.merchant.trim();
  // Item 1 saves the category as merchant and the person's words as note; older
  // captured rows carry the shop in merchant. Prefer the person's words when
  // merchant is only the category label, otherwise keep the real merchant.
  if (
    note &&
    (!merchant || foldDiarySearch(merchant) === foldDiarySearch(displayCategoryName(category)))
  ) {
    return note;
  }
  return merchant || note || displayCategoryName(category, language);
}

export function diarySpendNote(spend: SpendRow, category: CategoryRow | undefined): string | null {
  const title = diarySpendTitle(spend, category);
  const candidates = [spend.note, spend.memo, spend.detail];
  for (const candidate of candidates) {
    const value = candidate?.trim();
    if (value && value !== title) return value;
  }
  return null;
}

/** Where a spend came from, in the interface language. */
export function diarySourceLabel(spend: SpendRow, language: Language = 'vi'): string {
  switch (spend.source) {
    case 'manual':
    case 'cash':
      return t(language, 'v2.diary.source.manual');
    case 'voice':
      return t(language, 'v2.diary.source.voice');
    case 'qr':
      return t(language, 'v2.diary.source.qr');
    case 'shared':
      return t(language, 'v2.diary.source.shared');
    case 'email':
      return t(language, 'v2.diary.source.email');
    case 'applePay':
      return t(language, 'v2.diary.source.applePay');
    case 'alert':
      return t(language, 'v2.diary.source.alert');
    case 'import':
      return t(language, 'v2.diary.source.import');
  }
}

export function diaryTimeText(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "Thứ Sáu, 11/12/2026" in the interface language, for day group titles. */
export function diaryDayLabel(day: string, language: Language = 'vi'): string {
  const date = new Date(`${day}T12:00:00`);
  if (Number.isNaN(date.getTime())) return day;
  return dayLabel(date, language);
}

export function diaryMoneyText(amount: number): string {
  return `${Math.abs(Math.round(amount)).toLocaleString('vi-VN')}đ`;
}

export function filterDiarySpends({
  spends,
  categories,
  photosBySpend,
  filter,
  query,
}: {
  readonly spends: readonly SpendRow[];
  readonly categories: ReadonlyMap<string, CategoryRow>;
  readonly photosBySpend: ReadonlyMap<string, readonly string[]>;
  readonly filter: DiaryV2Filter;
  readonly query: string;
}): SpendRow[] {
  const foldedQuery = foldDiarySearch(query);
  return spends
    .filter(isKeptExpense)
    .filter((spend) => filter === 'chi' || (photosBySpend.get(spend.id)?.length ?? 0) > 0)
    .filter((spend) => {
      if (!foldedQuery) return true;
      const category = categories.get(spend.categoryId);
      const haystack = foldDiarySearch(
        [
          diarySpendTitle(spend, category),
          spend.merchant,
          spend.note,
          spend.memo,
          spend.detail,
          displayCategoryName(category),
          category?.name,
        ]
          .filter(Boolean)
          .join(' '),
      );
      return haystack.includes(foldedQuery);
    })
    .sort(
      (a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at) || b.id.localeCompare(a.id),
    );
}

export function groupDiarySpends(spends: readonly SpendRow[]): DiaryV2Day[] {
  const groups = new Map<string, SpendRow[]>();
  for (const spend of spends) {
    const group = groups.get(spend.day);
    if (group) group.push(spend);
    else groups.set(spend.day, [spend]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, daySpends]) => ({
      day,
      spends: daySpends,
      total: daySpends.reduce((sum, spend) => sum + Math.abs(spend.amount), 0),
    }));
}
