create extension if not exists btree_gist with schema extensions;
create table public.smb_billiard_bookings (
 id uuid primary key default gen_random_uuid(),
 source_row integer unique check(source_row is null or source_row>=2),
 date date not null,
 table_no smallint not null check(table_no between 1 and 12),
 start_min smallint not null check(start_min>=660 and start_min<1320 and start_min%15=0),
 end_min smallint not null check(end_min<=1320 and end_min>start_min and end_min%15=0),
 name text not null default '',
 phone text not null default '',
 comment text not null default '',
 status text not null default 'pending' check(status in ('pending','visited','missed')),
 deleted boolean not null default false,
 legacy_overlap boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint smb_billiard_no_overlap exclude using gist (date with =, table_no with =, int4range(start_min::integer,end_min::integer,'[)') with &&) where(not deleted and not legacy_overlap)
);
create index smb_billiard_date_idx on public.smb_billiard_bookings(date,table_no,start_min);
alter table public.smb_billiard_bookings enable row level security;
revoke all on public.smb_billiard_bookings from public,anon,authenticated;
grant select on public.smb_billiard_bookings to authenticated;
grant insert(date,table_no,start_min,end_min,name,phone,comment,status) on public.smb_billiard_bookings to authenticated;
grant update(date,table_no,start_min,end_min,name,phone,comment,status,deleted) on public.smb_billiard_bookings to authenticated;
create policy smb_billiard_owner_select on public.smb_billiard_bookings for select to authenticated using ((select exists(select 1 from public.smb_my_profile_row() p where p.personal and p.owner and p.enabled)));
create policy smb_billiard_owner_insert on public.smb_billiard_bookings for insert to authenticated with check ((select exists(select 1 from public.smb_my_profile_row() p where p.personal and p.owner and p.enabled)) and source_row is null and not deleted and not legacy_overlap);
create policy smb_billiard_owner_update on public.smb_billiard_bookings for update to authenticated using ((select exists(select 1 from public.smb_my_profile_row() p where p.personal and p.owner and p.enabled))) with check ((select exists(select 1 from public.smb_my_profile_row() p where p.personal and p.owner and p.enabled)));

create function smb_private.guard_billiard_booking() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if tg_op='INSERT' or (new.date,new.table_no,new.start_min,new.end_min,new.deleted) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.deleted) then
  if not new.deleted then
   if exists(select 1 from public.smb_billiard_bookings b where b.date=new.date and b.table_no=new.table_no and not b.deleted and b.id<>new.id and b.start_min<new.end_min and b.end_min>new.start_min) then
    raise exception using errcode='23P01',message='Стол уже забронирован на это время.';
   end if;
   new.legacy_overlap=false;
  end if;
 end if;
 new.updated_at=clock_timestamp();
 return new;
end $$;
revoke execute on function smb_private.guard_billiard_booking() from public,anon,authenticated;
create trigger smb_billiard_booking_guard before insert or update on public.smb_billiard_bookings for each row execute function smb_private.guard_billiard_booking();