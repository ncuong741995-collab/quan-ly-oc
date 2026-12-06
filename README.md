# Nhà Ốc

Ứng dụng quản lý khách hàng, đơn hàng, tồn kho và báo cáo cho cửa hàng ốc mượn hồn. Trợ lý dùng Gemini để tra cứu số liệu theo quyền của tài khoản đang đăng nhập.

## Chạy cục bộ

Dùng Node.js 24. Sao chép `.env.example` thành `.env.local`, điền URL Supabase, publishable key và Gemini API key. Chạy `npm ci`, rồi `npm run dev`.

Áp dụng migration bằng `npx supabase db push` sau khi liên kết đúng dự án. Tắt đăng ký công khai trong Supabase Auth. Để khởi tạo chủ shop, tạo một tài khoản Auth đã xác thực với địa chỉ nội bộ `<tên-tài-khoản>@accounts.nhaoc.invalid`, rồi thêm bản ghi `public.profiles` cùng UUID với `role = 'owner'` và `username` tương ứng. Chủ shop đăng nhập bằng tên tài khoản, sau đó dùng **Quản lý tài khoản** để thêm, khóa, mở khóa hoặc đặt lại mật khẩu cho nhân viên.

Đơn xác nhận trừ tồn kho trong cùng giao dịch lưu đơn. Đơn nháp giữ nguyên tồn kho đến khi được xác nhận. Khi hủy một đơn đã giữ hàng, tồn kho được cộng lại. Doanh thu tính theo thời điểm hoàn thành đơn, theo múi giờ Việt Nam.

## Kiểm thử và triển khai

Chạy `npm test`, `npm run typecheck` và `npm run build`. Để chạy trình duyệt, cài Chromium bằng `npx playwright install chromium` và chạy `node tests/shop.e2e.mjs` với các biến `TEST_BASE_URL`, `TEST_USERNAME`, `TEST_PASSWORD` và `TEST_RUN_ID` trên môi trường kiểm thử. Bài kiểm thử tạo bản ghi mang tiền tố `TEST`.

Vercel cần các biến Supabase công khai, cùng `GEMINI_API_KEY` và `SUPABASE_ADMIN_KEY` ở phía máy chủ. Dùng khóa Supabase service role làm `SUPABASE_ADMIN_KEY`. Đặt `DISCORD_WEBHOOK_URL` dưới dạng Secret để bật thông báo đơn mới và đơn hủy. Mỗi thông báo chứa mã đơn và tổng tiền.

Xem [hướng dẫn sao lưu](supabase/BACKUPS.md) để quản lý khóa giải mã và thử khôi phục.
