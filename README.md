<div align="center">

<img src="apps/mobile/assets/icon/icon.png" width="128" alt="SpendMate" />

# SpendMate

**Quản lý chi tiêu. Theo cách của bạn.**

Ứng dụng quản lý chi tiêu cá nhân cho iPhone

![Version](https://img.shields.io/badge/Version-6.0.5-005548)
![Platform](https://img.shields.io/badge/Platform-iOS-black)
![iOS](https://img.shields.io/badge/iOS-17%2B-blue)
![License](https://img.shields.io/badge/License-Apache%202.0-orange)
![Languages](https://img.shields.io/badge/Languages-10-green)

[Tiếng Việt](#giới-thiệu) · [English](README.en.md)

[Download IPA](https://github.com/nbhoang100/SpendMate/releases/latest) · [SideStore Source](https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json) · [Build Status](https://github.com/nbhoang100/SpendMate/actions)

</div>

---

## Giới thiệu

SpendMate là ứng dụng quản lý chi tiêu cá nhân dành cho iPhone, phát triển dựa trên dự án
mã nguồn mở [6pm](https://github.com/at6pm/6pm) của Odd Eggs Studio.

Khác với 6pm, SpendMate **chỉ quản lý chi tiêu — không có thu nhập**: không nhập thu nhập,
không thống kê thu nhập, mọi màn hình và báo cáo đều chỉ nói về khoản đã chi. Dữ liệu được
lưu trên máy của bạn.

## Tính năng chính

### Mở đầu

- Xin quyền thông báo thật trên máy (để nhắc ghi chi tiêu mỗi ngày và báo trước khi hóa đơn
  sắp đến hạn).
- Màn chào mừng với mèo cam và lời chào theo giờ thật (sáng / chiều / tối).
- Đặt tên của bạn (có thể bỏ qua) — trang chính hiện "Chi tiêu của {tên}".
- Hóa đơn cố định: đang cập nhật, sẽ có ở phiên bản sau.
- Màn sẵn sàng trước khi vào app.

### Hôm nay

- Thẻ mèo cam "Đồng hành chi tiêu cùng bạn" — bấm vào mèo thả tim; cuộn lên thu gọn thành
  thanh mỏng.
- Lịch chi tiêu theo tháng, ngày có ảnh đính kèm hiện ảnh chồng (tối đa 3 ảnh + "+N").
- Bấm vào ngày xem chi tiết theo Danh sách hoặc Timeline (Timeline hiện ảnh + giờ chi).
- Thẻ phân tích chi tiêu: tự đổi câu theo mức chi trong ngày, ngưỡng và câu chữ chỉnh được
  trong Cài đặt → Phân tích chi tiêu.
- Ghi gần nhất: các khoản chi mới nhất trong tháng.
- Nút + : Quét QR, Chụp ảnh, Chọn ảnh, Thêm chi tiêu.

### Báo cáo

- Tổng chi tháng, trung bình mỗi ngày, danh mục chi nhiều nhất.
- Biểu đồ chi tiêu theo tháng (6 tháng / cả năm) — chỉ chi tiêu.
- Đặt, sửa, xóa hạn mức cho từng danh mục; xem đã chi bao nhiêu so với hạn mức.
- Xuất báo cáo Excel.

### Nhật ký

- Danh sách chi tiêu nhóm theo ngày, kèm tổng chi mỗi ngày.
- Tìm kiếm giao dịch (gõ có dấu hay không dấu đều được).
- Lọc: Đã chi / Ảnh đính kèm.
- Xem chi tiết giao dịch, xem ảnh đính kèm lớn.

### Cài đặt

- Danh mục chi tiêu: thêm / sửa / xóa danh mục, chọn trong 24 icon.
- Phân tích chi tiêu: chỉnh 2 ngưỡng và 3 câu thông báo theo mức chi trong ngày.
- QR thanh toán: chọn 3 app ngân hàng để mở sau khi lưu QR.
- Tiện ích SpendMate: QR thanh toán, Cài đặt lịch, Giao diện, Đơn vị tiền, Cài đặt widget.
- Giao diện Sáng / Tối (áp dụng ngay) + 10 giao diện xem trước.
- Ngôn ngữ: 10 ngôn ngữ + Theo điện thoại.
- Đơn vị tiền: VND (các đơn vị khác đang cập nhật).
- Quyền riêng tư và bảo mật: sao lưu, mang lịch sử theo, xuất dữ liệu.
- Kiểm tra cập nhật, xóa toàn bộ dữ liệu.
- SpendMate Pro, Hóa đơn cố định, Ngân sách: đang cập nhật, sẽ có ở phiên bản sau.

### Quét QR thanh toán

- Quét mã VietQR, nhập số tiền, chọn danh mục và app ngân hàng, lưu thành khoản chi.
- Bấm Lưu sẽ mở app ngân hàng đã chọn để thanh toán; khoản chi chỉ tính sau khi
  xác nhận đã thanh toán.

### Widget màn hình chính

- 3 kiểu: Hôm nay, Tháng này, Nhanh — chọn trong Cài đặt → Cài đặt widget.
- Hiện số liệu thật từ app; bấm vào widget mở đúng màn Cài đặt widget.
- Kiểu Nhanh hiện số tiền còn lại trong ngày theo ngưỡng + thanh tiến độ đã chi.
- Live Activity và điều khiển nhanh (quét QR, thêm nhanh) từ màn hình khóa /
  Trung tâm điều khiển (iOS 18).

### Ngôn ngữ

Tiếng Việt · English · 日本語 · 한국어 · 简体中文 · ไทย · Bahasa Indonesia · Español ·
Français · Deutsch — cộng lựa chọn Theo điện thoại.

## Cài đặt

Yêu cầu iPhone chạy iOS 17 trở lên.

1. Truy cập [GitHub Releases](https://github.com/nbhoang100/SpendMate/releases).
2. Tải file IPA.
3. Cài đặt bằng SideStore.

### SideStore Source

    https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json

### Cập nhật ứng dụng

App tự kiểm tra bản mới mỗi lần mở. Khi có bản mới, app hiện màn hình yêu cầu cập nhật
(không có nút bỏ qua) — bấm "Cập nhật ngay" để mở trang phát hành và tải bản mới.

Nên sao lưu dữ liệu trước khi nâng cấp.

## Quyền riêng tư

- Dữ liệu tài chính lưu trên thiết bị của bạn.
- Không yêu cầu mật khẩu ngân hàng.
- Không trực tiếp chuyển tiền — thanh toán qua app ngân hàng của bạn.
- Hỗ trợ sao lưu và khôi phục dữ liệu.

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Mobile | Expo, React Native |
| Ngôn ngữ | TypeScript, Swift |
| Animation | Reanimated, Skia |
| Database | SQLite |
| Native | SwiftUI, WidgetKit, ActivityKit, AppIntents |
| CI/CD | GitHub Actions |

## Cấu trúc dự án

| Thư mục | Nội dung |
| --- | --- |
| apps/mobile | Ứng dụng iPhone |
| apps/api | Backend API |
| apps/web | Website dự án gốc |
| packages/domain | Logic nghiệp vụ |
| packages/theme | Giao diện |
| packages/i18n | Đa ngôn ngữ |
| design/prototype | Thiết kế nguyên mẫu |
| docs | Tài liệu kỹ thuật |

## Phát triển

Yêu cầu Node.js 24 trở lên và pnpm 12.

    pnpm install
    pnpm -r run typecheck
    pnpm -r run test

Build IPA bằng [GitHub Actions](https://github.com/nbhoang100/SpendMate/actions/workflows/build-ipa.yml):
đẩy tag `spendmate-v*` (ví dụ `spendmate-v6.0.3`) lên nhánh `spendmate`, workflow sẽ build
và phát hành IPA. Nhánh phát hành hiện tại: `spendmate`.

## Phiên bản

- **6.0.5** (2026-12-11) — bản hiện tại: sửa theo list sau khi test 6.0.2 — mở đầu hạ cụm
  chào mừng, thẻ biểu đồ to hơn; Hôm nay thẻ vàng nổi bật hơn, cụm Ghi gần nhất dài xuống
  gần thanh tab, danh mục Thêm chi tiêu về lưới 2 hàng; Cài đặt đồng bộ animation và sửa
  nút bị thanh tab che; widget hiện xem trước dữ liệu thật, chỉ còn 3 kiểu.
- **6.0.2** (2026-12-11) — màn chào mừng và Hôm nay mới, Phân tích chi tiêu,
  QR thanh toán, Tiện ích SpendMate, widget 3 kiểu với dữ liệu thật.
- **6.0.1** (2026-12-11) — sửa lỗi sau 6.0.0.
- **6.0.0** (2026-12-11) — Big Update V2: chỉ chi tiêu, giao diện mới toàn bộ.
- **5.0.5** — bản trước Big Update V2.

Xem [ghi chú phiên bản](release-notes.md) để biết các thay đổi khác.

## Nguồn gốc và giấy phép

SpendMate là bản phát triển tùy chỉnh dựa trên [6pm](https://github.com/at6pm/6pm) của
[Odd Eggs Studio](https://oddeggs.studio).

Không phải bản phát hành chính thức của 6pm.

Giữ nguyên ghi công tác giả và thông báo bản quyền gốc.

[Apache License 2.0](LICENSE).

---

<div align="center">

**SpendMate**

Your money. Your rhythm. Your way.

</div>
