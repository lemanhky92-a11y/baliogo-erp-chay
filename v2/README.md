# Baliogo ERP v2 (Postgres)
- `db/schema.sql`: 74 bảng (dựng từ bản sao lưu 07/12). `db/rang_buoc.sql`: khoá ngoại, chưa bật vì dữ liệu cũ có dòng mồ côi.
- `tools/nap.js`: nạp CSV (thư mục `du-lieu/`, không đưa lên Git vì có dữ liệu nhân sự/lương) vào Postgres. `TAO_SCHEMA=1` tạo lại schema.
- `tools/doichieu.js`: so số dòng + tổng cột số từng bảng giữa CSV và DB, liệt kê dòng mồ côi.
- `server.js`: khung máy chủ (healthz, tổng quan). Biến môi trường: DATABASE_URL, ADMIN_TOKEN (đặt trên Render, không lưu vào Git).
Kết quả diễn tập cục bộ 10/12: 74/74 bảng khớp.

## Cách chạy (10/12 diễn tập cục bộ)
- `gas/runtime.js`: chạy NGUYÊN mã máy chủ cũ (`../srv.js` và các `*_srv.js`) trên Node; "bảng tính" giả nạp từ Postgres, ghi ngược từng dòng theo khoá chính (bảng mới/cột mới tự tạo).
- `gas/shim-client.js`: thay `google.script.run` bằng POST `/rpc`; `server.js` phục vụ giao diện cũ (`public/index.html`, sinh bằng `python3 ../build.py public/index.html`).
- Đăng nhập: chỉ còn mã NV + PIN (không có Gmail). Chủ app: đặt NHAN_VIEN.EMAIL của LĐ03 trùng email trong NGUOI_DUNG, rồi `node tools/cap-pin-admin.js LĐ03`.
- Thiếu trên nền mới: Zalo bot (UrlFetchApp), sao lưu/gửi file qua Drive (DriveApp), trigger định kỳ.
- Thử: `tools/thu-gas*.js`. Kết quả: đăng nhập LĐ03 thấy đủ menu Quản lý, tổng quan đọc dữ liệu thật (boot 0,35s).
