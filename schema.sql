-- ============================================================
-- Novčanik — Database Schema
-- ============================================================
-- This file documents the full database structure and Row Level
-- Security policies. It proves that no one — including the app
-- author — has access to another user's data. Every query is
-- enforced at the database level via RLS.
-- ============================================================

-- ------------------------------------------------------------
-- CATEGORIES
-- User-defined income/expense categories with drag-and-drop order
-- ------------------------------------------------------------
CREATE TABLE public.categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  type       text NOT NULL CHECK (type IN ('income', 'expense')),
  icon       text,
  color      text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categories: korisnik vidi samo svoje"
  ON public.categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "categories: korisnik unosi svoje"
  ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "categories: korisnik mijenja svoje"
  ON public.categories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "categories: korisnik briše svoje"
  ON public.categories FOR DELETE USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- TRANSACTIONS
-- Every financial transaction tied to a category
-- ------------------------------------------------------------
CREATE TABLE public.transactions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date         date NOT NULL,
  amount       numeric(12,2) NOT NULL,
  type         text NOT NULL CHECK (type IN ('income', 'expense')),
  category_id  uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  note         text,
  account_name text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transactions: korisnik vidi samo svoje"
  ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "transactions: korisnik unosi svoje"
  ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "transactions: korisnik mijenja svoje"
  ON public.transactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "transactions: korisnik briše svoje"
  ON public.transactions FOR DELETE USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- SETTINGS
-- Per-user app settings (theme, currency, display name)
-- Note: id = auth.users.id (1-to-1 relationship)
-- ------------------------------------------------------------
CREATE TABLE public.settings (
  id                         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme                      text NOT NULL DEFAULT 'light',
  currency                   text NOT NULL DEFAULT 'RSD',
  onboarding_completed       boolean NOT NULL DEFAULT false,
  full_name                  text,
  -- Prenos salda: kad je uključen, Dashboard balans i (opciono) Budžet
  -- uračunavaju kumulativni saldo od carry_over_start_date nadalje.
  carry_over_enabled         boolean NOT NULL DEFAULT false,
  carry_over_affects_budget  boolean NOT NULL DEFAULT false,
  carry_over_start_date      date
);

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "settings: korisnik vidi samo svoje"
  ON public.settings FOR SELECT USING (auth.uid() = id);
CREATE POLICY "settings: korisnik unosi svoje"
  ON public.settings FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "settings: korisnik mijenja svoje"
  ON public.settings FOR UPDATE USING (auth.uid() = id);

-- ------------------------------------------------------------
-- BUDGET SETTINGS
-- Monthly budget allocation percentages and income override
-- ------------------------------------------------------------
CREATE TABLE public.budget_settings (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  income_override numeric(12,2),
  bills_pct       integer NOT NULL DEFAULT 50,
  spending_pct    integer NOT NULL DEFAULT 20,
  investing_pct   integer NOT NULL DEFAULT 20,
  giving_pct      integer NOT NULL DEFAULT 10
);

ALTER TABLE public.budget_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own budget settings"
  ON public.budget_settings FOR ALL USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- FIXED COSTS
-- Recurring monthly expenses (rent, utilities, subscriptions)
-- ------------------------------------------------------------
CREATE TABLE public.fixed_costs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  amount     numeric(12,2) NOT NULL,
  notes      text,
  -- Koja budžetska kofa nosi ovaj trošak. 'bills' (default) se oduzima iz
  -- zajedničkog preostalog budžeta; ostale kategorije se prikazuju kao već
  -- rezervisan iznos unutar svog slajdera (npr. kreditna rata pod 'investing').
  category   text NOT NULL DEFAULT 'bills' CHECK (category IN ('bills', 'spending', 'investing', 'giving')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fixed_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own fixed costs"
  ON public.fixed_costs FOR ALL USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- BUDGET RULES
-- Custom allocation rules linking percentages to categories
-- ------------------------------------------------------------
CREATE TABLE public.budget_rules (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         text NOT NULL,
  percentage   integer NOT NULL,
  category_ids uuid[] NOT NULL DEFAULT '{}',
  created_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.budget_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "budget_rules: korisnik vidi samo svoje"
  ON public.budget_rules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "budget_rules: korisnik unosi svoje"
  ON public.budget_rules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "budget_rules: korisnik mijenja svoje"
  ON public.budget_rules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "budget_rules: korisnik briše svoje"
  ON public.budget_rules FOR DELETE USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- BANK IMPORT
-- Per-account feature; see migrations/2026-12-23_bank_import.sql
-- ------------------------------------------------------------
create table public.bank_import_access (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.bank_import_items (
  user_id        uuid not null references auth.users(id) on delete cascade,
  fingerprint    text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  booked_on      date not null,
  status         text not null check (status in ('imported', 'removed')),
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at     timestamptz not null default now(),
  primary key (user_id, fingerprint)
);
create index bank_import_items_transaction_id_idx on public.bank_import_items (transaction_id);

create table public.bank_category_memory (
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in ('income', 'expense')),
  bank_name   text not null check (char_length(bank_name) <= 500),
  bank_note   text not null check (char_length(bank_note) <= 500),
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, type, bank_name, bank_note, category_id)
);
create index bank_category_memory_category_id_idx on public.bank_category_memory (category_id);

alter table public.bank_import_access enable row level security;
alter table public.bank_import_items enable row level security;
alter table public.bank_category_memory enable row level security;

create policy "bank_import_access: select own" on public.bank_import_access
  for select to authenticated using (auth.uid() = user_id);
create policy "bank_import_items: select own" on public.bank_import_items
  for select to authenticated using (auth.uid() = user_id);
create policy "bank_import_items: insert own" on public.bank_import_items
  for insert to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.bank_import_access a where a.user_id = auth.uid()));
create policy "bank_category_memory: select own" on public.bank_category_memory
  for select to authenticated using (auth.uid() = user_id);
create policy "bank_category_memory: insert own" on public.bank_category_memory
  for insert to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.bank_import_access a where a.user_id = auth.uid()));

revoke all on public.bank_import_access, public.bank_import_items, public.bank_category_memory from anon, authenticated;
grant select on public.bank_import_access to authenticated;
grant select, insert on public.bank_import_items, public.bank_category_memory to authenticated;

-- Runs with the caller's rights, so row level security still applies.
-- A line that was already handled breaks the primary key and rolls the whole
-- import back, which makes a double click or a second tab harmless.
create function public.import_bank_transactions(p_rows jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user  uuid := auth.uid();
  v_count integer;
begin
  if not exists (select 1 from bank_import_access a where a.user_id = v_user) then
    raise exception 'bank import is not enabled for this account' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 2000 then
    raise exception 'expected 1 to 2000 rows' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_rows) as r(status text, type text, amount numeric, category_id uuid)
    left join categories c on c.id = r.category_id and c.user_id = v_user and c.type = r.type
    where r.status is null
       or r.status not in ('imported', 'removed')
       or (r.status = 'imported' and (c.id is null or r.amount is null or r.amount <= 0))
  ) then
    raise exception 'invalid row' using errcode = '22023';
  end if;

  with input as materialized (
    select gen_random_uuid() as tx_id, r.*
    from jsonb_to_recordset(p_rows) as r(
      status text, fingerprint text, date date, amount numeric, type text,
      note text, bank_name text, bank_note text, category_id uuid)
  ), new_transactions as (
    insert into transactions (id, user_id, date, amount, type, category_id, note)
    select tx_id, v_user, date, amount, type, category_id, nullif(btrim(note), '')
    from input where status = 'imported'
    returning id
  ), new_items as (
    insert into bank_import_items (user_id, fingerprint, booked_on, status, transaction_id)
    select v_user, fingerprint, date, status, case when status = 'imported' then tx_id end
    from input
  ), new_memory as (
    insert into bank_category_memory (user_id, type, bank_name, bank_note, category_id)
    select distinct v_user, type, bank_name, bank_note, category_id
    from input where status = 'imported'
    on conflict do nothing
  )
  select count(*) into v_count from new_transactions;

  return v_count;
end;
$$;

revoke all on function public.import_bank_transactions(jsonb) from public, anon;
grant execute on function public.import_bank_transactions(jsonb) to authenticated;
