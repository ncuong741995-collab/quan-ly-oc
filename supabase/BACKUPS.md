# Sao lưu và khôi phục dữ liệu cửa hàng

GitHub Actions chạy lịch hằng ngày lúc 03:17 giờ Việt Nam trên nhánh mặc định. Thời điểm chạy thực tế phụ thuộc hàng đợi GitHub. Workflow xuất dữ liệu và giá trị sequence của schema `public`, mã hóa trực tiếp bằng age rồi lưu artifact tối đa 30 ngày. Migration trong Git lưu cấu trúc bảng và quyền truy cập. Supabase Auth và tệp Storage cần phương án sao lưu riêng.

## Thiết lập lần đầu

1. Trên máy của chủ shop, chạy `age-keygen -o shop-backup.key`, sau đó chạy `age-keygen -y shop-backup.key` để lấy khóa công khai bắt đầu bằng `age1`. Giữ tệp khóa riêng trong kho mật khẩu hoặc bản sao ngoại tuyến.
2. Trong GitHub → Settings → Secrets and variables → Actions, tạo **secret** `SUPABASE_BACKUP_DATABASE_URL` bằng chuỗi kết nối PostgreSQL hỗ trợ SSL và có quyền đọc đầy đủ dữ liệu qua RLS. Supabase cung cấp chuỗi **Session pooler** tương thích IPv4 trong mục Connect. Mã hóa URL các ký tự đặc biệt của mật khẩu.
3. Tạo **variable** `BACKUP_AGE_RECIPIENT` với khóa công khai. Đặt **variable** `BACKUP_POSTGRES_MAJOR` bằng phiên bản PostgreSQL chính của dự án nếu khác 17.
4. Mở Actions → **Sao lưu Supabase** → **Run workflow**. Tải artifact của lần chạy thành công, giải nén tệp `shop.dump.age` và thử khôi phục. Kiểm tra lịch chạy trong tab Actions, đặc biệt với repository công khai sau thời gian dài không hoạt động.

## Khôi phục thử trên dự án Supabase trống

Chuẩn bị dự án đích dùng cùng phiên bản PostgreSQL. Khôi phục tài khoản Supabase Auth với **đúng UUID** mà bảng `profiles.id` tham chiếu. Áp dụng các migration của phiên bản ứng dụng tại thời điểm sao lưu vào dự án đích và giữ các bảng nghiệp vụ rỗng.

Trong Bash trên máy bảo mật, đặt `RESTORE_DATABASE_URL` trỏ tới dự án đích. Dùng bộ PostgreSQL client cùng phiên bản với workflow và chạy:

```bash
set -euo pipefail
umask 077
age --decrypt --identity shop-backup.key --output shop.dump shop.dump.age
pg_restore --list shop.dump
pg_restore --data-only --no-owner --no-privileges --single-transaction \
  --dbname="$RESTORE_DATABASE_URL" shop.dump
psql --dbname="$RESTORE_DATABASE_URL" --command \
  'select count(*) as so_don, sum(total_amount) filter (where status = '\''completed'\'') as doanh_thu from public.orders;'
```

Đối chiếu số đơn và doanh thu với kỳ sao lưu, đăng nhập bằng tài khoản chủ shop để kiểm tra lịch sử đơn và tồn kho, rồi xóa bản giải mã `shop.dump` khỏi máy theo quy trình lưu giữ dữ liệu của cửa hàng. Khi đổi khóa age, giữ khóa riêng cũ đến khi mọi bản sao dùng khóa đó đã hết hạn.
