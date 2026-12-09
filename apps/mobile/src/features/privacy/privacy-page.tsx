import { Text, View } from 'react-native';

import { useI18n } from '../../i18n/i18n';

export function PrivacyPage() {
  const { language } = useI18n();
  const vi = language === 'vi';

  const items = vi
    ? [
        ['Dữ liệu giao dịch', 'Các khoản thu chi được lưu trong cơ sở dữ liệu trên thiết bị.'],
        ['Ảnh và biên lai', 'Ảnh giao dịch được lưu trên thiết bị. Bạn có thể xem hoặc xóa ảnh trong chi tiết giao dịch.'],
        ['Sao lưu và xuất dữ liệu', 'Bạn có thể quản lý bản sao lưu và xuất dữ liệu trong Cài đặt.'],
        ['Kết nối Internet', 'Một số tiện ích, sao lưu trực tuyến và cập nhật ứng dụng có thể cần Internet.'],
        ['Xóa dữ liệu', 'Sử dụng mục Xóa toàn bộ dữ liệu trong Cài đặt khi cần.'],
      ]
    : [
        ['Transactions', 'Income and expenses are stored in the database on your device.'],
        ['Photos and receipts', 'Transaction photos are stored on your device. View or remove them in transaction details.'],
        ['Backup and export', 'Manage backups and export your data in Settings.'],
        ['Internet connection', 'Some utilities, online backups and app updates may require Internet.'],
        ['Delete data', 'Use Delete all data in Settings when needed.'],
      ];

  return (
    <View style={{ gap: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: '700', color: '#171717' }}>
        {vi ? 'Quyền riêng tư' : 'Privacy'}
      </Text>
      {items.map(([title, description]) => (
        <View key={title} style={{
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#E5E5EA',
          backgroundColor: '#FFFFFF',
          padding: 16,
          gap: 6,
        }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: '#171717' }}>
            {title}
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 21, color: '#636366' }}>
            {description}
          </Text>
        </View>
      ))}
    </View>
  );
}
