-- Keep all SELECT policy predicates and existing RLS; materialize allowed IDs once per statement.
alter policy schemes_read_by_role on public.schemes using (manual_id = any(array(select m.manual_id from public.manuals m)));
alter policy profile_limit_select on public.schemes using ((not smb_private.has_profile((select auth.uid()))) or manual_id = any(array(select m.manual_id from public.manuals m where smb_private.can_user((select auth.uid()),m.bowling_center,'manuals.read'))));
alter policy profile_allow_select on public.schemes using (smb_private.has_profile((select auth.uid())) and manual_id = any(array(select m.manual_id from public.manuals m where smb_private.can_user((select auth.uid()),m.bowling_center,'manuals.read'))));
alter policy scheme_parts_read_by_role on public.scheme_parts using (scheme_id = any(array(select s.scheme_id from public.schemes s)));
alter policy profile_limit_select on public.scheme_parts using ((not smb_private.has_profile((select auth.uid()))) or scheme_id = any(array(select s.scheme_id from public.schemes s join public.manuals m on m.manual_id=s.manual_id where smb_private.can_user((select auth.uid()),m.bowling_center,'manuals.read'))));
alter policy profile_allow_select on public.scheme_parts using (smb_private.has_profile((select auth.uid())) and scheme_id = any(array(select s.scheme_id from public.schemes s join public.manuals m on m.manual_id=s.manual_id where smb_private.can_user((select auth.uid()),m.bowling_center,'manuals.read'))));
create index if not exists scheme_parts_part_number_idx on public.scheme_parts(part_number);
analyze public.scheme_parts;
