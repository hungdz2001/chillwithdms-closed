# Farewell Counter Design

## Goal

Thay hiệu ứng thả lời chào cũ bằng hiệu ứng nhẹ, đẹp hơn và hiển thị tổng số lần mọi người đã nhấn lời chào trên toàn bộ website.

## Experience

Nút "Thả lời chào cuối" sẽ tạo một cụm hiệu ứng bay lên từ phần hero: thẻ lời chào nhỏ, vệt sáng, vòng sáng lan ra và dòng xác nhận nếu có số thứ tự. Khi bộ đếm kết nối được backend, người dùng thấy "Tổng lời chào đã gửi" và số tổng định dạng kiểu Việt Nam. Nếu backend chưa sẵn sàng hoặc mất mạng, trang vẫn chạy bình thường và báo trạng thái chờ kết nối.

## Architecture

GitHub Pages tiếp tục host trang tĩnh. Bộ đếm dùng Cloudflare Worker + D1 vì cần lưu tổng lượt nhấn từ tất cả người truy cập. Frontend gọi `GET /count` khi mở trang và `POST /count` khi nhấn nút, còn Worker giữ một hàng `farewell_clicks` trong bảng `counters`.

## Error Handling

Frontend không làm hỏng trải nghiệm nếu API lỗi. Nút vẫn tạo hiệu ứng cục bộ, trạng thái counter chuyển sang "Đang chờ kết nối bộ đếm", và lần nhấn sau sẽ thử lại. Worker trả JSON ổn định cho lỗi phương thức, lỗi route và lỗi D1.

## Testing

Test contract kiểm tra HTML có counter, CSS có lớp hiệu ứng mới, helper JS tạo dữ liệu hiệu ứng có giới hạn và định dạng số đúng. Worker có test bằng D1 giả lập cho `GET /count`, `POST /count`, CORS và route lỗi.
