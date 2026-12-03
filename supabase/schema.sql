-- =====================================================
-- نظام تحصيل اشتراكات طلاب أكاديمية "ورتل" لتحفيظ القرآن الكريم
-- بإشراف الشيخ محمود إبراهيم
-- =====================================================

-- تفعيل إضافة UUID
create extension if not exists "pgcrypto";

-- 1. جدول الحلقات (Circles / Halaqat)
create table if not exists public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  teacher_name text not null default 'الشيخ محمود إبراهيم',
  schedule text,
  default_fee numeric(10,2) not null default 150,
  created_at timestamptz not null default now()
);

-- 2. جدول الطلاب (Students)
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  guardian_name text,
  circle_id uuid references public.circles(id) on delete set null,
  monthly_fee numeric(10,2) not null default 150,
  is_active boolean not null default true,
  notes text,
  joined_at date not null default current_date,
  created_at timestamptz not null default now()
);

-- 3. جدول الاشتراكات والتحصيل الشهري (Subscriptions / Payments)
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
create index if not exists idx_students_circle on public.students(circle_id);
create index if not exists idx_subscriptions_month on public.subscriptions(billing_month);
create index if not exists idx_subscriptions_student on public.subscriptions(student_id);

-- صلاحيات الوصول الأساسية لـ API (ضرورية للعمل مع Publishable / Anon Key)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.circles to anon, authenticated;
grant select, insert, update, delete on table public.students to anon, authenticated;
grant select, insert, update, delete on table public.subscriptions to anon, authenticated;

-- تفعيل Row Level Security (RLS)
alter table public.circles enable row level security;
alter table public.students enable row level security;
alter table public.subscriptions enable row level security;

-- سياسات وصول (يمكنك تخصيصها لاحقاً حسب نظام تسجيل الدخول في Supabase Auth)
drop policy if exists "Allow full access for authenticated or anon in setup" on public.circles;
create policy "Allow full access for authenticated or anon in setup" on public.circles
  for all using (true) with check (true);

drop policy if exists "Allow full access for authenticated or anon in setup" on public.students;
create policy "Allow full access for authenticated or anon in setup" on public.students
  for all using (true) with check (true);

drop policy if exists "Allow full access for authenticated or anon in setup" on public.subscriptions;
create policy "Allow full access for authenticated or anon in setup" on public.subscriptions
  for all using (true) with check (true);

-- بيانات مبدئية تجريبية لأكاديمية ورتل
insert into public.circles (name, teacher_name, schedule, default_fee)
values
  ('حلقة الفجر للإتقان', 'الشيخ محمود إبراهيم', 'بعد الفجر يومياً', 200),
  ('حلقة النور (المتوسطة)', 'الشيخ محمود إبراهيم', 'السبت والاثنين والأربعاء 4 عصراً', 150),
  ('حلقة البراعم (النشء)', 'الشيخ محمود إبراهيم', 'الأحد والثلاثاء والخميس 5 مساءً', 120)
on conflict do nothing;
