# Timetable & Task Manager (CSBU103) — v2.3

Ứng dụng web quản lý thời khóa biểu và công việc cho sinh viên, xây dựng bằng **React 18 + Vite**.

## Tính năng chính
- **Thời khóa biểu tuần (Tiết 1 – Tiết 10):** Gộp các tiết liên tiếp và xử lý nhóm tiết trùng giờ bằng thuật toán *connected-interval `rowSpan`*, làm nổi bật **tiết đang diễn ra (`LIVE`)**, tự động nhảy tuần theo ngày được chọn.
- **Lịch tháng & Quản lý công việc:** Thẻ tiến độ theo ngày (`%`), tìm kiếm nhanh, thêm/chỉnh sửa trực tiếp, cảnh báo trùng giờ trước khi lưu, khôi phục tác vụ vừa xóa (**Undo Toast**).
- **Thanh trạng thái lớp tiếp theo (có nút đóng `×`) & Cảnh báo thi khẩn cấp (1–7 ngày):** Đếm ngược lớp đang/sắp học, cho phép đóng bằng nút `×` (và mở lại trong `⚙️ Cài đặt`), kèm banner đỏ & **Browser Notification** cho kỳ thi.
- **Form thêm lịch thu gọn được (`TaskForm.jsx` / `csbu103_task_form_open`):** Mặc định thu gọn trong chế độ Lịch tháng để giao diện thoáng hơn, ghi nhớ trạng thái đóng/mở qua `localStorage`, hiện nhãn `Đang soạn` nếu còn bản nháp, và tự động mở rộng khi bấm sửa (`✎`) một công việc.
- **Danh sách bỏ qua ngày nghỉ / nghỉ Tết (`csbu103_holiday_ranges`):** Lưu dùng chung cho mọi môn học, hỗ trợ thêm nhanh lễ dương lịch cố định (`01/01`, `30/04–01/05`, `02/09`), thêm khoảng ngày tùy chỉnh (như nghỉ Tết), bật/tắt **Bù tuần** để giữ đủ 15 tuần học và hiển thị biểu tượng `🏖️` trên cả lịch tháng lẫn thời khóa biểu.
- **Lịch học lặp lại cả học kỳ (`RecurrenceFields.jsx`):** Lặp hàng tuần / cách tuần / hàng ngày, chọn nhiều thứ (`T2–CN`), theo số tuần (mặc định **15 tuần = 1 học kỳ**) hoặc đến ngày cụ thể, cảnh báo trùng giờ trên toàn chuỗi và hỗ trợ sửa/xóa 1 buổi, buổi sau hoặc cả chuỗi.
- **Dự báo thời tiết mở rộng (Open-Meteo API):** Dự báo chi tiết **12 giờ tới** và **7 ngày tới**, chỉ số UV/độ ẩm/gió, gợi ý đi học thông minh, tìm thành phố, định vị GPS và chuyển đổi `°C / °F`.
- **Chế độ tập trung Focus Mode (Zen Timer):** Nút góc dưới trái kèm linh vật **mèo đeo kính** (tự động chuyển sang **mèo Pixel 8-bit** ở giao diện Pixel), chỉnh giờ linh hoạt (`-5p/+5p`, `15/25/45/60p`, `1–180p`), chuông báo Web Audio, lưu tổng số phiên học và ẩn toàn bộ nút khi chạy (**Zen Mode**).
- **7 Giao diện & 12 Phông chữ phổ biến:** Light, Dark, Ocean, Forest, Sunset, **Pixel (Retro 8-Bit)** và **High-Contrast (WCAG AAA)**; chọn nhanh `Be Vietnam Pro`, `Inter`, `Poppins`, `Roboto`, `Montserrat`, `Nunito`, `Plus Jakarta Sans`, `Lexend`, `Merriweather`, `JetBrains Mono`, `VT323 / Press Start 2P`; chế độ `📖 Dễ đọc` và cỡ chữ `A / A+ / A++`.
- **Sao lưu & Phục hồi dữ liệu:** Xuất & nhập lại file `.json` (tự động bỏ qua bản ghi trùng lặp).
- **Phím tắt nhanh:** `T` (Hôm nay), `W` (Tuần), `M` (Tháng), `F` (Focus Mode), `Esc` (Đóng popup / tạm dừng).

## Cài đặt & Chạy trên máy
```bash
npm install
npm run dev
```

## Build & Triển khai Vercel
```bash
npm run build
```
Đảm bảo file khởi chạy là **`src/main.jsx`** (viết thường toàn bộ) để tránh lỗi phân biệt chữ hoa/thường trên máy chủ Linux của Vercel.
