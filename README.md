<div align="center">

<img src="apps/mobile/assets/icon/icon.png" width="128" alt="SpendMate" />

# SpendMate

**Quản lý tài chính. Theo cách của bạn.**

Personal Finance Companion for iPhone

![Version](https://img.shields.io/badge/Version-6.0.2-005548)
![Platform](https://img.shields.io/badge/Platform-iOS-black)
![iOS](https://img.shields.io/badge/iOS-17%2B-blue)
![License](https://img.shields.io/badge/License-Apache%202.0-orange)
![Themes](https://img.shields.io/badge/Themes-11-purple)
![Languages](https://img.shields.io/badge/Languages-10-green)

[Tiếng Việt](#giới-thiệu) · [English](README.en.md)

[Download IPA](https://github.com/nbhoang100/SpendMate/releases/latest) · [SideStore Source](https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json) · [Build Status](https://github.com/nbhoang100/SpendMate/actions)

</div>

---

## Giới thiệu

SpendMate là ứng dụng quản lý tài chính cá nhân dành cho iPhone, được phát triển dựa trên dự án mã nguồn mở 6pm.

## ✅ Big Update V2 — 6.0.2 (sẵn sàng phát hành)

> **6.0.1 đã phát hành. 6.0.2 là bản sửa theo list Boss duyệt sau khi test 6.0.1 trên iPhone thật.** `APP_VERSION` đã là **6.0.2**, chỉ cần gắn tag `spendmate-v6.0.2` là GitHub Actions build IPA và phát hành. Cơ chế bắt cập nhật được giữ nguyên — bản 6.0.1 đang cài sẽ hiện màn hình bắt cập nhật lên 6.0.2.

Tiến độ hiện tại:

- ✅ **Mục mở đầu đã xong:** xin quyền thông báo thật, màn hình chào mừng với mèo cam, bước “Bạn tên gì?”, bước Hóa đơn cố định đang cập nhật và màn hình Sẵn sàng.
- ✅ **Mục 1 Hôm nay đã xong:** thẻ mèo cam thả trái tim, lịch chi tiêu với ảnh chồng, chi tiết ngày Danh sách/Timeline, thẻ phân tích tháng, menu + (Quét QR / Chụp ảnh / Chọn ảnh / Thêm chi tiêu) và sheet Thêm chi tiêu 8 danh mục.
- ✅ **Mục 3 Báo cáo đã xong:** donut tổng chi, trung bình mỗi ngày, danh mục chi nhiều nhất, tìm danh mục, đặt/sửa/xóa hạn mức từng danh mục, xuất Excel và Xu hướng 6 tháng/Cả năm chỉ hiển thị chi tiêu.
- ✅ **Mục 4 Nhật ký đã xong:** tìm giao dịch có/không dấu, hai bộ lọc Đã chi / Ảnh đính kèm, nhóm chi tiêu theo ngày, Xem ngày Danh sách/Timeline, chi tiết giao dịch và xem ảnh lớn.
- ✅ **Mục 5 Cài đặt đã xong:** thẻ SpendMate Pro, 6 nhóm cài đặt, màn Danh mục (thêm/sửa/xóa, 24 icon), Ngôn ngữ, Giao diện sáng/tối với 10 theme xem trước, Quyền riêng tư và bảo mật với xuất CSV/Sheets, kiểm tra cập nhật và xoá toàn bộ dữ liệu.
- 🔧 **6.0.2 sửa theo list đã duyệt:** mục 1 chào mừng (nút “Bắt đầu thôi” dính đáy, mèo mở mắt cười, lời chào sáng/chiều/tối theo giờ thật); mục 2 Hôm nay (khẩu hiệu to lên, mèo mở mắt cười, animation thu gọn mượt không chồng chữ, thẻ Phân tích chi tiêu tự đổi câu theo mức chi trong ngày, tờ QR bỏ ghi chú + icon 2 hàng lướt ngang + 3 app ngân hàng dưới bàn phím, Thêm chi tiêu ảnh thẻ vuông lớn + ấn giữ kéo đổi thứ tự danh mục); mục 3 Cài đặt (animation Danh mục đồng bộ, tờ Thêm danh mục gọn lại + lưới 24 icon hiện đủ + Hủy/Lưu sát đáy, thêm màn Phân tích chi tiêu và QR thanh toán, gom 5 mục QR thanh toán / Cài đặt lịch / Giao diện / Đơn vị tiền / Cài đặt widget vào Tiện ích SpendMate); mục 4 Widget (hiện số liệu thật 3 kiểu Hôm nay / Tháng này / Nhanh, bấm vào mở đúng màn Cài đặt widget).
- ✅ **Đã đủ cả 6 mục và đã gộp về `spendmate` — 6.0.1 đã phát hành; 6.0.2 đang chờ gắn tag `spendmate-v6.0.2` để build.**
- ⏳ Khi gắn tag `spendmate-v6.0.2`, SpendMate sẽ build và phát hành **6.0.2**. Lúc đó, bản 6.0.1 đang cài sẽ hiện màn hình bắt cập nhật lên bản mới.

Các sửa trên sẽ có trong bản 6.0.2 sau khi gắn tag và build xong.

## SpendMate 5.0.5

- Mục ghi gần nhất nằm trong khung cố định cao đúng 3 dòng, cuộn riêng bên trong; lịch giữ nguyên kích thước, không còn bị ép nhỏ khi nhiều khoản chi.
- Bỏ hẳn tính năng chia tiền và chọn ví khỏi toàn bộ ứng dụng, kể cả quản lý ví trong Cài đặt; màn hình nhập nhanh gọn lại — chỉ còn hàng chọn khoản và bàn phím, mọi giao dịch mặc định vào ví chính.
- Bốn chip lọc Nhật ký (Tất cả / Thu / Chi / Có ảnh) đều nhau hoàn toàn: cùng chiều cao, cùng đệm và viền, chọn chỉ đổi màu nền và chữ.
- Nút chọn kỳ báo cáo (Tuần/Tháng/Năm) vuông vức: khung chia 3 phần bằng nhau, viên thuốc trượt gọn trong khung, cùng bo góc và chiều cao cố định.
- Màn hình chọn cách nhận tiền đồng bộ phong cách hóa đơn giấy: 4 lựa chọn trong một phiếu duy nhất có băng dính và cạnh xé, ô biểu đồ nền giấy, dấu tích xanh khi chọn.
- Lưới ảnh của ngày hiện ảnh thật: 4 ảnh vuông nhỏ một hàng, ghi chú (tên khoản và số tiền) nằm dưới ảnh, bấm vào xem toàn màn hình và vuốt qua các ảnh trong ngày.
- Màn hình mở đầu mới hỏi tên bạn (bước 2/4); trang chính đổi tiêu đề thành “Chi tiêu của {tên}”. Người dùng cũ được hỏi tên một lần khi mở app, đổi tên bất cứ lúc nào trong Cài đặt.
- Có bản mới thì app chặn lại bằng màn hình cập nhật toàn màn hình, chỉ có nút “Cập nhật ngay”, không còn nút “Để sau”; kiểm tra mỗi lần mở app.

## SpendMate 5.0.4

- Màn hình chào sửa lại thẻ tổng quan: thẻ rộng gần hết màn hình, hai nhãn lương và hóa đơn điện đặt rõ ngoài thẻ, 7 cột biểu đồ sóng đều, không còn cột xanh cao vượt trội.
- Nhật ký bỏ hẳn khung xám: ô tìm kiếm và các chip lọc đứng riêng trên nền giấy ấm; màn hình trống mới có hình hóa đơn, lời mời và nút thêm giao dịch đầu tiên.
- Màn hình chính thành một tờ hóa đơn duy nhất: tiền vào, tiền ra, hóa đơn sắp tới, còn lại và hạn mức mỗi ngày; lịch trắng trên nền giấy, ngày hôm nay màu hổ phách, chấm thu/chi và mục ghi gần nhất.
- Cài đặt thành phiếu hóa đơn trên nền giấy ấm: từng nhóm là một phiếu có băng dính và cạnh xé, tiêu đề đánh số, hàng mục có dòng mô tả, hũ tiết kiệm hiện tiến độ và thông báo gạt ngay tại hàng.

## SpendMate 5.0.3

- Màn hình chào có thẻ tổng quan tuần với biểu đồ cột, nhãn lương và tiền điện nổi trên thẻ.
- Bỏ màn hình "Khi có thì có": thu nhập bất thường đi thẳng sang hóa đơn cố định, chu kỳ mặc định đến cuối tháng.
- Màn hình chính kiểu hóa đơn giấy: nền giấy ấm, thẻ lịch và tổng thu chi dạng phiếu.
- Ô tìm kiếm Nhật ký thành hộp riêng có viền, tách khỏi hàng lọc Tất cả/Thu/Chi/Có ảnh.
- Báo cáo kiểu hóa đơn tổng kết: phiếu giấy, đường đứt nét và mã vạch, giữ nguyên chuyển kỳ và biểu đồ danh mục.
- Lịch hiển thị tối đa 3 ảnh nhỏ ở góc ô ngày, nhiều hơn thì dấu +N, bấm vào xem hết ảnh của ngày.
- Bảng chọn chụp ảnh kiểu hóa đơn; chọn chụp ảnh mở camera ngay, chụp xong mới nhập số tiền.

## SpendMate 5.0.2

- Lịch gọn hơn, hiển thị ảnh theo ngày và tổng thu chi của ngày được chọn. Nút chụp ảnh nằm giữa hai nút thêm thu và thêm chi.
- Báo cáo hiển thị số tiền chi vượt thu, thanh so sánh thu chi và biểu đồ danh mục. Chạm vào danh mục để xem các khoản chi trong kỳ.
- Nhật ký hiển thị ảnh thu nhỏ và tổng ròng theo ngày của các giao dịch đã xác nhận khớp bộ lọc.

## SpendMate 5.0.1

- Chọn một ngày trên lịch Hôm nay để xem tổng thu chi. Chạm lại ô đang chọn có ảnh để mở giao dịch.
- Dùng bộ lọc **Có ảnh** trong Nhật ký để tìm giao dịch đã đính kèm ảnh.
- Xem biểu đồ so sánh thu chi theo tuần, tháng hoặc năm trong Báo cáo.

Xem [ghi chú phiên bản](release-notes.md) để biết các thay đổi khác.

## SpendMate 3.1.0 — Stability & Refinement Update

| Tính năng | Mô tả |
| --- | --- |
| Trang chủ | Lịch giao dịch theo tháng và thao tác nhanh |
| Nhật ký | Lịch sử thu chi, tìm kiếm và bộ lọc |
| Báo cáo | Thống kê theo tuần, tháng và năm |
| Ngân sách | Lập kế hoạch tài chính và quản lý hũ tiền |
| Chi phí cố định | Quản lý hóa đơn và nhắc thanh toán |
| Ví tiền | Lựa chọn nguồn tiền khi ghi giao dịch |
| Nhập giao dịch | Bàn phím số, giọng nói và ảnh hóa đơn |
| Ảnh giao dịch | Đính kèm tối đa 3 ảnh khi nhập |
| VietQR | Quét mã QR thanh toán |
| AI Companion | Trợ lý tài chính |
| Khoản nợ | Theo dõi khoản vay và cho vay |
| Sao lưu | Sao lưu và khôi phục dữ liệu |
| Cập nhật | Kiểm tra phiên bản mới trong ứng dụng |

## Giao diện

11 phong cách giao diện:

Basic · Golden Hour · Sơn Mài · Glaze · Riso · Monsoon · Café · Neon Alley · Expo · Paper · Lantern.

Giao diện thích ứng theo thời gian trong ngày, kết hợp hiệu ứng chuyển động và các nhân vật đồng hành.

## Ngôn ngữ

Tiếng Việt · English · 日本語 · 한국어 · 简体中文 · ไทย · Bahasa Indonesia · Español · Français · Deutsch.

## Hiệu năng

- Truy vấn dữ liệu lịch theo nhóm.
- Bộ nhớ đệm ảnh thumbnail.
- Giảm xử lý ảnh kích thước lớn khi hiển thị.
- Hạn chế hiệu ứng ở màn hình không hoạt động.
- Cải thiện chuyển tab, cuộn và nhập giao dịch.

Mức cải thiện thực tế phụ thuộc thiết bị và dữ liệu.

## Cài đặt

Yêu cầu iPhone chạy iOS 17 trở lên.

1. Truy cập [GitHub Releases](https://github.com/nbhoang100/SpendMate/releases).
2. Tải file IPA.
3. Cài đặt bằng SideStore.

### SideStore Source

    https://github.com/nbhoang100/SpendMate/releases/latest/download/spendmate-source.json

### Cập nhật ứng dụng

Kiểm tra phiên bản mới trong Cài đặt.

Nên sao lưu dữ liệu trước khi nâng cấp.

IPA và nguồn cập nhật sẽ khả dụng sau khi build và phát hành thành công.

## Quyền riêng tư

- Không yêu cầu mật khẩu ngân hàng.
- Không trực tiếp chuyển tiền.
- Lưu trữ dữ liệu tài chính trên thiết bị.
- Hỗ trợ sao lưu và khôi phục.
- AI trên thiết bị tương thích.

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Mobile | Expo, React Native |
| Ngôn ngữ | TypeScript, Swift |
| Animation | Reanimated, Skia |
| Database | SQLite |
| Native | SwiftUI, WidgetKit |
| API | Hono, Cloudflare Workers |
| Web | Astro |
| CI/CD | GitHub Actions |

## Cấu trúc dự án

| Thư mục | Nội dung |
| --- | --- |
| apps/mobile | Ứng dụng di động |
| apps/api | Backend API |
| apps/web | Website dự án gốc |
| packages/domain | Logic tài chính |
| packages/theme | Giao diện |
| packages/i18n | Đa ngôn ngữ |
| design/prototype | Thiết kế nguyên mẫu |
| docs | Tài liệu kỹ thuật |

## Phát triển

Yêu cầu Node.js 24, pnpm 12 và Xcode tương thích.

    pnpm install
    pnpm -r --if-present run typecheck
    pnpm -r --if-present run test

Build IPA bằng [GitHub Actions](https://github.com/nbhoang100/SpendMate/actions/workflows/build-ipa.yml).

Nhánh phát hành hiện tại: `spendmate`. Big Update V2 đã gộp từ `big-update-v2` về `spendmate`.

## Nguồn gốc và giấy phép

SpendMate là bản phát triển tùy chỉnh dựa trên [6pm](https://github.com/at6pm/6pm) của [Odd Eggs Studio](https://oddeggs.studio).

Không phải bản phát hành chính thức của 6pm.

Giữ nguyên ghi công tác giả và thông báo bản quyền gốc.

[Apache License 2.0](LICENSE).

---

<div align="center">

**SpendMate**

Your money. Your rhythm. Your way.

</div>
