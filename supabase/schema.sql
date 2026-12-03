-- =====================================================
-- نظام تحصيل اشتراكات طلاب أكاديمية "ورتل" لتحفيظ القرآن الكريم
-- بإشراف الشيخ محمود إبراهيم
-- =====================================================

-- تفعيل إضافة UUID
create extension if not exists "pgcrypto";

-- 1. جدول الطلاب (Students)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  guardian_name text,
  monthly_fee numeric(10,2) not null default 150,
  is_active boolean not null default true,
  notes text,
  joined_at date not null default current_date,
  created_at timestamptz not null default now()
);

-- 2. جدول الاشتراكات والتحصيل الشهري (Subscriptions / Payments)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  billing_month text not null, -- بصيغة YYYY-MM مثل 2026-12
  amount_due numeric(10,2) not null,
  amount_paid numeric(10,2) not null default 0,
  status text not null check (status in ('paid', 'partial', 'unpaid')) default 'paid',
  payment_method text not null check (payment_method in ('cash', 'vodafone_cash', 'instapay', 'bank_transfer')) default 'cash',
  receipt_number text not null,
  paid_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),
  unique(student_id, billing_month)
);

-- فهارس لتسريع البحث والتحصيل
create index if not exists idx_students_name on public.students using gin (to_tsvector('simple', full_name));
create index if not exists idx_subscriptions_month on public.subscriptions(billing_month);
create index if not exists idx_subscriptions_student on public.subscriptions(student_id);

-- صلاحيات الوصول الأساسية لـ API (ضرورية للعمل مع Publishable / Anon Key)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.students to anon, authenticated;
grant select, insert, update, delete on table public.subscriptions to anon, authenticated;

-- تفعيل Row Level Security (RLS)
alter table public.students enable row level security;
alter table public.subscriptions enable row level security;

-- سياسات وصول
drop policy if exists "Allow full access for authenticated or anon in setup" on public.students;
create policy "Allow full access for authenticated or anon in setup" on public.students
  for all using (true) with check (true);

drop policy if exists "Allow full access for authenticated or anon in setup" on public.subscriptions;
create policy "Allow full access for authenticated or anon in setup" on public.subscriptions
  for all using (true) with check (true);
