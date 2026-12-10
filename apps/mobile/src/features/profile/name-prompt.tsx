import { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';

import {
  markProfileNamePrompted,
  normalizeProfileName,
  readProfileNamePrompted,
  saveProfileName,
} from '../../data/profile-name';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { haptics } from '../../ui/haptics';
import { PaperEdge } from '../../ui/paper-edge';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { NameForm } from './name-form';

/**
 * The name prompt: a small receipt card asking "Bạn tên gì?", used for the one-time
 * prompt after the 5.0.5 update (Save / Skip) and for changing the name from Settings
 * (Save / Cancel). Saving writes the name on the plan; skipping leaves the old home
 * title and never asks again. In Settings an empty save clears the name.
 */
export function NamePrompt({
  visible,
  initialName,
  allowSkip,
  onClose,
}: {
  readonly visible: boolean;
  readonly initialName: string;
  readonly allowSkip: boolean;
  readonly onClose: () => void;
}) {
  const { language } = useI18n();
  const vi = language === 'vi';
  const store = useMoneyStore();
  const snap = useMoney();

  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (visible) setName(initialName);
  }, [visible, initialName]);

  const trimmed = normalizeProfileName(name);
  // In the one-time prompt Save is disabled while empty (Skip is the way out);
  // in Settings Save stays enabled so an empty save can clear the name.
  const canSave = allowSkip ? trimmed.length > 0 : true;

  const save = async () => {
    if (saving || !canSave) return;
    setSaving(true);
    try {
      await saveProfileName(store, snap.today, trimmed);
      if (allowSkip) await markProfileNamePrompted();
    } finally {
      setSaving(false);
      haptics.success();
      onClose();
    }
  };

  const skip = async () => {
    await markProfileNamePrompted();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (allowSkip) void skip();
        else onClose();
      }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 20,
        }}
      >
        <View style={{ width: '100%', maxWidth: 420 }}>
          <View
            style={{
              backgroundColor: '#FFFDF6',
              borderWidth: 1,
              borderColor: '#E9DFC9',
              borderRadius: 6,
              paddingTop: 6,
              paddingHorizontal: 16,
              paddingBottom: 14,
              boxShadow: '0 2px 10px rgba(60,48,20,0.06)',
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -13,
                left: '50%',
                marginLeft: -59,
                width: 118,
                height: 24,
                backgroundColor: 'rgba(246,220,141,0.75)',
                transform: [{ rotate: '-1.6deg' }],
              }}
            />
            <View style={{ paddingTop: 10 }}>
              <NameForm name={name} onName={setName} />
            </View>
            <View style={{ gap: 8, paddingTop: 12 }}>
              <PressScale
                scaleTo={0.98}
                disabled={!canSave}
                accessibilityRole="button"
                onPress={() => void save()}
                style={{
                  backgroundColor: '#1C1A17',
                  borderRadius: 12,
                  minHeight: 48,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 14,
                  opacity: canSave ? 1 : 0.35,
                }}
              >
                <Text style={{ ...body(16, 700), color: '#FFFDF6' }}>
                  {vi ? 'Lưu tên' : 'Save name'}
                </Text>
              </PressScale>
              <PressScale
                scaleTo={0.98}
                accessibilityRole="button"
                onPress={() => {
                  haptics.tap();
                  if (allowSkip) void skip();
                  else onClose();
                }}
                style={{
                  minHeight: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                }}
              >
                <Text style={{ ...body(14, 500), color: '#7A756A' }}>
                  {allowSkip ? (vi ? 'Bỏ qua' : 'Skip') : vi ? 'Huỷ' : 'Cancel'}
                </Text>
              </PressScale>
            </View>
          </View>
          <PaperEdge color="#FFFDF6" height={9} step={14} />
        </View>
      </View>
    </Modal>
  );
}

/**
 * The one-time name prompt for existing users: shows once, on first launch after the
 * 5.0.5 update, when the user is already onboarded and has no name yet. Once answered
 * or skipped it never asks again.
 */
export function NamePromptHost() {
  const snap = useMoney();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let live = true;
    if (snap.plan === null || snap.plan.displayName) return;
    void readProfileNamePrompted().then((prompted) => {
      if (live && !prompted) setVisible(true);
    });
    return () => {
      live = false;
    };
  }, [snap.plan]);

  return (
    <NamePrompt
      visible={visible}
      initialName=""
      allowSkip
      onClose={() => setVisible(false)}
    />
  );
}
