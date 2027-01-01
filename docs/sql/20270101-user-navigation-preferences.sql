create table public.user_navigation_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 last_page text check (last_page is null or last_page in ('game','settings','manuals','parts','stock','store','orders','equipment','shopping','balls','frames','lanes','instructions','tasks','all-tasks','videos','notebook','reserve','bowling-centers')),
 welcome_seen boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.user_navigation_preferences enable row level security;
revoke all on public.user_navigation_preferences from public, anon, authenticated;
grant select, insert, update on public.user_navigation_preferences to authenticated;
create policy own_navigation_select on public.user_navigation_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy own_navigation_insert on public.user_navigation_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_navigation_update on public.user_navigation_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
insert into public.user_navigation_preferences(user_id,welcome_seen) select id,true from auth.users on conflict(user_id) do nothing;