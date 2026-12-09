# Kế hoạch hoàn thiện Vietcombank UI Demo

Ngày cập nhật: 10-12-2026
Phạm vi: tiếp tục từ worktree hiện tại; không khởi tạo lại dự án và không loại bỏ chức năng đã có.

## Tiêu chí hoàn thành

- Cả 8 trang thẻ dùng chung luồng 5 bước và lấy tên, ảnh, quyền lợi, phí, điều kiện từ `assets/data/cards.js`.
- Luồng demo không gửi dữ liệu định danh/liên hệ/tài khoản/thẻ tới backend, URL, storage hoặc log; thông báo không thể bị hiểu là đã tiếp nhận hay phê duyệt hồ sơ thật.
- Các trang không tràn ngang tại 320, 375, 390, 414 và 430px; bước hiện tại, thao tác, menu và modal dùng được.
- Đường dẫn/tài nguyên cục bộ không lỗi; console không có exception; ảnh có nguồn và quyền sử dụng được ghi nhận trước khi phát hành công khai.

## Trạng thái hiện tại

- Đã có sẵn 8 URL đăng ký, wizard 5 bước, xác nhận/chỉnh sửa, validation, trạng thái thử lại và cấu hình sản phẩm tập trung.
- Bản sửa trong working tree đã tắt gửi API từ wizard, bỏ mã hồ sơ giả, làm rõ dữ liệu demo và chỉnh responsive. Kiểm tra Chrome trước đó đạt ở 5 độ rộng; luồng 5 bước, menu và modal hoạt động.
- Pha 1 đã xử lý: form tắt autocomplete; các trường PII chỉ có `name` sau khi wizard JavaScript khởi tạo; submit bị chặn sớm trong chế độ chạy wizard. Khi JavaScript tắt, chỉ hai trường mã/tên thẻ không nhạy cảm có thể xuất hiện trên URL.
- Cấu hình sản phẩm là nguồn dữ liệu khi JavaScript chạy, nhưng markup 8 trang vẫn chứa bản sao dự phòng của một số nội dung sản phẩm.
- Ảnh thẻ là SVG cục bộ; chưa tìm thấy metadata nguồn/tác giả/giấy phép. Chưa thể xác nhận quyền tái sử dụng.

## Kế hoạch riêng: logo và nhận diện

### Mục tiêu

- Dùng một bản logo Vietcombank dạng vector cục bộ, không phụ thuộc tải ảnh từ CDN.
- Đồng bộ tỷ lệ và khoảng thở cho header desktop/mobile, trang đăng nhập, footer, dashboard và favicon; không kéo giãn logo theo thuộc tính width/height không cùng tỷ lệ.
- Duy trì huy hiệu “DỮ LIỆU DEMO”/“Giao diện mô phỏng” ở vùng dễ thấy trên các luồng mang nhận diện Vietcombank.

### Nguồn và giới hạn sử dụng

- Tài sản vector tham khảo: [Vietcombank logo fixed.svg trên Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vietcombank_logo_fixed.svg), tác giả Nobi-Wiki, được liệt kê theo CC BY-SA 4.0. Bản sao trong dự án cần kèm attribution và liên kết giấy phép.
- Đây là nhãn hiệu Vietcombank. Tài liệu điều khoản chính thức của Vietcombank quy định việc sử dụng nhãn hiệu/biểu tượng cần được cho phép bằng văn bản. Giấy phép artwork trên Commons không thay thế quyền nhãn hiệu. Vì thế thay đổi chỉ nhắm tới bản demo cục bộ; không tuyên bố đây là logo được Vietcombank phê duyệt và không phát hành công khai/thương mại khi chưa có chấp thuận phù hợp.

### Thực hiện và xác nhận

1. Thay logo tự vẽ sai và favicon chatbot bằng một tài sản vector có ghi attribution.
2. Thêm token/component logo dùng chung; chỉnh kích thước, căn hàng, khoảng cách và điểm đặt cho header, footer, login và màn hình hẹp.
3. Rà tất cả trang có logo, kiểm tra favicon, breakpoint desktop/mobile, ảnh chụp đối chiếu và đường dẫn cục bộ.
4. Kiểm tra độ nổi bật của nhãn demo cùng logo thật để tránh gây nhầm lẫn với kênh chính thức.

### Tiến độ

- Đã tải vector từ nguồn Wikimedia và thêm thông tin tác giả/CC BY-SA cùng cảnh báo nhãn hiệu tại `assets/images/brands/README.md`.
- Đã thay logo raster và favicon chatbot trên trang chủ, đăng nhập, dashboard, Card Ops, 8 trang đăng ký và 8 trang tin tức; dùng crop biểu tượng cho favicon.
- Đã thêm kích thước logo dùng chung, giữ đúng tỷ lệ ở header/footer/login và đưa Card Ops về đầu trang sáng, có nhãn “CARD OPS · DEMO”.
- Đã chụp đối chiếu desktop và mobile. Cổng tiếp theo là kiểm tra link/tài nguyên, console và thu hẹp điểm đặt tại các breakpoint; bàn phím thiết bị thật vẫn cần kiểm tra riêng.

## Các pha và điều phối

### Pha 1 — Chặn gửi dữ liệu khi JavaScript không chạy — HOÀN THÀNH

- **Chủ trì:** agent bảo mật; tích hợp và phê duyệt kết quả bởi điều phối viên.
- **Phạm vi:** `assets/js/registration.js` và 8 trang trong `pages/cards/dang-ky-the/`.
- **Việc:** loại tên trường PII khỏi HTML tĩnh; chỉ gắn tên trường khi wizard khởi tạo; tắt autofill toàn form; chặn native submit sớm mà vẫn giữ luồng submit demo.
- **Cổng đạt:** thử với JavaScript tắt, URL chỉ có mã/tên sản phẩm và không có PII; không phát sinh POST. Agent bảo mật xác nhận chế độ bật JavaScript vẫn dùng FormData, xác nhận và luồng 5 bước.

### Pha 2 — Chuẩn hóa dữ liệu và thành phần thẻ

- **Chủ trì:** frontend sau khi Pha 1 qua cổng.
- **Phạm vi dự kiến:** `assets/data/cards.js`, `assets/js/registration.js`, trang đăng ký và CSS liên quan.
- **Việc:** giữ URL hiện tại; gom cách render chung; bỏ dần bản sao dữ liệu sản phẩm trong HTML hoặc thay bằng fallback trung tính; bảo đảm mọi phí/ưu đãi/hạn mức chưa xác minh luôn có nhãn minh họa.
- **Cổng:** đối chiếu đủ 8 sản phẩm sau khi render và kiểm tra chọn sản phẩm không làm mất quyền lợi/điều kiện riêng.

### Pha 3 — Xác minh nguồn ảnh và nội dung

- **Chủ trì:** kiểm tra nguồn trước khi chỉnh ảnh.
- **Phạm vi:** `assets/images/cards/*.svg`, `assets/data/cards.js`, tài liệu nguồn.
- **Việc:** tìm bằng chứng sở hữu/giấy phép cho từng SVG; ghi nguồn và điều kiện sử dụng. Nếu không xác minh được, thay bằng minh họa tự tạo phù hợp hoặc giữ ảnh chỉ trong bản demo nội bộ cho đến khi có quyền.
- **Cổng:** không tuyên bố ảnh được phép dùng khi chưa có bằng chứng.

### Pha 4 — QA tích hợp và bàn giao

- **Chủ trì:** QA độc lập; điều phối viên kiểm tra lại trên worktree tích hợp.
- **Kiểm tra:** tất cả URL/tài nguyên; 5 kích thước màn hình; bước tới/lui, lỗi/khôi phục, modal, menu, không tràn ngang, console, build phù hợp với dự án.
- **Ngoài phạm vi môi trường hiện tại:** bàn phím iPhone/Android thực cần kiểm tra trên thiết bị; build.sh hiện thiên về cài đặt/thiết lập backend, không phải build frontend thuần.

## Nhật ký điều phối

| Hạng mục | Vai trò | Kết quả |
|---|---|---|
| UI/UX và nhất quán 8 trang | UI review | Đã kiểm tra; wizard và nhãn demo dùng chung, cần xử lý tiếp bản sao fallback HTML. |
| Rà soát và vá PII/native submit | Security review | Pha 1 hoàn tất; JavaScript tắt không gửi giá trị định danh/liên hệ qua URL hay POST. |
| Responsive trên mobile | Responsive QA | Đạt 320/375/390/414/430px, menu/modal; còn cần kiểm tra bàn phím trên thiết bị thật. |
| Cấu hình sản phẩm và quyền ảnh | Product data review | Cấu hình runtime tập trung; HTML còn fallback trùng lặp; quyền SVG chưa xác minh, đề xuất Pha 2–3. |

## Trạng thái Git

Các sửa đổi hiện tại là thay đổi chưa commit trong worktree `main`; không push, commit hoặc dọn dẹp tự động trong quy trình này. Bảo toàn mọi thay đổi sẵn có khi tích hợp.
