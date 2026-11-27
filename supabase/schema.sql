-- One budget per user per month
create table budgets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month   date not null,              -- always the 1st of the month, e.g. 2026-11-01
  amount  numeric(12,2) not null check (amount >= 0),
  primary key (user_id, month)
);

create table transactions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount     numeric(12,2) not null check (amount > 0),
  category   text not null default 'Other',
  note       text,
  date       date not null default current_date,   -- editable, so late entry works
  created_at timestamptz not null default now()
);

create index transactions_user_date_idx on transactions (user_id, date);

-- Security: users can only touch their own rows
alter table budgets      enable row level security;
alter table transactions enable row level security;

create policy "own budgets"      on budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own transactions" on transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);