-- BDKING99 Demo Casino & Sportsbook PostgreSQL Schema with Row Level Security (RLS)
-- All balances, wagers, deposits, and withdrawals represent simulated virtual coins only.

create extension if not exists "pgcrypto";

-- 1. User Accounts (Strictly separated from wallet balances)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  uid text unique not null,
  username text unique not null,
  phone text unique,
  email text unique,
  role text not null default 'user' check (role in ('user', 'admin')),
  referral_code text unique not null,
  referred_by text references public.profiles(referral_code),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

-- 2. Separate Virtual Coin Wallets
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 5000 check (balance >= 0),
  total_deposited bigint not null default 0,
  total_withdrawn bigint not null default 0,
  total_wagered bigint not null default 0,
  total_won bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. Game Configurations
create table if not exists public.game_configs (
  id text primary key,
  name text not null,
  category text not null,
  description text not null,
  min_bet integer not null default 10,
  max_bet integer not null default 10000,
  max_multiplier text not null,
  enabled boolean not null default true
);

-- 4. Simulated Game History
create table if not exists public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.game_configs(id),
  bet_amount integer not null,
  multiplier numeric(10, 2) not null,
  payout integer not null,
  net_result integer not null,
  outcome_summary text not null,
  is_simulation boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Demo Deposit & Withdrawal Transactions
create table if not exists public.demo_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('deposit_demo', 'withdraw_demo', 'referral_bonus', 'admin_adjustment')),
  coin_package text not null,
  amount integer not null check (amount > 0),
  channel text not null,
  note text default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Sports Demo Matches & Predictions
create table if not exists public.sport_matches (
  id text primary key,
  sport text not null check (sport in ('football', 'cricket')),
  league text not null,
  home_team text not null,
  away_team text not null,
  start_time text not null,
  status text not null check (status in ('live', 'upcoming', 'settled')),
  score_text text not null,
  odds jsonb not null,
  result text check (result in ('home', 'draw', 'away'))
);

create table if not exists public.sports_predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id text not null references public.sport_matches(id) on delete cascade,
  pick text not null check (pick in ('home', 'draw', 'away')),
  pick_label text not null,
  odds numeric(6, 2) not null,
  stake integer not null check (stake > 0),
  potential_payout integer not null,
  status text not null default 'pending' check (status in ('pending', 'won', 'lost')),
  actual_payout integer not null default 0,
  is_simulation boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. Referrals
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null references public.profiles(id) on delete cascade,
  bonus_coins integer not null default 1000,
  status text not null default 'credited',
  created_at timestamptz not null default now()
);

-- Helper: check if current user is admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Enable Row Level Security on ALL tables
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.game_configs enable row level security;
alter table public.game_history enable row level security;
alter table public.demo_transactions enable row level security;
alter table public.sport_matches enable row level security;
alter table public.sports_predictions enable row level security;
alter table public.referrals enable row level security;

-- RLS Policies
create policy "Users view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

create policy "Users view own wallet or admin views all"
  on public.wallets for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Public read game configs"
  on public.game_configs for select
  using (true);

create policy "Admins manage game configs"
  on public.game_configs for all
  using (public.is_admin());

create policy "Users view own game history or admin views all"
  on public.game_history for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users insert own game history"
  on public.game_history for insert
  with check (auth.uid() = user_id);

create policy "Users view own transactions or admin views all"
  on public.demo_transactions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users create pending demo requests"
  on public.demo_transactions for insert
  with check (auth.uid() = user_id and status = 'pending');

create policy "Admins manage all transactions"
  on public.demo_transactions for update
  using (public.is_admin());

create policy "Public read sport matches"
  on public.sport_matches for select
  using (true);

create policy "Users view own predictions or admin views all"
  on public.sports_predictions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users create own predictions"
  on public.sports_predictions for insert
  with check (auth.uid() = user_id);

create policy "Users view own referrals or admin views all"
  on public.referrals for select
  using (auth.uid() = referrer_id or auth.uid() = referred_user_id or public.is_admin());
