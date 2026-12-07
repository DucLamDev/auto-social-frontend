# Thiết kế: auto-social-frontend

Bản nháp do `vpsttt-thiet-ke rut` tạo ngày 07/12/2026 từ 122 tệp giao diện, rồi đặt lại tên / vai trò màu theo biến CSS
của dự án (`src/app/globals.css`, nền tối `src/app/theme-dark.css`) và bản giao diện riêng cho điện thoại (1.42.0).
Người phụ trách xem lại (mục Cần xác nhận bên dưới), sửa khối `vpsttt-thiet-ke` cho đúng ý đồ rồi lưu.
`vpsttt-uix-check --thiet-ke .vpsttt/thiet-ke.md` (và VPSTTT-QC khi duyệt PR) báo khi trang dùng giá trị ngoài hồ sơ.

```vpsttt-thiet-ke
# Nền sáng: nền trang, mặt (thẻ, thanh trên / dưới), chữ, chữ phụ (điện thoại dùng bản đậm hơn cho đủ 4.5:1 trên nền trang),
# viền, nhấn (nút chính, mục đang chọn) và nền nhấn nhạt, ba màu trạng thái, thanh bên máy tính.
# Nền tối: cùng vai trò, đuôi -toi. Các trang còn dùng thẳng bảng màu Tailwind (slate, emerald, amber, red, sky, indigo,
# violet) cho trạng thái; nền tối tự đổi cả bảng màu đó (theme-dark.css).
mau: nen #f5f7fb; mat #ffffff; mat-phu #f8fafc; chu #162033; chu-phu #64748b; chu-phu-dien-thoai #586679; vien #e5eaf2; nhan #5b5ce2; nhan-dam #4b4cc7; nhan-nhat #eeefff; thanh-cong #15996f; canh-bao #d88714; loi #dc4c64; thanh-ben #101728; nen-toi #0b1220; mat-toi #111a2b; mat-phu-toi #162034; chu-toi #e7ecf4; chu-phu-toi #96a3b9; vien-toi #243149; nhan-chu-toi #b4b9ff; nhan-nhat-toi #242851; nhan-dam-toi #6a6bea; thanh-cong-toi #34c191; canh-bao-toi #f0a73a; loi-toi #f2708a; thanh-ben-toi #0f172a
phong: Inter; Segoe UI; system-ui
# 22 là tiêu đề trang trên điện thoại, 24 / 28 trên máy tính; 16 là ô nhập trên điện thoại (iOS không phóng to).
co_chu: 11 12 13 14 15 16 18 20 22 24 28
bo_goc: 8 12 16 24 9999
khoang_cach: 4 8 12 16 20 24 32
```

## Cần người phụ trách xác nhận

- [ ] Tên và vai trò từng màu trong khối (đặt theo biến CSS `--background`, `--surface`, `--muted`, `--primary`… của dự án).
- [ ] Chữ phụ trên điện thoại `#586679` thay cho `#64748b`: `#64748b` chỉ đạt 4.44:1 trên nền trang `#f5f7fb`. Máy tính vẫn
      dùng `#64748b`; mô tả đầu trang trên máy tính đang thiếu chút tương phản (4.44:1), cần chốt có đổi theo hay không.
- [ ] Phông Inter đủ dấu tiếng Việt (đã thử trên trang).
- [ ] Cỡ chữ: chữ 11px chỉ còn ở huy hiệu / nhãn nhỏ trên máy tính; điện thoại tối thiểu 12px. Bảng trên máy tính còn chữ
      10px (giờ hoàn tất, ghi chú lỗi): chưa đưa vào hồ sơ, nên nâng lên khi sửa tới.
- [ ] Bo góc: 8 (ô nhỏ), 12 (nút, ô nhập), 16 (thẻ), 24 (mép trên ngăn trượt điện thoại), 9999 (chip, huy hiệu).
