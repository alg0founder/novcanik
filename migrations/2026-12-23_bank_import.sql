-- ============================================================
-- Bank import (C24 CSV), enabled per account
-- ============================================================
-- Additive only: no existing table or row is changed.
--
-- bank_import_access        which accounts see the feature. Users can read
--                           their own row; only the SQL editor can add one.
-- bank_import_items         bank lines already handled (imported or
--                           removed), so they never show up again. Holds a
--                           hash of the line, never the IBAN.
-- bank_category_memory      categories chosen earlier per bank note.
-- import_bank_transactions  writes all three in one transaction.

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
