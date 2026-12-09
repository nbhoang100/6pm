import { Platform } from 'react-native';

import { surfaces } from '../../../modules/surfaces';

export async function showSavedActivity(language: string): Promise<void> {
  const native = surfaces;
  if (Platform.OS !== 'ios' || !native) return;

  try {
    if (!native.activitiesEnabled()) return;

    const running = await native.listActivities();
    for (const activity of running) {
      if (activity.kind === 'saved') {
        await native.endActivity(activity.id, null);
      }
    }

    await native.startActivity(
      'saved',
      String(Date.now()),
      JSON.stringify({
        title: language === 'vi'
          ? 'Đã lưu giao dịch thành công'
          : 'Transaction saved',
      }),
    );
  } catch {
    // A native presentation failure must never undo a saved transaction.
  }
}
