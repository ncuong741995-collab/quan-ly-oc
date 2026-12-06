# Hướng Dẫn Xây Dựng Web App Quản Lý Kinh Doanh Ốc Mượn Hồn

> **Tech Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Supabase + Gemini API + Vercel  
> **Đối tượng:** Doanh nghiệp nhỏ bán ốc mượn hồn  
> **Mục tiêu:** Thay thế Excel → Quản lý khách hàng + đơn hàng + báo cáo + chatbot thông minh

---

## Mục Lục

1. [Tổng Quan Dự Án](#1-tổng-quan-dự-án)
2. [Kiến Trúc Hệ Thống](#2-kiến-trúc-hệ-thống)
3. [Database Schema (Supabase)](#3-database-schema-supabase)
4. [Cấu Trúc Thư Mục Dự Án](#4-cấu-trúc-thư-mục-dự-án)
5. [Thiết Lập Dự Án Từ Đầu](#5-thiết-lập-dự-án-từ-đầu)
6. [Giai Đoạn 1 – MVP (Ưu tiên cao nhất)](#6-giai-đoạn-1--mvp)
7. [Giai Đoạn 2 – Vận Hành Tốt](#7-giai-đoạn-2--vận-hành-tốt)
8. [Giai Đoạn 3 – Chatbot Gemini + Chăm Sóc Khách](#8-giai-đoạn-3--chatbot-gemini--chăm-sóc-khách)
9. [Giai Đoạn 4 – Hoàn Thiện](#9-giai-đoạn-4--hoàn-thiện)
10. [Deploy Lên Vercel](#10-deploy-lên-vercel)
11. [Best Practices & Lưu Ý Quan Trọng](#11-best-practices--lưu-ý-quan-trọng)
12. [Checklist Hoàn Thành](#12-checklist-hoàn-thành)

---

## 1. Tổng Quan Dự Án

### Mục tiêu chính
- Quản lý **Khách hàng** (CRM) có lịch sử mua hàng + tổng tiền đã mua
- Quản lý **Đơn hàng** (OMS) với đầy đủ trạng thái
- Quản lý **Sản phẩm & Tồn kho** cơ bản
- **Báo cáo** ngày / tuần / tháng
- **Chatbot** dùng Gemini để tra cứu dữ liệu và tạo báo cáo nhanh

### Đối tượng sử dụng
- Chủ shop (bạn) – sử dụng chính
- Có thể mở rộng cho 1–2 nhân viên sau này

### Nguyên tắc thiết kế
- Ưu tiên **mobile-first** (vì hay xem trên điện thoại)
- Giao diện sạch, thao tác nhanh
- Database thiết kế mở (dễ thêm tính năng sau)
- Bảo mật ngay từ đầu (Row Level Security)

---

## 2. Kiến Trúc Hệ Thống

```
┌─────────────────────┐
│   Next.js (Vercel)  │  ← Frontend + API Routes / Server Actions
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│     Supabase        │
│  - Auth             │
│  - PostgreSQL       │
│  - Row Level Security│
│  - Realtime (optional)│
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Gemini API        │  ← Chatbot (Function Calling)
└─────────────────────┘
```

**Lý do chọn stack này:**
- Next.js + Vercel: Deploy cực nhanh, hỗ trợ Server Actions tốt
- Supabase: Auth + Database + Realtime trong một, miễn phí đủ dùng
- Gemini: Giá rẻ, hỗ trợ function calling tốt, tiếng Việt ổn

---

## 3. Database Schema (Supabase)

### 3.1. Bảng `profiles` (liên kết với auth.users)

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz default now()
);
```

### 3.2. Bảng `customers`

```sql
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  notes text,
  tags text[] default '{}',                    -- VIP, Hay mua size lớn...
  source text,                                 -- Facebook, Zalo, TikTok...
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index quan trọng
create index idx_customers_phone on public.customers (phone);
create index idx_customers_name on public.customers using gin (to_tsvector('simple', name));
```

### 3.3. Bảng `products`

```sql
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,                          -- Ví dụ: Ốc mượn hồn size M
  size text,                                   -- S, M, L, XL...
  price numeric(12,0) not null,                -- Giá bán
  cost numeric(12,0),                          -- Giá vốn (tùy chọn)
  stock integer default 0,
  min_stock integer default 5,                 -- Cảnh báo khi dưới mức này
  image_url text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### 3.4. Bảng `orders`

```sql
create type order_status as enum (
  'draft',           -- Nháp
  'confirmed',       -- Đã xác nhận
  'preparing',       -- Đang chuẩn bị
  'shipping',        -- Đang giao
  'completed',       -- Hoàn thành
  'cancelled'        -- Hủy
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,             -- OM-0612-001
  customer_id uuid references public.customers(id) on delete set null,
  status order_status default 'confirmed',
  total_amount numeric(12,0) not null default 0,
  payment_method text,                         -- cash, transfer, cod
  source text,                                 -- Nguồn đơn
  notes text,
  cancel_reason text,                          -- Bắt buộc khi hủy
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  completed_at timestamptz
);

create index idx_orders_customer on public.orders (customer_id);
create index idx_orders_status on public.orders (status);
create index idx_orders_created_at on public.orders (created_at desc);
```

### 3.5. Bảng `order_items`

```sql
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,                  -- Lưu tên tại thời điểm bán
  product_size text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,0) not null,           -- Giá tại thời điểm bán
  total_price numeric(12,0) not null
);
```

### 3.6. View quan trọng: Thống kê khách hàng

```sql
create or replace view public.customer_stats as
select 
  c.id,
  c.name,
  c.phone,
  c.address,
  c.tags,
  c.source,
  c.created_at,
  count(o.id) filter (where o.status = 'completed') as order_count,
  coalesce(sum(o.total_amount) filter (where o.status = 'completed'), 0) as total_spent,
  max(o.created_at) filter (where o.status = 'completed') as last_order_at
from public.customers c
left join public.orders o on o.customer_id = c.id
group by c.id;
```

### 3.7. Function tạo mã đơn hàng tự động

```sql
create or replace function generate_order_code()
returns text as $$
declare
  today text := to_char(now(), 'DDMM');
  seq integer;
begin
  select count(*) + 1 into seq
  from public.orders
  where created_at::date = current_date;
  
  return 'OM-' || today || '-' || lpad(seq::text, 3, '0');
end;
$$ language plpgsql;
```

### 3.8. Row Level Security (RLS) – Nên bật ngay

```sql
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Policy đơn giản (vì hiện tại chỉ 1 người dùng)
create policy "Allow all for authenticated users" on public.customers
  for all using (auth.role() = 'authenticated');

-- Làm tương tự cho các bảng còn lại
```

> **Lưu ý:** Khi có thêm nhân viên sau này, chỉ cần chỉnh policy theo `auth.uid()`.

---

## 4. Cấu Trúc Thư Mục Dự Án

```
oc-muon-hon-app/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                 # Sidebar + Header
│   │   ├── page.tsx                   # Dashboard
│   │   ├── customers/
│   │   │   ├── page.tsx               # Danh sách khách
│   │   │   ├── [id]/page.tsx          # Chi tiết khách + lịch sử mua
│   │   │   └── new/page.tsx
│   │   ├── orders/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/page.tsx
│   │   │   └── new/page.tsx
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── reports/page.tsx
│   │   └── chat/page.tsx              # Chatbot
│   ├── api/
│   │   └── chat/route.ts              # API gọi Gemini
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/                            # shadcn components
│   ├── customers/
│   ├── orders/
│   ├── products/
│   ├── reports/
│   ├── chat/
│   └── shared/
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── gemini.ts
│   ├── utils.ts
│   └── types.ts
├── hooks/
├── .env.local
└── package.json
```

---

## 5. Thiết Lập Dự Án Từ Đầu

### Bước 1: Tạo project Next.js

```bash
npx create-next-app@latest oc-muon-hon-app --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"
cd oc-muon-hon-app
```

### Bước 2: Cài đặt thư viện cần thiết

```bash
# UI
npx shadcn@latest init
npx shadcn@latest add button input table card dialog dropdown-menu select badge tabs toast avatar sheet separator

# Supabase
npm install @supabase/supabase-js @supabase/ssr

# Khác
npm install date-fns recharts lucide-react zod react-hook-form @hookform/resolvers
npm install @google/generative-ai          # Gemini
```

### Bước 3: Tạo project trên Supabase

1. Vào [supabase.com](https://supabase.com) → New Project
2. Lấy `Project URL` và `anon public key`
3. Vào SQL Editor → chạy toàn bộ schema ở mục 3

### Bước 4: Cấu hình biến môi trường

Tạo file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

### Bước 5: Tạo Supabase client

**`lib/supabase/client.ts`** (dùng ở Client Components):

```ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**`lib/supabase/server.ts`** (dùng ở Server Components / Server Actions):

```ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

---

## 6. Giai Đoạn 1 – MVP

### 6.1. Auth (Đăng nhập)

- Dùng Supabase Auth (Email/Password là đủ)
- Tạo trang `/login`
- Bảo vệ toàn bộ route `(dashboard)` bằng middleware

**Middleware gợi ý (`middleware.ts`):**

```ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (!user && !request.nextUrl.pathname.startsWith('/login')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && request.nextUrl.pathname.startsWith('/login')) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

### 6.2. Quản lý Khách hàng

**Trang danh sách (`/customers`):**
- Table: Tên, SĐT, Tổng tiền đã mua, Số đơn, Ngày mua gần nhất
- Tìm kiếm theo tên / SĐT
- Nút “Thêm khách hàng”

**Trang chi tiết (`/customers/[id]`) – Rất quan trọng:**
- Thông tin khách
- **Tổng tiền đã mua** + **Số đơn đã mua**
- Bảng lịch sử đơn hàng (ngày, mã đơn, tổng tiền, trạng thái)
- Nút “Tạo đơn hàng mới” cho khách này

> Dùng view `customer_stats` để lấy tổng tiền và số đơn cho nhanh.

### 6.3. Quản lý Sản phẩm

- CRUD cơ bản
- Hiển thị tồn kho
- Cảnh báo màu đỏ khi `stock <= min_stock`

### 6.4. Quản lý Đơn hàng

**Tạo đơn hàng (`/orders/new`):**
1. Chọn khách hàng (có tìm kiếm)
2. Thêm sản phẩm + số lượng
3. Hệ thống tự tính tổng tiền
4. Chọn phương thức thanh toán + ghi chú
5. Lưu → tự tạo `order_code`

**Danh sách đơn hàng:**
- Lọc theo trạng thái, khoảng ngày
- Đổi trạng thái nhanh (dropdown)
- Khi chuyển sang `cancelled` → bắt buộc nhập lý do

### 6.5. Dashboard

Hiển thị:
- Doanh thu hôm nay
- Số đơn hôm nay
- Số đơn đang chờ xử lý
- Top 5 khách hàng mua nhiều (tháng này)

---

## 7. Giai Đoạn 2 – Vận Hành Tốt

### Cần bổ sung:

1. **Nguồn đơn hàng** (Facebook, Zalo, TikTok, Trực tiếp, Khác)
2. **Lý do hủy đơn** (bắt buộc)
3. **Báo cáo**:
   - Doanh thu theo ngày / tuần / tháng
   - Sản phẩm bán chạy
   - Top khách hàng
4. **Biểu đồ** (dùng Recharts)
5. **Xuất Excel** (dùng thư viện `xlsx` hoặc `exceljs`)
6. **Tối ưu mobile** (test kỹ trên điện thoại)
7. **Tìm kiếm nâng cao**

---

## 8. Giai Đoạn 3 – Chatbot Gemini + Chăm Sóc Khách

### 8.1. Tích hợp Gemini

**`lib/gemini.ts`:**

```ts
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export const model = genAI.getGenerativeModel({
  model: 'gemini-2.0-flash',          // hoặc gemini-1.5-flash / pro
  tools: [/* function declarations */]
})
```

### 8.2. Function Calling (Quan trọng)

Định nghĩa các function để Gemini gọi:

- `get_revenue({ from_date, to_date })`
- `get_orders({ status, from_date, to_date, customer_id })`
- `get_customer_detail({ customer_id or phone or name })`
- `get_top_customers({ limit, from_date, to_date })`
- `get_low_stock_products()`

Flow:
1. User hỏi → gửi lên Gemini kèm danh sách tools
2. Gemini trả về function call
3. Backend thực thi function (query Supabase)
4. Gửi kết quả lại cho Gemini
5. Gemini trả lời bằng tiếng Việt tự nhiên

### 8.3. Giao diện Chat

- Trang `/chat`
- Lưu lịch sử chat theo session (có thể lưu vào Supabase sau)
- Hỗ trợ markdown trong câu trả lời (bảng, in đậm…)

### 8.4. Chăm sóc khách hàng

- Trang hoặc filter: “Khách lâu không mua” (ví dụ > 30 ngày)
- Cho phép gắn tag nhanh
- Ghi chú chăm sóc (đã nhắn Zalo, hẹn gọi lại…)

---

## 9. Giai Đoạn 4 – Hoàn Thiện

- Realtime (Supabase Realtime) khi có đơn mới
- Thông báo Telegram khi có đơn mới / đơn hủy
- PWA (có thể cài như app)
- Tối ưu tốc độ (React Server Components triệt để)
- Phân quyền cơ bản (nếu có nhân viên)
- Sao lưu dữ liệu định kỳ
- Tinh chỉnh chatbot cho chính xác hơn

---

## 10. Deploy Lên Vercel

1. Đẩy code lên GitHub
2. Vào [vercel.com](https://vercel.com) → Import project
3. Thêm Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
4. Deploy

> Nên dùng Vercel Pro nếu sau này cần cron job hoặc bảo mật cao hơn.

---

## 11. Best Practices & Lưu Ý Quan Trọng

### Database
- Luôn lưu **giá tại thời điểm bán** vào `order_items` (không lấy giá hiện tại của sản phẩm)
- Dùng `order_code` dễ đọc thay vì chỉ dùng UUID
- Tính `total_spent` và `order_count` bằng View hoặc Trigger, tránh tính ở frontend

### Bảo mật
- Bật RLS ngay từ đầu
- Không bao giờ expose `service_role` key ra client
- Gemini API Key chỉ dùng ở server (API Route / Server Action)

### Trải nghiệm người dùng
- Ưu tiên thao tác bằng một tay trên mobile
- Tạo đơn hàng phải thật nhanh (dưới 30–40 giây)
- Mọi danh sách đều phải có tìm kiếm + lọc

### Chatbot
- Chỉ cho chatbot **đọc dữ liệu + tạo báo cáo**
- Hạn chế để chatbot tự ý tạo/sửa/xóa dữ liệu (dễ sai)
- Luôn xác nhận lại với user nếu thao tác ghi dữ liệu

---

## 12. Checklist Hoàn Thành

### Giai đoạn 1 – MVP
- [ ] Auth hoạt động
- [ ] CRUD Khách hàng
- [ ] Trang chi tiết khách có lịch sử mua + tổng tiền
- [ ] CRUD Sản phẩm + tồn kho
- [ ] Tạo và quản lý đơn hàng
- [ ] Đổi trạng thái đơn hàng
- [ ] Dashboard cơ bản
- [ ] Deploy lên Vercel và dùng thật

### Giai đoạn 2
- [ ] Nguồn đơn hàng
- [ ] Lý do hủy đơn
- [ ] Báo cáo ngày/tuần/tháng
- [ ] Biểu đồ
- [ ] Xuất Excel
- [ ] Mobile tối ưu

### Giai đoạn 3
- [ ] Chatbot Gemini hoạt động
- [ ] Function calling chính xác
- [ ] Khách lâu không mua
- [ ] Tag khách hàng
- [ ] Ghi chú chăm sóc

### Giai đoạn 4
- [ ] Realtime
- [ ] Thông báo
- [ ] PWA
- [ ] Tối ưu hiệu năng
- [ ] Sao lưu dữ liệu

---

## Kết Luận

Làm đúng theo thứ tự 4 giai đoạn sẽ giúp bạn:
1. Nhanh chóng bỏ Excel
2. Có hệ thống ổn định để dùng lâu dài
3. Có chatbot hỗ trợ đắc lực
4. Sẵn sàng mở rộng khi cần

**Bắt đầu từ Giai đoạn 1 và dùng thật ít nhất 7–10 ngày** trước khi làm tiếp các giai đoạn sau. Đây là cách làm hiệu quả nhất.

Chúc bạn xây dựng thành công!

---

*File hướng dẫn này được tạo dựa trên phân tích chuyên sâu CRM + OMS dành cho mô hình bán ốc mượn hồn.*
