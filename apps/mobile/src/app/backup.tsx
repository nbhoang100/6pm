import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { useHomeDark } from '../data/home-theme';
import { BackupPanel } from '../features/backup/backup-panel';
import { v2Pal } from '../features/today/spendmate-v2-ui';

/** Sao lưu as its own route (Max links here); the same panel Settings pushes. */
export default function Backup() {
  const router = useRouter();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <BackupPanel
        pal={pal}
        dark={dark}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
    </View>
  );
}
