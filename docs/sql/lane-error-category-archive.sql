create table smb_private.lane_errors_backup_20261224_types as select * from public.lane_errors where bowling_center='LUCKY STRIKE KH';
revoke all on smb_private.lane_errors_backup_20261224_types from public,anon,authenticated;
create table public.lane_error_category_archive(
 bowling_center text not null references smb_private.bowling_centers(code),
 period date not null check(extract(day from period)=1),
 lane_number integer not null check(lane_number between 1 and 64),
 error_type_id uuid not null,
 error_count integer not null check(error_count>0),
 source_method text not null check(source_method in ('reported','difference')),
 source_sheet text not null,
 source_sheet_id bigint not null,
 source_row integer not null check(source_row>0),
 primary key(bowling_center,period,lane_number,error_type_id,source_method),
 foreign key(bowling_center,error_type_id) references public.lane_error_types(bowling_center,type_id)
);
alter table public.lane_error_category_archive enable row level security;
revoke all on public.lane_error_category_archive from public,anon,authenticated;
grant select on public.lane_error_category_archive to authenticated;
create policy lane_error_category_archive_read on public.lane_error_category_archive for select to authenticated using (smb_private.can_user((select auth.uid()),bowling_center,'lanes.analytics') and smb_private.center_not_disabled(bowling_center));