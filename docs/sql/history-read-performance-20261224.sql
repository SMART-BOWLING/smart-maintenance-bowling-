create or replace function smb_private.profile_readable_centers(p_permission text)
returns text[]
language sql stable security definer
set search_path = ''
as $fn$
  select coalesce(array_agg(c.code), array[]::text[])
  from (select code from smb_private.bowling_centers union select 'STORE'::text) c
  where auth.uid() is not null
    and smb_private.has_profile(auth.uid())
    and smb_private.can_user(auth.uid(), c.code, p_permission)
$fn$;
revoke all on function smb_private.profile_readable_centers(text) from public, anon;
grant execute on function smb_private.profile_readable_centers(text) to authenticated;
alter policy profile_allow_select on public.lane_errors
using ((select smb_private.has_profile(auth.uid())) and bowling_center in (select unnest(smb_private.profile_readable_centers('lanes.read'))));
alter policy profile_limit_select on public.lane_errors
using (not (select smb_private.has_profile(auth.uid())) or bowling_center in (select unnest(smb_private.profile_readable_centers('lanes.read'))));
alter policy profile_allow_select on public.lane_frame_history
using ((select smb_private.has_profile(auth.uid())) and (bowling_center in (select unnest(smb_private.profile_readable_centers('frames.read'))) or bowling_center in (select unnest(smb_private.profile_readable_centers('lanes.analytics')))));
alter policy profile_limit_select on public.lane_frame_history
using (not (select smb_private.has_profile(auth.uid())) or bowling_center in (select unnest(smb_private.profile_readable_centers('frames.read'))) or bowling_center in (select unnest(smb_private.profile_readable_centers('lanes.analytics'))));
