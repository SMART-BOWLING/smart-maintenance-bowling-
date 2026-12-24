alter table public.lane_frame_history drop constraint lane_frame_history_entry_kind_check,add constraint lane_frame_history_entry_kind_check check (entry_kind in ('daily','monthly','daily_total'));
alter table public.lane_frame_history drop constraint lane_frame_history_check,add constraint lane_frame_history_check check (entry_kind='daily' or cardinality(lane_values)=1);
create table smb_private.frame_history_backup_20261224 as select * from public.lane_frame_history where bowling_center='LUCKY STRIKE KH';
revoke all on smb_private.frame_history_backup_20261224 from public,anon,authenticated;
create table smb_private.lane_errors_backup_20261224 as select * from public.lane_errors where bowling_center='LUCKY STRIKE KH' and entry_kind='monthly';
revoke all on smb_private.lane_errors_backup_20261224 from public,anon,authenticated;