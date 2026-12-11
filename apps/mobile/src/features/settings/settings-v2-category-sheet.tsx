import { useEffect, useRef, useState } from 'react';

import { useI18n } from '../../i18n/i18n';
import { ScrollView, Text, TextInput, View, useWindowDimensions, type TextInputInstance } from 'react-native';

import type { CategoryInput } from '../../data/category-actions';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useToast } from '../../ui/toast/toast-host';
import { CancelSaveRow, type V2Pal } from '../today/spendmate-v2-ui';
import {
  V2_CATEGORY_ICONS,
  iconOptionById,
  iconOptionBySymbol,
  normalizeCategoryName,
  pastelForIcon,
  validateCategoryName,
  type SettingsCategoryCell,
  type V2CategoryIconOption,
} from './settings-v2-model';
import { SheetHead, SheetHint, SheetShell } from './settings-v2-sheets';

export type CategorySheetMode =
  { readonly kind: 'add' } | { readonly kind: 'edit'; readonly cell: SettingsCategoryCell };

/**
 * Add / edit a category: a live preview (icon + the name as typed), a 24-icon picker
 * in six columns, Hủy / Lưu, and "Xóa danh mục" while editing (never for "Khác").
 * As the sketch draws it, only the icon grid scrolls: the name row and Hủy / Lưu stay
 * fixed at the foot, so the buttons are always in reach — even with the keyboard up —
 * and the label row can never slide over the name field while scrolling.
 */
export function CategorySheet({
  pal,
  dark,
  bottomPadding,
  mode,
  liveCategories,
  onClose,
  onSave,
  onDelete,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly mode: CategorySheetMode;
  readonly liveCategories: readonly { readonly id: string; readonly name: string }[];
  readonly onClose: () => void;
  readonly onSave: (input: CategoryInput, id?: string) => Promise<boolean>;
  readonly onDelete: () => Promise<boolean>;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const { width: windowWidth } = useWindowDimensions();
  const isNew = mode.kind === 'add';
  // The grid is four rows of six: a definite height, so it draws instead of collapsing
  // to zero (a flex:1 ScrollView inside a card of indefinite height has no space to
  // take). It scrolls inside itself when the screen is short, keeping Hủy / Lưu visible.
  const gridCell = (windowWidth - 40 - 4 - 5 * 7) / 6;
  const gridHeight = Math.ceil(4 * gridCell + 3 * 7 + 4);
  const editing = isNew ? null : mode.cell;
  const initialOption: V2CategoryIconOption = editing
    ? (iconOptionBySymbol(editing.row.icon) ?? iconOptionById('tag'))
    : iconOptionById('tag');
  const [name, setName] = useState(editing ? editing.row.name : '');
  const [picked, setPicked] = useState<V2CategoryIconOption>(initialOption);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || deleting;
  // New categories focus the name field only after the sheet has slid in (460ms):
  // focusing at mount opens the keyboard mid-slide and the KeyboardAvoidingView
  // fights the moving card.
  const inputRef = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (!isNew) return;
    const id = setTimeout(() => inputRef.current?.focus(), 500);
    return () => clearTimeout(id);
  }, [isNew]);

  const previewPair = pastelForIcon(picked.symbol, dark);
  const previewName = normalizeCategoryName(name) || t('v2.settings.categoryNamePlaceholder');
  const deletable = !isNew && editing !== null && editing.row.id !== 'other' && editing.exists;

  const save = async () => {
    if (busy) return;
    const value = normalizeCategoryName(name);
    const error = validateCategoryName(value, liveCategories, editing ? editing.row.id : undefined);
    if (error === 'empty') {
      toast(t('v2.settings.categoryNameEmpty'));
      return;
    }
    if (error === 'duplicate') {
      toast(t('v2.settings.categoryDuplicate', { name: value }));
      return;
    }
    setSaving(true);
    try {
      const ok = await onSave(
        {
          name: value,
          icon: picked.symbol,
          hue: picked.hue,
          countsDaily: editing ? editing.row.countsDaily : true,
        },
        editing ? editing.row.id : undefined,
      );
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (busy || !deletable) return;
    haptics.tap();
    setDeleting(true);
    try {
      const ok = await onDelete();
      if (ok) onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SheetShell
      pal={pal}
      dark={dark}
      bottomPadding={bottomPadding}
      onClose={onClose}
      scrollable={false}
    >
      <SheetHead
        pal={pal}
        title={isNew ? t('v2.settings.addCategory') : t('v2.settings.editCategory')}
        onClose={onClose}
      />
      <SheetHint
        pal={pal}
        text={
          isNew
            ? t('v2.settings.addCategoryHint')
            : t('v2.settings.editCategoryHint', { name: editing?.row.name ?? '' })
        }
      />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <View
          style={{
            width: 58,
            borderWidth: 1.5,
            borderColor: pal.amber,
            backgroundColor: pal.amberSoft,
            borderRadius: 14,
            paddingHorizontal: 3,
            paddingVertical: 6,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 10,
              backgroundColor: previewPair.bg,
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 0 1.5px ${pal.amber2}`,
            }}
          >
            <Symbol name={picked.symbol} size={16} color={previewPair.fg} />
          </View>
          <Text
            numberOfLines={2}
            style={{ ...body(9, 700), color: pal.amberDeep, textAlign: 'center' }}
          >
            {previewName}
          </Text>
        </View>
        <TextInput
          ref={inputRef}
          value={name}
          onChangeText={setName}
          onSubmitEditing={() => void save()}
          returnKeyType="done"
          maxLength={30}
          placeholder={t('v2.settings.categoryNamePlaceholder')}
          placeholderTextColor={pal.ink3}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 58,
            borderWidth: 1.5,
            borderColor: pal.line,
            borderRadius: 14,
            backgroundColor: pal.surface3,
            paddingHorizontal: 14,
            fontSize: 15.5,
            fontWeight: '700',
            color: pal.ink,
          }}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginTop: 16,
          marginBottom: 8,
        }}
      >
        <Text style={{ ...body(13.5, 800), color: pal.ink }}>{t('v2.settings.pickIcon')}</Text>
        <Text style={{ ...body(12, 700), color: pal.ink2 }}>{t(picked.labelKey)}</Text>
      </View>
      <ScrollView
        style={{ height: gridHeight }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 7, padding: 2 }}>
          {[0, 1, 2, 3].map((rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: 'row', gap: 7 }}>
              {V2_CATEGORY_ICONS.slice(rowIndex * 6, rowIndex * 6 + 6).map((option) => {
                const on = option.id === picked.id;
                const pair = pastelForIcon(option.symbol, dark);
                return (
                  <PressScale
                    key={option.id}
                    scaleTo={0.92}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={t('v2.settings.iconLabel', { label: t(option.labelKey) })}
                    onPress={() => {
                      haptics.tick();
                      setPicked(option);
                    }}
                    style={{
                      flex: 1,
                      aspectRatio: 1,
                      borderWidth: 1.5,
                      borderColor: on ? pal.amber : pal.line,
                      backgroundColor: on ? pal.amberSoft : pal.surface3,
                      borderRadius: 15,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 12,
                        backgroundColor: pair.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: on ? `0 0 0 1.5px ${pal.amber2}` : 'none',
                      }}
                    >
                      <Symbol name={option.symbol} size={20} color={pair.fg} />
                    </View>
                  </PressScale>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ marginTop: 16 }}>
        <CancelSaveRow
          pal={pal}
          saveLabel={saving ? t('v2.settings.savingCategory') : t('settings.page.save')}
          saveDisabled={busy}
          onCancel={onClose}
          onSave={() => void save()}
        />
      </View>
      {deletable ? (
        <PressScale
          scaleTo={0.97}
          disabled={busy}
          accessibilityRole="button"
          onPress={() => void remove()}
          style={{
            marginTop: 10,
            height: 50,
            borderRadius: 16,
            backgroundColor: dark ? '#3A1C1C' : '#FDE8E8',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: busy ? 0.5 : 1,
          }}
        >
          <Text style={{ ...body(15, 800), color: pal.red }}>
            {deleting ? t('v2.settings.deletingCategory') : t('v2.settings.deleteCategory')}
          </Text>
        </PressScale>
      ) : null}
    </SheetShell>
  );
}
