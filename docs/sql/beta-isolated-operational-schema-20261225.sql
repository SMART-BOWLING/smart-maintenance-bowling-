create schema smb_beta_private;
revoke all on schema smb_beta_private from public, anon, authenticated;
create function public.beta_access() returns boolean language sql stable security definer set search_path='' as $$ select smb_private.is_owner(auth.uid()) $$;
revoke all on function public.beta_access() from public, anon; grant execute on function public.beta_access() to authenticated,service_role;
create table public.beta_bowling_balls (like public.bowling_balls including all);
alter table public.beta_bowling_balls enable row level security; revoke all on public.beta_bowling_balls from public,anon,authenticated; grant select,insert,update,delete on public.beta_bowling_balls to authenticated,service_role; create policy beta_owner_only on public.beta_bowling_balls for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_club_lane_settings (like public.club_lane_settings including all);
alter table public.beta_club_lane_settings enable row level security; revoke all on public.beta_club_lane_settings from public,anon,authenticated; grant select,insert,update,delete on public.beta_club_lane_settings to authenticated,service_role; create policy beta_owner_only on public.beta_club_lane_settings for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_club_parts (like public.club_parts including all);
alter table public.beta_club_parts enable row level security; revoke all on public.beta_club_parts from public,anon,authenticated; grant select,insert,update,delete on public.beta_club_parts to authenticated,service_role; create policy beta_owner_only on public.beta_club_parts for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_equipment (like public.equipment including all);
alter table public.beta_equipment enable row level security; revoke all on public.beta_equipment from public,anon,authenticated; grant select,insert,update,delete on public.beta_equipment to authenticated,service_role; create policy beta_owner_only on public.beta_equipment for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_equipment_works (like public.equipment_works including all);
alter table public.beta_equipment_works enable row level security; revoke all on public.beta_equipment_works from public,anon,authenticated; grant select,insert,update,delete on public.beta_equipment_works to authenticated,service_role; create policy beta_owner_only on public.beta_equipment_works for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_instruction_steps (like public.instruction_steps including all);
alter table public.beta_instruction_steps enable row level security; revoke all on public.beta_instruction_steps from public,anon,authenticated; grant select,insert,update,delete on public.beta_instruction_steps to authenticated,service_role; create policy beta_owner_only on public.beta_instruction_steps for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_lane_error_category_archive (like public.lane_error_category_archive including all);
alter table public.beta_lane_error_category_archive enable row level security; revoke all on public.beta_lane_error_category_archive from public,anon,authenticated; grant select,insert,update,delete on public.beta_lane_error_category_archive to authenticated,service_role; create policy beta_owner_only on public.beta_lane_error_category_archive for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_lane_error_types (like public.lane_error_types including all);
alter table public.beta_lane_error_types enable row level security; revoke all on public.beta_lane_error_types from public,anon,authenticated; grant select,insert,update,delete on public.beta_lane_error_types to authenticated,service_role; create policy beta_owner_only on public.beta_lane_error_types for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_lane_errors (like public.lane_errors including all);
alter table public.beta_lane_errors enable row level security; revoke all on public.beta_lane_errors from public,anon,authenticated; grant select,insert,update,delete on public.beta_lane_errors to authenticated,service_role; create policy beta_owner_only on public.beta_lane_errors for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_lane_frame_history (like public.lane_frame_history including all);
alter table public.beta_lane_frame_history enable row level security; revoke all on public.beta_lane_frame_history from public,anon,authenticated; grant select,insert,update,delete on public.beta_lane_frame_history to authenticated,service_role; create policy beta_owner_only on public.beta_lane_frame_history for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_maintenance_instructions (like public.maintenance_instructions including all);
alter table public.beta_maintenance_instructions enable row level security; revoke all on public.beta_maintenance_instructions from public,anon,authenticated; grant select,insert,update,delete on public.beta_maintenance_instructions to authenticated,service_role; create policy beta_owner_only on public.beta_maintenance_instructions for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_maintenance_task_completions (like public.maintenance_task_completions including all);
alter table public.beta_maintenance_task_completions enable row level security; revoke all on public.beta_maintenance_task_completions from public,anon,authenticated; grant select,insert,update,delete on public.beta_maintenance_task_completions to authenticated,service_role; create policy beta_owner_only on public.beta_maintenance_task_completions for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_maintenance_tasks (like public.maintenance_tasks including all);
alter table public.beta_maintenance_tasks enable row level security; revoke all on public.beta_maintenance_tasks from public,anon,authenticated; grant select,insert,update,delete on public.beta_maintenance_tasks to authenticated,service_role; create policy beta_owner_only on public.beta_maintenance_tasks for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_maintenance_videos (like public.maintenance_videos including all);
alter table public.beta_maintenance_videos enable row level security; revoke all on public.beta_maintenance_videos from public,anon,authenticated; grant select,insert,update,delete on public.beta_maintenance_videos to authenticated,service_role; create policy beta_owner_only on public.beta_maintenance_videos for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_manuals (like public.manuals including all);
alter table public.beta_manuals enable row level security; revoke all on public.beta_manuals from public,anon,authenticated; grant select,insert,update,delete on public.beta_manuals to authenticated,service_role; create policy beta_owner_only on public.beta_manuals for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_monitoring_users (like public.monitoring_users including all);
alter table public.beta_monitoring_users enable row level security; revoke all on public.beta_monitoring_users from public,anon,authenticated; grant select,insert,update,delete on public.beta_monitoring_users to authenticated,service_role; create policy beta_owner_only on public.beta_monitoring_users for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_notebook_notes (like public.notebook_notes including all);
alter table public.beta_notebook_notes enable row level security; revoke all on public.beta_notebook_notes from public,anon,authenticated; grant select,insert,update,delete on public.beta_notebook_notes to authenticated,service_role; create policy beta_owner_only on public.beta_notebook_notes for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_notebook_photos (like public.notebook_photos including all);
alter table public.beta_notebook_photos enable row level security; revoke all on public.beta_notebook_photos from public,anon,authenticated; grant select,insert,update,delete on public.beta_notebook_photos to authenticated,service_role; create policy beta_owner_only on public.beta_notebook_photos for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_notebook_uploads (like public.notebook_uploads including all);
alter table public.beta_notebook_uploads enable row level security; revoke all on public.beta_notebook_uploads from public,anon,authenticated; grant select,insert,update,delete on public.beta_notebook_uploads to authenticated,service_role; create policy beta_owner_only on public.beta_notebook_uploads for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_part_operations (like public.part_operations including all);
alter table public.beta_part_operations enable row level security; revoke all on public.beta_part_operations from public,anon,authenticated; grant select,insert,update,delete on public.beta_part_operations to authenticated,service_role; create policy beta_owner_only on public.beta_part_operations for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_part_order_edits (like public.part_order_edits including all);
alter table public.beta_part_order_edits enable row level security; revoke all on public.beta_part_order_edits from public,anon,authenticated; grant select,insert,update,delete on public.beta_part_order_edits to authenticated,service_role; create policy beta_owner_only on public.beta_part_order_edits for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_part_order_receipts (like public.part_order_receipts including all);
alter table public.beta_part_order_receipts enable row level security; revoke all on public.beta_part_order_receipts from public,anon,authenticated; grant select,insert,update,delete on public.beta_part_order_receipts to authenticated,service_role; create policy beta_owner_only on public.beta_part_order_receipts for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_part_orders (like public.part_orders including all);
alter table public.beta_part_orders enable row level security; revoke all on public.beta_part_orders from public,anon,authenticated; grant select,insert,update,delete on public.beta_part_orders to authenticated,service_role; create policy beta_owner_only on public.beta_part_orders for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_parts_library (like public.parts_library including all);
alter table public.beta_parts_library enable row level security; revoke all on public.beta_parts_library from public,anon,authenticated; grant select,insert,update,delete on public.beta_parts_library to authenticated,service_role; create policy beta_owner_only on public.beta_parts_library for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_scheme_parts (like public.scheme_parts including all);
alter table public.beta_scheme_parts enable row level security; revoke all on public.beta_scheme_parts from public,anon,authenticated; grant select,insert,update,delete on public.beta_scheme_parts to authenticated,service_role; create policy beta_owner_only on public.beta_scheme_parts for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_schemes (like public.schemes including all);
alter table public.beta_schemes enable row level security; revoke all on public.beta_schemes from public,anon,authenticated; grant select,insert,update,delete on public.beta_schemes to authenticated,service_role; create policy beta_owner_only on public.beta_schemes for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_shopping_items (like public.shopping_items including all);
alter table public.beta_shopping_items enable row level security; revoke all on public.beta_shopping_items from public,anon,authenticated; grant select,insert,update,delete on public.beta_shopping_items to authenticated,service_role; create policy beta_owner_only on public.beta_shopping_items for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_smb_billiard_bookings (like public.smb_billiard_bookings including all);
alter table public.beta_smb_billiard_bookings enable row level security; revoke all on public.beta_smb_billiard_bookings from public,anon,authenticated; grant select,insert,update,delete on public.beta_smb_billiard_bookings to authenticated,service_role; create policy beta_owner_only on public.beta_smb_billiard_bookings for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_smb_bowling_directory (like public.smb_bowling_directory including all);
alter table public.beta_smb_bowling_directory enable row level security; revoke all on public.beta_smb_bowling_directory from public,anon,authenticated; grant select,insert,update,delete on public.beta_smb_bowling_directory to authenticated,service_role; create policy beta_owner_only on public.beta_smb_bowling_directory for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_store_customers (like public.store_customers including all);
alter table public.beta_store_customers enable row level security; revoke all on public.beta_store_customers from public,anon,authenticated; grant select,insert,update,delete on public.beta_store_customers to authenticated,service_role; create policy beta_owner_only on public.beta_store_customers for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_store_parts (like public.store_parts including all);
alter table public.beta_store_parts enable row level security; revoke all on public.beta_store_parts from public,anon,authenticated; grant select,insert,update,delete on public.beta_store_parts to authenticated,service_role; create policy beta_owner_only on public.beta_store_parts for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table public.beta_user_menu_preferences (like public.user_menu_preferences including all);
alter table public.beta_user_menu_preferences enable row level security; revoke all on public.beta_user_menu_preferences from public,anon,authenticated; grant select,insert,update,delete on public.beta_user_menu_preferences to authenticated,service_role; create policy beta_owner_only on public.beta_user_menu_preferences for all to authenticated using ((select public.beta_access())) with check ((select public.beta_access()));
create table smb_beta_private.bowling_centers (like smb_private.bowling_centers including all);
alter table smb_beta_private.bowling_centers enable row level security; revoke all on smb_beta_private.bowling_centers from public,anon,authenticated;
create table smb_beta_private.profiles (like smb_private.profiles including all);
alter table smb_beta_private.profiles enable row level security; revoke all on smb_beta_private.profiles from public,anon,authenticated;
create view public.beta_blockbuster_daily with (security_invoker=true) as select * from public.blockbuster_daily where public.beta_access(); revoke all on public.beta_blockbuster_daily from public,anon,authenticated; grant select on public.beta_blockbuster_daily to authenticated,service_role;
create view public.beta_legacy_drive_photos with (security_invoker=true) as select * from public.legacy_drive_photos where public.beta_access(); revoke all on public.beta_legacy_drive_photos from public,anon,authenticated; grant select on public.beta_legacy_drive_photos to authenticated,service_role;
create view public.beta_pinspotter_legacy with (security_invoker=true) as select * from public.pinspotter_legacy where public.beta_access(); revoke all on public.beta_pinspotter_legacy from public,anon,authenticated; grant select on public.beta_pinspotter_legacy to authenticated,service_role;
create view public.beta_skymall_daily with (security_invoker=true) as select * from public.skymall_daily where public.beta_access(); revoke all on public.beta_skymall_daily from public,anon,authenticated; grant select on public.beta_skymall_daily to authenticated,service_role;
alter table public.beta_equipment_works add constraint "equipment_works_equipment_id_bowling_center_fkey" FOREIGN KEY (equipment_id, bowling_center) REFERENCES public.beta_equipment(equipment_id, bowling_center) ON DELETE RESTRICT;
alter table public.beta_notebook_photos add constraint "notebook_photos_note_id_owner_id_fkey" FOREIGN KEY (note_id, owner_id) REFERENCES public.beta_notebook_notes(note_id, owner_id) ON DELETE CASCADE;
alter table public.beta_notebook_uploads add constraint "notebook_uploads_note_id_owner_id_fkey" FOREIGN KEY (note_id, owner_id) REFERENCES public.beta_notebook_notes(note_id, owner_id) ON DELETE CASCADE;
alter table public.beta_part_operations add constraint "part_operations_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_club_lane_settings add constraint "club_lane_settings_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_shopping_items add constraint "shopping_items_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_bowling_balls add constraint "bowling_balls_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_instruction_steps add constraint "instruction_steps_bowling_center_instruction_id_fkey" FOREIGN KEY (bowling_center, instruction_id) REFERENCES public.beta_maintenance_instructions(bowling_center, instruction_id) ON DELETE CASCADE;
alter table public.beta_lane_error_types add constraint "lane_error_types_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_lane_errors add constraint "lane_errors_bowling_center_error_type_id_fkey" FOREIGN KEY (bowling_center, error_type_id) REFERENCES public.beta_lane_error_types(bowling_center, type_id);
alter table public.beta_lane_errors add constraint "lane_errors_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_maintenance_instructions add constraint "maintenance_instructions_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_maintenance_tasks add constraint "maintenance_tasks_bowling_center_instruction_id_fkey" FOREIGN KEY (bowling_center, instruction_id) REFERENCES public.beta_maintenance_instructions(bowling_center, instruction_id) ON DELETE SET NULL (instruction_id);
alter table public.beta_maintenance_tasks add constraint "maintenance_tasks_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_maintenance_task_completions add constraint "maintenance_task_completions_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_lane_frame_history add constraint "lane_frame_history_center_registry_fk" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
alter table public.beta_lane_error_category_archive add constraint "lane_error_category_archive_bowling_center_error_type_id_fkey" FOREIGN KEY (bowling_center, error_type_id) REFERENCES public.beta_lane_error_types(bowling_center, type_id);
alter table public.beta_lane_error_category_archive add constraint "lane_error_category_archive_bowling_center_fkey" FOREIGN KEY (bowling_center) REFERENCES smb_beta_private.bowling_centers(code);
create view public.beta_club_equipment_options with (security_invoker=true) as  SELECT c.bowling_center,
    'pinspotter'::text AS group_code,
    'LANE '::text || n.n AS equipment_id,
    'LANE '::text || n.n AS label,
    n.n AS sort_order
   FROM public.beta_club_lane_settings c
     CROSS JOIN LATERAL generate_series(1, COALESCE(c.lane_count, 0)) n(n)
UNION ALL
 SELECT c.bowling_center,
    'pinspotter'::text AS group_code,
    'LANE 1-'::text || c.lane_count AS equipment_id,
    ('LANE 1-'::text || c.lane_count) || ' · все дорожки'::text AS label,
    1000 AS sort_order
   FROM public.beta_club_lane_settings c
  WHERE c.lane_count > 1
UNION ALL
 SELECT c.bowling_center,
    'ball_return'::text AS group_code,
    (('Ball Return '::text || n.n) || '-'::text) || (n.n + 1) AS equipment_id,
    (('Ball Return '::text || n.n) || '-'::text) || (n.n + 1) AS label,
    2000 + n.n AS sort_order
   FROM public.beta_club_lane_settings c
     CROSS JOIN LATERAL generate_series(1, COALESCE(c.lane_count, 0) - 1, 2) n(n)
UNION ALL
 SELECT c.bowling_center,
    'ball_return'::text AS group_code,
    'Ball Return 1-'::text || c.lane_count AS equipment_id,
    ('Ball Return 1-'::text || c.lane_count) || ' · все дорожки'::text AS label,
    2999 AS sort_order
   FROM public.beta_club_lane_settings c
  WHERE c.lane_count > 2
UNION ALL
 SELECT c.bowling_center,
    'ball_lift'::text AS group_code,
    (('Ball Lift '::text || n.n) || '-'::text) || (n.n + 1) AS equipment_id,
    (('Ball Lift '::text || n.n) || '-'::text) || (n.n + 1) AS label,
    3000 + n.n AS sort_order
   FROM public.beta_club_lane_settings c
     CROSS JOIN LATERAL generate_series(1, COALESCE(c.lane_count, 0) - 1, 2) n(n)
UNION ALL
 SELECT c.bowling_center,
    'ball_lift'::text AS group_code,
    'Ball Lift 1-'::text || c.lane_count AS equipment_id,
    ('Ball Lift 1-'::text || c.lane_count) || ' · все дорожки'::text AS label,
    3999 AS sort_order
   FROM public.beta_club_lane_settings c
  WHERE c.lane_count > 2
UNION ALL
 SELECT c.bowling_center,
    'lane_machine'::text AS group_code,
    'НАТИРОЧНАЯ МАШИНА'::text AS equipment_id,
    'Натирочная машина'::text AS label,
    4000 AS sort_order
   FROM public.beta_club_lane_settings c
UNION ALL
 SELECT c.bowling_center,
    'lane_pair'::text AS group_code,
    (('LANE '::text || n.n::text) || '-'::text) || ((n.n + 1)::text) AS equipment_id,
    (('LANE '::text || n.n::text) || '-'::text) || ((n.n + 1)::text) AS label,
    2000 + n.n AS sort_order
   FROM public.beta_club_lane_settings c
     CROSS JOIN LATERAL generate_series(1, COALESCE(c.lane_count, 0) - 1, 2) n(n)
UNION ALL
 SELECT c.bowling_center,
    'lane_pair'::text AS group_code,
    'LANE 1-'::text || c.lane_count::text AS equipment_id,
    ('LANE 1-'::text || c.lane_count::text) || ' · все дорожки'::text AS label,
    2999 AS sort_order
   FROM public.beta_club_lane_settings c
  WHERE c.lane_count > 2; revoke all on public.beta_club_equipment_options from public,anon,authenticated; grant select on public.beta_club_equipment_options to authenticated,service_role;
create view public.beta_part_operation_balances with (security_invoker=true) as  SELECT bowling_center,
    part_id,
    sum(
        CASE
            WHEN operation_type = ANY (ARRAY['Надходження'::text, 'Переоблік плюс'::text]) THEN quantity::bigint
            ELSE - quantity::bigint
        END) AS stock_quantity
   FROM public.beta_part_operations
  GROUP BY bowling_center, part_id; revoke all on public.beta_part_operation_balances from public,anon,authenticated; grant select on public.beta_part_operation_balances to authenticated,service_role;
create view public.beta_club_parts_stock with (security_invoker=true) as  SELECT c.part_id,
    c.part_number,
    c.bowling_center,
    c.image_url,
    COALESCE(b.stock_quantity, 0::bigint::numeric) AS stock_quantity,
    c.photo_public_id IS NOT NULL AS has_own_photo,
    c.created_at
   FROM public.beta_club_parts c
     LEFT JOIN public.beta_part_operation_balances b ON c.part_id = b.part_id AND c.bowling_center = b.bowling_center
UNION ALL
 SELECT b.part_id,
    SUBSTRING(b.part_id FROM POSITION(('|'::text) IN (b.part_id)) + 1) AS part_number,
    b.bowling_center,
    NULL::text AS image_url,
    b.stock_quantity,
    false AS has_own_photo,
    NULL::timestamp with time zone AS created_at
   FROM public.beta_part_operation_balances b
  WHERE b.bowling_center <> 'STORE'::text AND b.stock_quantity <> 0::numeric AND NOT (EXISTS ( SELECT 1
           FROM public.beta_club_parts c
          WHERE c.part_id = b.part_id AND c.bowling_center = b.bowling_center)); revoke all on public.beta_club_parts_stock from public,anon,authenticated; grant select on public.beta_club_parts_stock to authenticated,service_role;
create view public.beta_store_parts_stock with (security_invoker=true) as  SELECT c.part_id,
    c.part_number,
    c.bowling_center,
    c.image_url,
    COALESCE(b.stock_quantity, 0::numeric) AS stock_quantity,
    c.photo_public_id IS NOT NULL AS has_own_photo,
    c.created_at
   FROM public.beta_store_parts c
     LEFT JOIN public.beta_part_operation_balances b ON c.part_id = b.part_id AND c.bowling_center = b.bowling_center
UNION ALL
 SELECT b.part_id,
    SUBSTRING(b.part_id FROM POSITION(('|'::text) IN (b.part_id)) + 1) AS part_number,
    b.bowling_center,
    NULL::text AS image_url,
    b.stock_quantity,
    false AS has_own_photo,
    NULL::timestamp with time zone AS created_at
   FROM public.beta_part_operation_balances b
  WHERE b.bowling_center = 'STORE'::text AND b.stock_quantity <> 0::numeric AND NOT (EXISTS ( SELECT 1
           FROM public.beta_store_parts c
          WHERE c.part_id = b.part_id AND c.bowling_center = b.bowling_center)); revoke all on public.beta_store_parts_stock from public,anon,authenticated; grant select on public.beta_store_parts_stock to authenticated,service_role;
create view public.beta_maintenance_task_group_stats with (security_invoker=true) as  SELECT bowling_center,
    task_group,
    count(*)::integer AS sample_count,
    round(avg(delay_days), 1) AS avg_delay_days,
    round(avg(actual_interval_days), 1) AS avg_interval_days,
        CASE
            WHEN count(*) >= 3 THEN GREATEST(1, round(avg(actual_interval_days))::integer)
            ELSE NULL::integer
        END AS suggested_period_days
   FROM public.beta_maintenance_task_completions
  WHERE task_group IS NOT NULL AND actual_interval_days > 0
  GROUP BY bowling_center, task_group; revoke all on public.beta_maintenance_task_group_stats from public,anon,authenticated; grant select on public.beta_maintenance_task_group_stats to authenticated,service_role;
set local check_function_bodies=off;
CREATE OR REPLACE FUNCTION smb_beta_private.f_complete_maintenance_task(p_center text, p_task text, p_due date, p_request uuid)
 RETURNS public.beta_maintenance_tasks
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); t public.beta_maintenance_tasks; prev public.beta_maintenance_task_completions; d date:=(now() at time zone 'Europe/Kyiv')::date;
begin if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'tasks.complete') then raise exception 'Нет доступа к клубу' using errcode='42501';end if;
 if p_task is null or p_due is null or p_request is null then raise exception 'Некорректная задача';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prev from public.beta_maintenance_task_completions where request_id=p_request;
 if found then
  if prev.bowling_center<>p_center or prev.task_id<>p_task or prev.performed_by<>actor or prev.previous_due<>p_due then raise exception 'Запрос уже выполнен';end if;
  select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task;return t;
 end if;
 select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found then raise exception 'Задача не найдена';end if;
 if t.next_due_date<>p_due or t.next_due_date>d then raise exception 'Срок уже изменился. Обновите задачи.';end if;
 update public.beta_maintenance_tasks set last_completed_date=d,updated_at=now() where bowling_center=p_center and task_id=p_task returning * into t;
 insert into public.beta_maintenance_task_completions(request_id,bowling_center,task_id,performed_by,previous_due,completed_date,next_due_date,task_group) values(p_request,p_center,p_task,actor,p_due,d,t.next_due_date,t.task_group);
 return t;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_complete_maintenance_task_early(p_center text, p_task text, p_due date, p_request uuid)
 RETURNS public.beta_maintenance_tasks
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); t public.beta_maintenance_tasks; prev public.beta_maintenance_task_completions; d date:=(now() at time zone 'Europe/Kyiv')::date;
begin if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'tasks.complete') then raise exception 'Нет доступа к клубу' using errcode='42501';end if;
 if p_task is null or p_due is null or p_request is null then raise exception 'Некорректная задача';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prev from public.beta_maintenance_task_completions where request_id=p_request;
 if found then
  if prev.bowling_center<>p_center or prev.task_id<>p_task or prev.performed_by<>actor or prev.previous_due<>p_due then raise exception 'Запрос уже выполнен';end if;
  select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task;return t;
 end if;
 select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found then raise exception 'Задача не найдена';end if;
 if t.next_due_date<>p_due or t.next_due_date<=d then raise exception 'Срок уже изменился. Обновите задачи.';end if;
 if t.last_completed_date>=d then raise exception 'Задача уже выполнена сегодня.';end if;
 update public.beta_maintenance_tasks set last_completed_date=d,updated_at=now() where bowling_center=p_center and task_id=p_task returning * into t;
 insert into public.beta_maintenance_task_completions(request_id,bowling_center,task_id,performed_by,previous_due,completed_date,next_due_date,task_group) values(p_request,p_center,p_task,actor,p_due,d,t.next_due_date,t.task_group);
 return t;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_create_bowling_ball(p_request_id uuid, p_center text, p_number text, p_weight numeric, p_received_date date)
 RETURNS public.beta_bowling_balls
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.beta_bowling_balls; actor uuid:=auth.uid(); number_value text:=btrim(p_number); number_key text:=lower(btrim(p_number));
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'balls.create') then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_request_id is null or number_value is null or char_length(number_value) not between 1 and 160 or p_weight is null or p_weight<1 or p_weight>16 or p_received_date is null or p_received_date>(now() at time zone 'Europe/Kyiv')::date then raise exception 'Проверьте номер, вес (1–16 lbs) и дату поступления' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('bowling-ball-request|'||p_request_id::text,0));
 select * into b from public.beta_bowling_balls where ball_id=p_request_id;
 if found then
  if b.bowling_center=p_center and b.inventory_number=number_value and b.weight=p_weight and b.received_date=p_received_date then return b; end if;
  raise exception 'Запрос уже сохранён с другими данными. Обновите страницу.' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('bowling-ball-number|'||p_center||'|'||number_key,0));
 if translate(number_key,'ё','е') !~ '^номер стерт( [0-9]+)?$' and exists(select 1 from public.beta_bowling_balls where bowling_center=p_center and lower(btrim(inventory_number))=number_key) then raise exception 'Шар с этим номером уже есть в клубе' using errcode='23505'; end if;
 insert into public.beta_bowling_balls(ball_id,bowling_center,inventory_number,weight,received_date) values(p_request_id,p_center,number_value,p_weight,p_received_date) returning * into b;
 return b;
end;
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_create_lane_error(p_center text, p_lane integer, p_request uuid, p_type_id uuid DEFAULT NULL::uuid, p_new_name text DEFAULT NULL::text)
 RETURNS public.beta_lane_errors
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); lanes integer; t public.beta_lane_error_types; old public.beta_lane_errors; result public.beta_lane_errors; clean text:=btrim(p_new_name);
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'lanes.create') then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_request is null or p_lane is null or p_lane<1 or p_lane>64 or ((p_type_id is null)=(nullif(clean,'') is null)) or char_length(clean)>200 then raise exception 'Выберите тип ошибки'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into old from public.beta_lane_errors where error_id=p_request;
 if found then
  if old.created_by is distinct from actor or old.bowling_center<>p_center or old.lane_number<>p_lane then raise exception 'Запрос уже использован'; end if;
  if p_type_id is not null and old.error_type_id<>p_type_id then raise exception 'Запрос уже использован'; end if;
  if p_type_id is null and not exists(select 1 from public.beta_lane_error_types x where x.type_id=old.error_type_id and lower(x.name)=lower(clean)) then raise exception 'Запрос уже использован'; end if;
  return old;
 end if;
 select lane_count into lanes from public.beta_club_lane_settings where bowling_center=p_center;
 if lanes is null and p_center='LUCKY STRIKE KH' then lanes:=14; end if;
 if lanes is null or p_lane>lanes then raise exception 'Проверьте количество дорожек в настройках'; end if;
 if p_type_id is not null then select * into t from public.beta_lane_error_types where bowling_center=p_center and type_id=p_type_id; if not found then raise exception 'Тип ошибки не найден'; end if;
 else
  insert into public.beta_lane_error_types(bowling_center,name) values(p_center,clean) on conflict (bowling_center,lower(name)) do nothing;
  select * into t from public.beta_lane_error_types where bowling_center=p_center and lower(name)=lower(clean);
 end if;
 insert into public.beta_lane_errors(error_id,bowling_center,lane_number,error_date,error_type_id,occurred_at,created_by)
 values(p_request,p_center,p_lane,(now() at time zone 'Europe/Kyiv')::date,t.type_id,now(),actor) returning * into result;
 return result;
end;$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_bowling_ball(p_ball_id uuid, p_center text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid();
begin
 if actor is null or p_ball_id is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'balls.delete') then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 delete from public.beta_bowling_balls where ball_id=p_ball_id and bowling_center=p_center;
 return true;
end;
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_daily_frames(p_center text, p_date date, p_expected numeric[])
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); oldrow public.beta_lane_frame_history;
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'frames.delete') then raise exception 'Нет права на удаление фреймов' using errcode='42501';end if;
 if p_date is null or p_expected is null then raise exception 'Некорректная запись';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_center||':'||p_date::text,0));
 select * into oldrow from public.beta_lane_frame_history where bowling_center=p_center and frame_date=p_date for update;
 if not found then raise exception 'Запись уже отсутствует. Обновите историю.';end if;
 if oldrow.entry_kind<>'daily' then raise exception 'Архивный месячный итог удалить нельзя';end if;
 if oldrow.lane_values is distinct from p_expected then raise exception 'Запись изменилась. Обновите историю.';end if;
 delete from public.beta_lane_frame_history where bowling_center=p_center and frame_date=p_date;
 return true;
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_instruction_step(p_center text, p_instruction text, p_step text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid();begin if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'instructions.delete') then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 delete from public.beta_instruction_steps where bowling_center=p_center and instruction_id=p_instruction and step_id=p_step;return true;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_maintenance_instruction(p_center text, p_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid();begin if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'instructions.delete') then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 delete from public.beta_maintenance_instructions where bowling_center=p_center and instruction_id=p_id; return true;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_maintenance_task(p_center text, p_task text, p_expected timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); task public.beta_maintenance_tasks;
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'all-tasks.delete') then raise exception 'Нет права на удаление задач' using errcode='42501';end if;
 if p_task is null or p_expected is null then raise exception 'Некорректная задача';end if;
 perform pg_advisory_xact_lock(hashtextextended('maintenance-task-schedule:'||p_center,0));
 select * into task from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found then raise exception 'Задача уже отсутствует. Обновите список.';end if;
 if task.updated_at is distinct from p_expected then raise exception 'Задача изменилась. Обновите список.';end if;
 -- Only the selected task is removed. Its past completions remain for statistics.
 delete from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task;
 return true;
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_delete_shopping_item(p_center text, p_id text, p_created timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); item public.beta_shopping_items;
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,'shopping.delete') then raise exception 'Нет права на удаление покупок' using errcode='42501';end if;
 if p_id is null or p_created is null then raise exception 'Некорректная покупка';end if;
 select * into item from public.beta_shopping_items where bowling_center=p_center and shopping_id=p_id for update;
 if not found then raise exception 'Покупка уже отсутствует. Обновите список.';end if;
 if item.created_at is distinct from p_created then raise exception 'Покупка изменилась. Обновите список.';end if;
 delete from public.beta_shopping_items where bowling_center=p_center and shopping_id=p_id;
 return true;
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_derive_bowling_ball_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 new.status := case when new.written_off_date is not null then 'Списано' when new.in_play_date is not null then 'В грі' when new.received_date is not null then 'На складі' else null end;
 return new;
end;
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_equipment_create_entry(p_user uuid, p_center text, p_name text, p_request uuid, p_photo_id text, p_photo_format text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare e public.beta_equipment%rowtype;
begin
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_name is null or btrim(p_name)='' or length(btrim(p_name))>200 then raise exception 'Введите название техники';end if;
 if not smb_beta_private.can_user(p_user,p_center,'equipment.create') then raise exception 'Нет доступа к клубу';end if;
 if (p_photo_id is null)<>(p_photo_format is null) or (p_photo_id is not null and (p_photo_id<>'BOWLING/smb-equipment-'||p_request::text or p_photo_format not in ('jpg','jpeg','png','webp'))) then raise exception 'Некорректное фото';end if;
 perform pg_advisory_xact_lock(hashtextextended('equipment-create:'||p_request::text,0));
 select * into e from public.beta_equipment where create_request_id=p_request;
 if found then
  if e.created_by is distinct from p_user or e.bowling_center<>p_center or e.name<>btrim(p_name) or e.photo_public_id is distinct from p_photo_id or e.photo_format is distinct from p_photo_format then raise exception 'Недопустимый идентификатор запроса';end if;
  return to_jsonb(e);
 end if;
 insert into public.beta_equipment(bowling_center,name,photo_public_id,photo_format,create_request_id,created_by)
 values(p_center,btrim(p_name),p_photo_id,p_photo_format,p_request,p_user) returning * into e;
 return to_jsonb(e);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_equipment_delete_entry(p_user uuid, p_center text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare e public.beta_equipment%rowtype; n integer;
begin
 if p_user is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_id is null or btrim(p_id)='' then raise exception 'Некорректная техника';end if;
 if not smb_beta_private.can_user(p_user,p_center,'equipment.delete') then raise exception 'Нет доступа к клубу';end if;
 select * into e from public.beta_equipment where equipment_id=p_id and bowling_center=p_center for update;
 if not found then raise exception 'Техника не найдена';end if;
 delete from public.beta_equipment_works where equipment_id=p_id and bowling_center=p_center;get diagnostics n=row_count;
 delete from public.beta_equipment where equipment_id=p_id and bowling_center=p_center;
 return jsonb_build_object('ok',true,'equipment_id',p_id,'removed_works',n,'old_photo',e.photo_public_id);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_equipment_update_entry(p_user uuid, p_center text, p_id text, p_name text, p_request uuid, p_action text, p_photo_id text, p_photo_format text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare e public.beta_equipment%rowtype; old_photo text;
begin
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_id is null or btrim(p_id)='' or p_name is null or btrim(p_name)='' or length(btrim(p_name))>200 or p_action is null or p_action not in ('keep','remove','replace') then raise exception 'Некорректные данные техники';end if;
 if not smb_beta_private.can_user(p_user,p_center,'equipment.edit') then raise exception 'Нет доступа к клубу';end if;
 if p_action='replace' then
  if p_photo_id is distinct from ('BOWLING/smb-equipment-'||p_request::text) or p_photo_format is null or p_photo_format not in ('jpg','jpeg','png','webp') then raise exception 'Некорректное фото';end if;
 elsif p_photo_id is not null or p_photo_format is not null then raise exception 'Некорректное фото';end if;
 select * into e from public.beta_equipment where equipment_id=p_id and bowling_center=p_center for update;
 if not found then raise exception 'Техника не найдена';end if;
 if e.last_edit_request_id=p_request then
  if e.last_edited_by is distinct from p_user or e.name<>btrim(p_name) or (p_action='replace' and e.photo_public_id is distinct from p_photo_id) or (p_action='remove' and (e.photo_public_id is not null or e.image_url is not null or e.photo_path is not null)) then raise exception 'Недопустимый идентификатор запроса';end if;
  return jsonb_build_object('equipment',to_jsonb(e),'old_photo',null);
 end if;
 old_photo:=case when p_action<>'keep' then e.photo_public_id else null end;
 update public.beta_equipment set name=btrim(p_name),last_edit_request_id=p_request,last_edited_by=p_user,
  photo_public_id=case when p_action='keep' then photo_public_id else p_photo_id end,
  photo_format=case when p_action='keep' then photo_format else p_photo_format end,
  photo_path=case when p_action='keep' then photo_path else null end,
  image_url=case when p_action='keep' then image_url else null end,
  image_source_path=case when p_action='keep' then image_source_path else null end
 where equipment_id=p_id and bowling_center=p_center returning * into e;
 return jsonb_build_object('equipment',to_jsonb(e),'old_photo',case when old_photo is distinct from e.photo_public_id then old_photo else null end);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_move_bowling_ball(p_ball_id uuid, p_center text, p_action text, p_date date)
 RETURNS public.beta_bowling_balls
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.beta_bowling_balls; actor uuid:=auth.uid();
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,case when p_action='play' then 'balls.play' else 'balls.write-off' end) then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_action is null or p_action not in ('play','write_off') or p_date is null or p_date > (now() at time zone 'Europe/Kyiv')::date then raise exception 'Укажите корректную дату' using errcode='22023'; end if;
 select * into b from public.beta_bowling_balls where ball_id=p_ball_id and bowling_center=p_center for update;
 if not found then raise exception 'Шар не найден' using errcode='42501'; end if;
 if p_action='play' then
  if b.in_play_date=p_date and b.written_off_date is null then return b; end if;
  if b.received_date is null or b.in_play_date is not null or b.written_off_date is not null then raise exception 'Шар уже не на складе. Обновите страницу.' using errcode='22023'; end if;
  if p_date<b.received_date then raise exception 'Дата ввода не может быть раньше поступления' using errcode='22023'; end if;
  update public.beta_bowling_balls set in_play_date=p_date where ball_id=b.ball_id returning * into b;
 else
  if b.written_off_date=p_date then return b; end if;
  if b.in_play_date is null or b.written_off_date is not null then raise exception 'Шар уже не в игре. Обновите страницу.' using errcode='22023'; end if;
  if p_date<b.in_play_date then raise exception 'Дата списания не может быть раньше ввода в игру' using errcode='22023'; end if;
  update public.beta_bowling_balls set written_off_date=p_date where ball_id=b.ball_id returning * into b;
 end if;
 return b;
end;
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_part_orders_before_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if new.ordered_quantity is null or new.ordered_quantity=0 then
   if coalesce(new.received_quantity,0)>0 then raise exception 'Cannot receive a part before it has been ordered'; end if;
   new.status:='Нове';
 elsif coalesce(new.received_quantity,0)=0 then new.status:='В дорозі';
 elsif new.received_quantity<new.ordered_quantity then new.status:='Частково прийнято';
 else new.status:='Прийнято';
 end if;
 if new.ordered_quantity is distinct from old.ordered_quantity or new.unit_price is distinct from old.unit_price or new.total_amount is distinct from old.total_amount then
   new.total_amount:=case when new.ordered_quantity is null or new.unit_price is null then null else round(new.ordered_quantity * new.unit_price,2) end;
 end if;
 new.revision:=old.revision+1;
 return new;
end;$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_save_daily_frames(p_center text, p_date date, p_values numeric[], p_expected numeric[] DEFAULT NULL::numeric[])
 RETURNS public.beta_lane_frame_history
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); n integer; oldrow public.beta_lane_frame_history; result public.beta_lane_frame_history;
begin
 if actor is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,case when p_expected is null then 'frames.create' else 'frames.edit' end) then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_date is null or p_date>(now() at time zone 'Europe/Kyiv')::date or p_date<'2000-01-01' then raise exception 'Некорректная дата'; end if;
 if p_values is null or array_ndims(p_values)<>1 or cardinality(p_values) not between 1 and 64 or array_position(p_values,null) is not null or exists(select 1 from unnest(p_values) as v where v<0 or v>999999999999.99 or v<>round(v,2)) then raise exception 'Некорректное количество фреймов'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_center||':'||p_date::text,0));
 select * into oldrow from public.beta_lane_frame_history where bowling_center=p_center and frame_date=p_date for update;
 if found then
  if not smb_beta_private.can_user(actor,p_center,'frames.edit') and oldrow.lane_values is distinct from p_values then raise exception 'Нет доступа к редактированию' using errcode='42501';end if;
  if oldrow.entry_kind<>'daily' then raise exception 'За эту дату есть архивная месячная запись'; end if;
  if oldrow.lane_values=p_values then return oldrow; end if;
  if p_expected is null or oldrow.lane_values is distinct from p_expected then raise exception 'Запись уже изменена. Обновите страницу.'; end if;
  if cardinality(p_values)<>cardinality(oldrow.lane_values) then raise exception 'Количество дорожек не совпадает'; end if;
  update public.beta_lane_frame_history set lane_values=p_values,updated_at=now() where bowling_center=p_center and frame_date=p_date returning * into result;
 else
  if p_expected is not null then raise exception 'Запись не найдена. Обновите страницу.'; end if;
  select lane_count into n from public.beta_club_lane_settings where bowling_center=p_center;
  if n is null and p_center='LUCKY STRIKE KH' then n:=14; end if;
  if n is null or n<>cardinality(p_values) then raise exception 'Проверьте количество дорожек в настройках'; end if;
  insert into public.beta_lane_frame_history(bowling_center,frame_date,lane_values) values(p_center,p_date,p_values) returning * into result;
 end if;
 return result;
end; $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_save_instruction_step(p_actor uuid, p_center text, p_instruction text, p_step text, p_position integer, p_type text, p_body text, p_url text, p_photo_id text, p_photo_format text, p_new boolean)
 RETURNS public.beta_instruction_steps
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare old public.beta_instruction_steps; result public.beta_instruction_steps; photo text; format text; source_path text; txt text:=nullif(btrim(p_body),''); video text:=nullif(btrim(p_url),'');
begin if p_actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(p_actor,p_center,case when p_new then 'instructions.create' else 'instructions.edit' end) then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_step is null or p_step !~ '^[a-fA-F0-9-]{8,36}$' or p_position is null or p_position not between 1 and 100000 or p_type is null or p_type not in ('ТЕКСТ','ФОТО','ВІДЕО') or p_new is null then raise exception 'Проверьте тип и порядок пункта';end if;
 perform 1 from public.beta_maintenance_instructions where bowling_center=p_center and instruction_id=p_instruction for update;
 if not found then raise exception 'Инструкция не найдена';end if;
 select * into old from public.beta_instruction_steps where bowling_center=p_center and step_id=p_step for update;
 if found and old.instruction_id<>p_instruction then raise exception 'Пункт относится к другой инструкции';end if;
 if not found and not p_new then raise exception 'Пункт не найден';end if;
 if p_type='ТЕКСТ' then if txt is null or char_length(txt)>20000 then raise exception 'Введите текст пункта';end if; video:=null;
 elsif p_type='ВІДЕО' then if video is null or video !~* '^https?://' or char_length(video)>2048 then raise exception 'Укажите ссылку на видео';end if;txt:=null;
 else
  txt:=null;video:=null;
  if p_photo_id is not null then
   if p_photo_id not like 'BOWLING/smb-instruction-'||p_actor::text||'-%' or p_photo_format not in ('jpg','jpeg','png','webp') then raise exception 'Некорректное фото';end if;
   photo:=p_photo_id;format:=p_photo_format;
  elsif old.content_type='ФОТО' then photo:=old.photo_public_id;format:=old.photo_format;source_path:=old.source_photo_path;
  end if;
  if photo is null and source_path is null then raise exception 'Добавьте фото';end if;
 end if;
 if exists(select 1 from public.beta_instruction_steps where bowling_center=p_center and instruction_id=p_instruction and position=p_position and step_id<>p_step) then raise exception 'Этот порядковый номер уже занят';end if;
 insert into public.beta_instruction_steps(bowling_center,step_id,instruction_id,position,content_type,body,source_photo_path,photo_public_id,photo_format,video_url)
 values(p_center,p_step,p_instruction,p_position,p_type,txt,source_path,photo,format,video)
 on conflict(bowling_center,step_id) do update set position=excluded.position,content_type=excluded.content_type,body=excluded.body,source_photo_path=excluded.source_photo_path,photo_public_id=excluded.photo_public_id,photo_format=excluded.photo_format,video_url=excluded.video_url,updated_at=now() returning * into result;
 return result;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_save_maintenance_instruction(p_center text, p_id text, p_title text, p_new boolean)
 RETURNS public.beta_maintenance_instructions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); result public.beta_maintenance_instructions; clean text:=btrim(p_title);
begin if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,case when p_new then 'instructions.create' else 'instructions.edit' end) then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_id is null or p_id !~ '^[a-fA-F0-9-]{8,36}$' or clean is null or char_length(clean) not between 1 and 300 or p_new is null then raise exception 'Введите название инструкции'; end if;
 if p_new then
  insert into public.beta_maintenance_instructions(bowling_center,instruction_id,title) values(p_center,p_id,clean) on conflict(bowling_center,instruction_id) do nothing returning * into result;
  if not found then select * into result from public.beta_maintenance_instructions where bowling_center=p_center and instruction_id=p_id and title=clean; if not found then raise exception 'Инструкция уже существует';end if;end if;
 else update public.beta_maintenance_instructions set title=clean,updated_at=now() where bowling_center=p_center and instruction_id=p_id returning * into result;
 if not found then raise exception 'Инструкция не найдена';end if;end if;
 return result;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_save_maintenance_task(p_center text, p_task text, p_title text, p_assignee text, p_equipment text, p_instruction text, p_period integer, p_last date, p_expected timestamp with time zone)
 RETURNS public.beta_maintenance_tasks
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); t public.beta_maintenance_tasks; v_title text:=btrim(coalesce(p_title,'')); v_assignee text:=nullif(btrim(coalesce(p_assignee,'')),''); v_eq text:=smb_beta_private.normalize_lane_equipment(nullif(btrim(coalesce(p_equipment,'')),'')); v_instruction text:=nullif(btrim(coalesce(p_instruction,'')),''); v_group text:=lower(v_title); v_period integer; v_stamp timestamptz;
begin
 if actor is null or p_center is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(actor,p_center,case when p_expected is null then 'all-tasks.create' else 'all-tasks.edit' end) then raise exception 'Нет доступа к клубу' using errcode='42501'; end if;
 if p_task is null or char_length(p_task)<1 or char_length(p_task)>80 or char_length(v_title)<1 or char_length(v_title)>500 or char_length(v_eq)>200 or char_length(v_assignee)>100 or p_period is null or p_period<1 or p_period>36500 or p_last is null or p_last<date '1900-01-01' or p_last>(now() at time zone 'Europe/Kyiv')::date then raise exception 'Проверьте название, период и дату последнего выполнения'; end if;
 if v_instruction is not null and not exists(select 1 from public.beta_maintenance_instructions i where i.bowling_center=p_center and i.instruction_id=v_instruction) then raise exception 'Инструкция не найдена в этом клубе'; end if;
 perform pg_advisory_xact_lock(hashtextextended('maintenance-task-schedule:'||p_center,0));
 select min(period_days) into v_period from public.beta_maintenance_tasks where bowling_center=p_center and task_group=v_group and task_id<>p_task;
 if p_expected is null then
   if v_period is not null and v_period<>p_period then raise exception 'У этой задачи уже есть общий период % дн. Обновите список.',v_period;end if;
   if p_task !~ '^[a-f0-9-]{36}$' then raise exception 'Некорректный идентификатор новой задачи'; end if;
   insert into public.beta_maintenance_tasks(bowling_center,task_id,title,assignee,equipment,instruction_id,period_days,last_completed_date) values(p_center,p_task,v_title,v_assignee,v_eq,v_instruction,p_period,p_last) on conflict(bowling_center,task_id) do nothing returning * into t;
   if found then return t; end if;
   select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
   if t.title=v_title and t.assignee is not distinct from v_assignee and t.equipment is not distinct from v_eq and t.instruction_id is not distinct from v_instruction and t.period_days=p_period and t.last_completed_date=p_last then return t; end if;
   raise exception 'Задача уже существует. Обновите список.';
 end if;
 select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found then raise exception 'Задача не найдена';end if;
 if t.updated_at is distinct from p_expected then raise exception 'Задача уже изменена. Обновите список.';end if;
 if t.task_group<>v_group and v_period is not null and v_period<>p_period then raise exception 'У этой задачи уже есть общий период % дн. Обновите список.',v_period;end if;
 v_stamp:=clock_timestamp();
 if t.task_group=v_group and t.period_days<>p_period then
   update public.beta_maintenance_tasks set period_days=p_period,updated_at=v_stamp where bowling_center=p_center and task_group=v_group and task_id<>p_task and period_days<>p_period;
 end if;
 update public.beta_maintenance_tasks set title=v_title,assignee=v_assignee,equipment=v_eq,instruction_id=v_instruction,period_days=p_period,last_completed_date=p_last,updated_at=v_stamp where bowling_center=p_center and task_id=p_task returning * into t;
 return t;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_save_user_menu_order(p_pages text[])
 RETURNS text[]
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); result text[];
begin
 if actor is null then raise exception 'Войдите в аккаунт' using errcode='42501';end if;
 if p_pages is null or cardinality(p_pages)<1 or cardinality(p_pages)>100 or exists(select 1 from unnest(p_pages) as p where p is null or p !~ '^[A-Za-z][A-Za-z0-9]{0,79}Button$') or (select count(distinct p) from unnest(p_pages) as p)<>cardinality(p_pages) then raise exception 'Некорректный порядок страниц';end if;
 insert into public.beta_user_menu_preferences(user_id,page_order) values(actor,p_pages)
 on conflict(user_id) do update set page_order=excluded.page_order,updated_at=now() returning page_order into result;
 return result;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_shopping_create_entry(p_user uuid, p_center text, p_name text, p_date date, p_quantity integer, p_price numeric, p_currency text, p_url text, p_request uuid, p_photo_id text, p_photo_format text)
 RETURNS public.beta_shopping_items
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare b public.beta_shopping_items; n text:=btrim(p_name); u text:=nullif(btrim(p_url),'');
begin
 if p_user is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(p_user,p_center,'shopping.create') then raise exception 'Нет доступа к клубу' using errcode='42501';end if;
 if n is null or char_length(n) not between 1 and 200 or p_date is null or p_quantity is null or p_quantity not between 1 and 1000000 or p_price is null or p_price<0 or p_price>99999999.99 or p_price<>round(p_price,2) or p_currency is null or p_currency not in ('UAH','USD','EUR') or p_request is null or (u is not null and (char_length(u)>2048 or u !~ '^https?://[^[:space:]]+$')) then raise exception 'Проверьте поля покупки' using errcode='22023';end if;
 if (p_photo_id is null)<>(p_photo_format is null) or (p_photo_id is not null and (p_photo_id<>'BOWLING/smb-shopping-'||p_user::text||'-'||p_request::text or p_photo_format not in ('jpg','jpeg','png','webp'))) then raise exception 'Неверная ссылка на фото' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('shopping-request|'||p_request::text,0));
 select * into b from public.beta_shopping_items where create_request_id=p_request;
 if found then
  if b.created_by=p_user and b.bowling_center=p_center and b.name=n and b.purchase_date=p_date and b.quantity=p_quantity and b.unit_price=p_price and b.currency=p_currency and b.purchase_url is not distinct from u and b.photo_public_id is not distinct from p_photo_id then return b;end if;
  raise exception 'Запрос уже сохранён с другими данными. Обновите страницу.' using errcode='22023';
 end if;
 insert into public.beta_shopping_items(shopping_id,bowling_center,name,purchase_date,purchase_url,quantity,unit_price,currency,photo_public_id,photo_format,created_by,create_request_id) values(p_request::text,p_center,n,p_date,u,p_quantity,p_price,p_currency,p_photo_id,p_photo_format,p_user,p_request) returning * into b;
 return b;
end;
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_centers()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('code',c.code,'enabled',c.enabled,'address',c.address,'latitude',c.latitude,'longitude',c.longitude,'members',coalesce((select jsonb_agg(p.email order by p.email) from smb_beta_private.profiles p where c.code=any(p.clubs) and not p.owner),'[]'::jsonb)) order by c.code) from smb_beta_private.bowling_centers c where c.selectable and c.deleted_at is null),'[]'::jsonb);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_profiles()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
return coalesce((select jsonb_agg(jsonb_build_object('email',p.email,'owner',p.owner,'enabled',p.enabled,'effective_enabled',smb_beta_private.profile_effective(p),'comment',p.private_comment,'clubs',p.clubs,'permissions',p.permissions,'registered',p.user_id is not null,'updated_at',p.updated_at,'google_linked',exists(select 1 from auth.identities i where i.user_id=p.user_id and i.provider='google'),'password_fallback',exists(select 1 from auth.users u where u.id=p.user_id and coalesce(u.encrypted_password,'')<>'') and not exists(select 1 from auth.identities i where i.user_id=p.user_id and i.provider='google'),'staff_grants',p.staff_grants,'staff_created_by',p.staff_created_by,'staff_home_center',p.staff_home_center,'staff_label',p.staff_label) order by p.owner desc,p.email) from smb_beta_private.profiles p),'[]'::jsonb);end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_save_center(p_code text, p_address text, p_latitude double precision, p_longitude double precision, p_members text[], p_create boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_code text:=upper(btrim(p_code)); v_address text:=btrim(coalesce(p_address,'')); result smb_beta_private.bowling_centers;
begin
 if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if v_code is null or char_length(v_code) not between 1 and 70 or v_code !~ '^[[:alnum:]][[:alnum:] ._()/-]*$' or v_code in ('STORE','PAPASHON LVIV','MISTO','УСІ') or char_length(v_address)>500 or p_create is null or p_members is null or ((p_latitude is null)<>(p_longitude is null)) or (p_latitude is not null and (p_latitude not between -85.051129 and 85.051129 or p_longitude not between -180 and 180)) then raise exception 'Проверьте название, адрес и точку на карте' using errcode='22023';end if;
 if exists(select 1 from unnest(p_members) e where e is null or not exists(select 1 from smb_beta_private.profiles p where p.email=e and not p.owner)) then raise exception 'Пользователь не найден';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-center:'||v_code,0));
 if p_create then
  insert into smb_beta_private.bowling_centers(code,address,latitude,longitude) values(v_code,v_address,p_latitude,p_longitude) returning * into result;
 else
  update smb_beta_private.bowling_centers set address=v_address,latitude=p_latitude,longitude=p_longitude,updated_at=now() where code=v_code and selectable and deleted_at is null returning * into result;
  if not found then raise exception 'Боулинг-центр не найден';end if;
 end if;
 update smb_beta_private.profiles p set clubs=array_append(p.clubs,v_code),updated_at=now() where (p.owner or p.email=any(p_members)) and not(v_code=any(p.clubs));
 update smb_beta_private.profiles p set clubs=array_remove(p.clubs,v_code),updated_at=now() where not p.owner and not(p.email=any(p_members)) and v_code=any(p.clubs);
 return jsonb_build_object('code',result.code,'address',result.address,'latitude',result.latitude,'longitude',result.longitude);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_save_profile(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
 declare e text:=lower(btrim(p_email)); p smb_beta_private.profiles;
 begin if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if e='bowlingblock.b@gmail.com' then raise exception 'Главный профиль нельзя изменить с этой страницы';end if;
 if e is null or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(e)>254 or e like '%@pinspotter.example.com' or p_clubs is null or p_permissions is null or p_enabled is null then raise exception 'Проверьте email и права';end if;
 if exists(select 1 from auth.users u where lower(u.email)=e and not exists(select 1 from smb_beta_private.profiles x where x.user_id=u.id and x.email=e)) then raise exception 'Email уже используется другой учётной записью';end if;
 insert into smb_beta_private.profiles(email,private_comment,clubs,permissions,enabled) values(e,coalesce(p_comment,''),p_clubs,p_permissions,p_enabled)
 on conflict(email) do update set private_comment=excluded.private_comment,clubs=excluded.clubs,permissions=excluded.permissions,enabled=excluded.enabled,updated_at=now() returning * into p;
 if p.user_id is not null then update public.beta_monitoring_users set active=smb_beta_private.profile_effective(p),profile_payload=smb_beta_private.profile_public(p) where user_id=p.user_id;end if;
 return jsonb_build_object('email',p.email,'registered',p.user_id is not null,'enabled',p.enabled);
 end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_save_profile_with_grants(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean, p_grants jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g record; perms text[]; result jsonb; clean jsonb:='{}'::jsonb; e text:=lower(btrim(p_email));
begin
 if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if p_grants is null or jsonb_typeof(p_grants)<>'object' or p_clubs is null then raise exception 'Проверьте права управляющего' using errcode='22023';end if;
 for g in select key,value from jsonb_each(p_grants) loop
  if not (g.key=any(p_clubs)) or not smb_beta_private.center_assignable(g.key) or jsonb_typeof(g.value)<>'array' then raise exception 'Центр управляющего не назначен' using errcode='22023';end if;
  if exists(select 1 from jsonb_array_elements(g.value) x where jsonb_typeof(x)<>'string') then raise exception 'Некорректные права' using errcode='22023';end if;
  select coalesce(array_agg(distinct x order by x),array[]::text[]) into perms from jsonb_array_elements_text(g.value) x;
  if not perms<@smb_beta_private.staff_grant_catalog(g.key) or exists(select 1 from unnest(perms) x where split_part(x,'.',2)<>'read' and not ((split_part(x,'.',1)||'.read')=any(perms))) then raise exception 'Права выходят за пределы клуба или отсутствует просмотр' using errcode='22023';end if;
  if cardinality(perms)>0 then clean:=clean||jsonb_build_object(g.key,to_jsonb(perms));end if;
 end loop;
 -- Existing owner-only profile RPC remains the single authority for ordinary profile writes.
 result:=smb_beta_private.f_smb_admin_save_profile(p_email,p_comment,p_clubs,p_permissions,p_enabled);
 update smb_beta_private.profiles set staff_grants=clean,updated_at=now() where email=e and not owner;
 return result||jsonb_build_object('staff_grants',clean);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_set_center_status(p_code text, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare c smb_beta_private.bowling_centers; n integer;begin
 if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if p_action is null or p_action not in ('enable','disable','delete') then raise exception 'Некорректное действие';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-center:'||p_code,0));
 select * into c from smb_beta_private.bowling_centers where code=p_code and selectable and deleted_at is null for update;
 if not found then raise exception 'Центр не найден';end if;
 update smb_beta_private.bowling_centers set enabled=p_action='enable',deleted_at=case when p_action='delete' then now() else null end,updated_at=now() where code=c.code returning * into c;
 if p_action='delete' then update smb_beta_private.profiles p set clubs=array_remove(p.clubs,c.code),updated_at=now() where c.code=any(p.clubs);
 else update smb_beta_private.profiles p set updated_at=now() where c.code=any(p.clubs);end if;
 get diagnostics n=row_count;
 
 return jsonb_build_object('code',c.code,'enabled',c.enabled,'deleted',c.deleted_at is not null,'affected_profiles',n);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_admin_set_user_enabled(p_email text, p_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare p smb_beta_private.profiles;begin
 if not smb_beta_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if p_enabled is null then raise exception 'Некорректный статус';end if;
 update smb_beta_private.profiles set enabled=p_enabled,updated_at=now() where email=lower(btrim(p_email)) and not owner returning * into p;
 if not found then raise exception 'Пользователь не найден';end if;
 return jsonb_build_object('email',p.email,'enabled',p.enabled,'effective_enabled',smb_beta_private.profile_effective(p));
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_manual_delete(p_center text, p_manual_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.beta_manuals; files text[]:=array[]::text[]; more text[]; n integer:=0; k integer:=0;
begin
 if not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(auth.uid(),p_center,'manuals.delete') then raise exception 'Нет доступа к удалению' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-manual:'||p_manual_id,0));
 select * into m from public.beta_manuals where manual_id=p_manual_id and bowling_center=p_center for update;
 if not found then raise exception 'Мануал не найден';end if;
 if m.pdf_object_path is not null then files:=array_append(files,m.pdf_object_path);end if;
 delete from public.beta_manuals where manual_id=p_manual_id and bowling_center=p_center;
 if not exists(select 1 from public.beta_manuals where manual_id=p_manual_id) then
  select coalesce(array_agg(image_object_path) filter(where image_object_path is not null),array[]::text[]) into more from public.beta_schemes where manual_id=p_manual_id;files:=files||more;
  delete from public.beta_scheme_parts p using public.beta_schemes s where p.scheme_id=s.scheme_id and s.manual_id=p_manual_id;get diagnostics k=row_count;
  delete from public.beta_schemes where manual_id=p_manual_id;get diagnostics n=row_count;
 end if;
 return jsonb_build_object('ok',true,'removed_schemes',n,'removed_markers',k,'files',to_jsonb(files));
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_manual_save(p_center text, p_manual_id text, p_name text, p_pdf_url text, p_pdf_path text, p_create boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m public.beta_manuals; old_path text; v_name text:=btrim(coalesce(p_name,'')); v_url text:=nullif(btrim(p_pdf_url),''); v_path text:=nullif(btrim(p_pdf_path),'');
begin
 if p_create is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(auth.uid(),p_center,case when p_create then 'manuals.create' else 'manuals.edit' end) then raise exception 'Нет доступа к мануалу' using errcode='42501';end if;
 if p_manual_id is null or char_length(p_manual_id) not between 1 and 100 or char_length(v_name) not between 1 and 250 or (v_url is not null and (char_length(v_url)>2048 or v_url !~ '^https://[^[:space:]]+$')) or (v_url is not null and v_path is not null) then raise exception 'Проверьте название и PDF';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-manual:'||p_manual_id,0));
 select * into m from public.beta_manuals where manual_id=p_manual_id and bowling_center=p_center for update;
 if found then
  if p_create then
   if m.name is not distinct from v_name and m.pdf_url is not distinct from v_url and m.pdf_object_path is not distinct from v_path then return to_jsonb(m);end if;
   raise exception 'Мануал уже существует';
  end if;
  old_path:=m.pdf_object_path;
  if not smb_beta_private.validate_manual_asset(v_path,old_path,'pdf') then raise exception 'Файл PDF не найден или недоступен';end if;
  update public.beta_manuals set name=v_name,pdf_url=v_url,pdf_object_path=v_path where manual_id=p_manual_id and bowling_center=p_center returning * into m;
 else
  if not p_create or p_manual_id !~ '^[0-9a-f-]{36}$' or exists(select 1 from public.beta_manuals where manual_id=p_manual_id) or not smb_beta_private.validate_manual_asset(v_path,null,'pdf') then raise exception 'Некорректный новый мануал или файл';end if;
  insert into public.beta_manuals(manual_id,name,bowling_center,pdf_url,pdf_object_path) values(p_manual_id,v_name,p_center,v_url,v_path) returning * into m;
 end if;
 return to_jsonb(m)||jsonb_build_object('old_path',case when old_path is distinct from v_path then old_path else null end);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_my_profile()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select coalesce((select smb_beta_private.profile_public(p)||jsonb_build_object('enabled',smb_beta_private.profile_effective(p) and smb_beta_private.session_valid(p.user_id)) from smb_beta_private.profiles p where p.user_id=auth.uid()),'null'::jsonb)
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_my_profile_row()
 RETURNS TABLE(personal boolean, owner boolean, enabled boolean, clubs text[], permissions text[], email text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select true,p.owner,smb_beta_private.profile_effective(p) and smb_beta_private.session_valid(p.user_id),smb_beta_private.active_clubs(p.clubs),p.permissions,p.email from smb_beta_private.profiles p where p.user_id=auth.uid()$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_profile_allowed(p_center text, p_permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select smb_beta_private.can_user(auth.uid(),p_center,p_permission)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_scheme_delete(p_center text, p_manual_id text, p_scheme_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.beta_schemes; f jsonb; v_manual text; v_scheme text; n integer;
begin
 if not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(auth.uid(),p_center,'manuals.delete') then raise exception 'Нет доступа к удалению' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-manual:'||p_manual_id,0));
 perform 1 from public.beta_manuals where manual_id=p_manual_id and bowling_center=p_center for update;
 if not found then raise exception 'Мануал не найден';end if;
 select * into s from public.beta_schemes where scheme_id=p_scheme_id and manual_id=p_manual_id;if not found then raise exception 'Схема не найдена';end if;
 f:=smb_beta_private.manual_fork(p_center,p_manual_id,p_scheme_id);v_manual:=f->>'manual_id';v_scheme:=f->>'scheme_id';
 delete from public.beta_scheme_parts where scheme_id=v_scheme;get diagnostics n=row_count;
 delete from public.beta_schemes where scheme_id=v_scheme and manual_id=v_manual;
 return jsonb_build_object('ok',true,'manual_id',v_manual,'removed_markers',n,'files',case when s.image_object_path is not null then jsonb_build_array(s.image_object_path) else '[]'::jsonb end);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_smb_scheme_save(p_center text, p_manual_id text, p_scheme_id text, p_name text, p_image_url text, p_image_path text, p_create boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.beta_schemes; f jsonb; v_manual text; v_scheme text; old_path text; v_name text:=btrim(coalesce(p_name,'')); v_url text:=nullif(btrim(p_image_url),''); v_path text:=nullif(btrim(p_image_path),'');
begin
 if p_create is null or not smb_beta_private.center_exists(p_center) or not smb_beta_private.can_user(auth.uid(),p_center,case when p_create then 'manuals.create' else 'manuals.edit' end) then raise exception 'Нет доступа к схеме' using errcode='42501';end if;
 if p_scheme_id is null or char_length(p_scheme_id) not between 1 and 100 or char_length(v_name) not between 1 and 250 or (v_url is not null and (char_length(v_url)>2048 or v_url !~ '^https://[^[:space:]]+$')) or ((v_url is null)=(v_path is null)) then raise exception 'Проверьте название и изображение схемы';end if;
 perform pg_advisory_xact_lock(hashtextextended('smb-manual:'||p_manual_id,0));
 perform 1 from public.beta_manuals where manual_id=p_manual_id and bowling_center=p_center for update;
 if not found then raise exception 'Мануал не найден';end if;
 select * into s from public.beta_schemes where scheme_id=p_scheme_id;
 if p_create then
  if found or p_scheme_id !~ '^[0-9a-f-]{36}$' then raise exception 'Схема уже существует';end if;
 else
  if not found or s.manual_id<>p_manual_id then raise exception 'Схема не найдена';end if;
  old_path:=s.image_object_path;
 end if;
 if not smb_beta_private.validate_manual_asset(v_path,old_path,'image') then raise exception 'Файл изображения не найден или недоступен';end if;
 f:=smb_beta_private.manual_fork(p_center,p_manual_id,p_scheme_id);
 v_manual:=f->>'manual_id';v_scheme:=f->>'scheme_id';
 if p_create then insert into public.beta_schemes(scheme_id,manual_id,name,image_url,image_object_path) values(v_scheme,v_manual,v_name,v_url,v_path) returning * into s;
 else update public.beta_schemes set name=v_name,image_url=v_url,image_object_path=v_path where scheme_id=v_scheme and manual_id=v_manual returning * into s;end if;
 return to_jsonb(s)||jsonb_build_object('old_path',case when old_path is distinct from v_path then old_path else null end);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_create_part(p_user uuid, p_center text, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 n text; normalized text; lib_number text; lib_url text; matches integer; existing public.beta_club_parts%rowtype; new_id text; result jsonb;
begin
 if p_center is null or not smb_beta_private.center_exists(p_center) or p_user is null or p_request is null then raise exception 'Недопустимый клуб или запрос'; end if;
 if not smb_beta_private.can_user(p_user,p_center,'stock.create') then raise exception 'Нет доступа к клубу'; end if;
 n=upper(btrim(coalesce(p_number,'')));
 normalized=regexp_replace(lower(n),'[^[:alnum:]]','','g');
 if length(n)>100 or length(normalized)=0 or position('|' in n)>0 then raise exception 'Некорректный номер запчасти'; end if;
 if p_quantity is null or p_quantity<0 or p_quantity>1000000 then raise exception 'Введите количество от 0 до 1000000'; end if;
 if (p_photo_id is null) <> (p_photo_format is null) or (p_photo_id is not null and (p_photo_id <> 'BOWLING/smb-stock-'||p_user::text||'-'||p_request::text or p_photo_format not in ('jpg','jpeg','png','webp'))) then raise exception 'Некорректная фотография'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into existing from public.beta_club_parts where create_request_id=p_request;
 if found then
  if existing.created_by is distinct from p_user or existing.bowling_center<>p_center then raise exception 'Недопустимый идентификатор запроса'; end if;
  select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=existing.part_id and s.bowling_center=p_center;
  return result;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||normalized,0));
 select l.part_number,l.image_url into lib_number,lib_url from public.beta_parts_library l where lower(btrim(l.part_number))=lower(n) order by l.part_number limit 1;
 if not found then
  select count(*) into matches from public.beta_parts_library l where regexp_replace(lower(btrim(l.part_number)),'[^[:alnum:]]','','g')=normalized;
  if matches=1 then select l.part_number,l.image_url into lib_number,lib_url from public.beta_parts_library l where regexp_replace(lower(btrim(l.part_number)),'[^[:alnum:]]','','g')=normalized; end if;
 end if;
 n=coalesce(lib_number,n);
 if exists(select 1 from public.beta_club_parts c where c.bowling_center=p_center and regexp_replace(lower(btrim(c.part_number)),'[^[:alnum:]]','','g')=normalized) or
 exists(select 1 from public.beta_club_parts_stock c where c.bowling_center=p_center and regexp_replace(lower(btrim(c.part_number)),'[^[:alnum:]]','','g')=normalized) then raise exception 'Такая запчасть уже есть в клубе'; end if;
 new_id=p_center||'|'||n;
 insert into public.beta_club_parts(part_id,part_number,bowling_center,image_url,photo_source,photo_public_id,photo_format,create_request_id,created_by)
 values(new_id,n,p_center,case when p_photo_id is null then lib_url else null end,case when p_photo_id is not null then 'Своє фото' when lib_url is not null then 'Картинка з бібліотеки' else 'Без фото' end,p_photo_id,p_photo_format,p_request,p_user);
 if p_quantity>0 then
  insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,created_by)
  values(p_request::text,now(),true,new_id,p_center,'Надходження',p_quantity,p_user);
 end if;
 select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=new_id and s.bowling_center=p_center;
 return result;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_delete_part(p_user uuid, p_center text, p_part_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n text; normalized text; asset text; removed_ops integer; removed_parts integer;
begin
 if p_user is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_part_id is null or split_part(p_part_id,'|',1)<>p_center or length(p_part_id)>160 or position('|' in p_part_id)=0 then raise exception 'Некорректная запчасть'; end if;
 if not smb_beta_private.can_user(p_user,p_center,'stock.delete') then raise exception 'Нет доступа к клубу'; end if;
 select c.part_number into n from public.beta_club_parts c where c.part_id=p_part_id and c.bowling_center=p_center;
 n=coalesce(n,substring(p_part_id from position('|' in p_part_id)+1));
 normalized=regexp_replace(lower(btrim(n)),'[^[:alnum:]]','','g');
 perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||normalized,0));
 select c.photo_public_id into asset from public.beta_club_parts c where c.part_id=p_part_id and c.bowling_center=p_center for update;
 delete from public.beta_part_operations o where o.part_id=p_part_id and o.bowling_center=p_center;
 get diagnostics removed_ops=row_count;
 delete from public.beta_club_parts c where c.part_id=p_part_id and c.bowling_center=p_center;
 get diagnostics removed_parts=row_count;
 return jsonb_build_object('ok',true,'removed_parts',removed_parts,'removed_operations',removed_ops,'photo_id',asset);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_edit_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_request uuid, p_patch jsonb, p_create boolean DEFAULT false, p_photo_id text DEFAULT NULL::text, p_photo_format text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare ord public.beta_part_orders%rowtype; prior public.beta_part_order_edits%rowtype; x record; delta bigint; n text; norm text; oldnorm text; candidate text; candidates integer; stock jsonb; saved jsonb; digest text; part_created boolean:=false;
begin
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_order_id is null or length(p_order_id)>160 or p_revision is null or p_create is null then raise exception 'Некорректный запрос';end if;
 if not smb_beta_private.can_user(p_user,p_center,'orders.edit') then raise exception 'Нет доступа к клубу';end if;
 if p_patch is null or jsonb_typeof(p_patch)<>'object' or not (p_patch ?& array['part_number','requested_quantity','requested_at','ordered_quantity','ordered_at','received_quantity','received_at','currency','unit_price','total_amount']) or exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('part_number','requested_quantity','requested_at','ordered_quantity','ordered_at','received_quantity','received_at','currency','unit_price','total_amount')) then raise exception 'Некорректные поля заказа';end if;
 select * into x from jsonb_to_record(p_patch) as a(part_number text,requested_quantity integer,requested_at timestamp without time zone,ordered_quantity integer,ordered_at timestamp without time zone,received_quantity integer,received_at timestamp without time zone,currency text,unit_price numeric,total_amount numeric);
 n=btrim(x.part_number);norm=regexp_replace(lower(n),'[^[:alnum:]]','','g');digest=encode(sha256(convert_to(p_patch::text,'UTF8')),'hex');
 if n is null or length(n)>100 or length(norm)=0 or n like '%|%' or x.currency is null or x.currency not in ('USD','EUR','UAH') or coalesce(x.requested_quantity,0)<0 or coalesce(x.ordered_quantity,0)<0 or coalesce(x.received_quantity,0)<0 or coalesce(x.unit_price,0)<0 or coalesce(x.total_amount,0)<0 then raise exception 'Проверьте данные заказа';end if;
 if coalesce(x.received_quantity,0)>0 and coalesce(x.ordered_quantity,0)<1 then raise exception 'Сначала укажите заказанное количество';end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into prior from public.beta_part_order_edits where request_id=p_request;
 if found then
  if prior.actor<>p_user or prior.order_id<>p_order_id or prior.bowling_center<>p_center or prior.patch_digest<>digest then raise exception 'Идентификатор редактирования уже использован';end if;
  select to_jsonb(o) into saved from public.beta_part_orders o where o.order_id=p_order_id and o.bowling_center=p_center;
  if saved is null then raise exception 'Изменение уже проведено, заказ удалён';end if;
  if prior.part_id is not null then select to_jsonb(s) into stock from public.beta_club_parts_stock s where s.part_id=prior.part_id and s.bowling_center=p_center;end if;
  return jsonb_build_object('ok',true,'order',saved,'part',stock,'replayed',true);
 end if;
 if exists(select 1 from public.beta_part_order_receipts where request_id=p_request) or exists(select 1 from public.beta_part_operations where operation_id=p_request::text) or exists(select 1 from public.beta_club_parts where create_request_id=p_request) then raise exception 'Идентификатор операции уже использован';end if;
 select * into ord from public.beta_part_orders where order_id=p_order_id and bowling_center=p_center for update;
 if not found then raise exception 'Заказ не найден';end if;
 if ord.revision<>p_revision then raise exception 'Заказ изменился. Обновите карточку';end if;
 oldnorm=regexp_replace(lower(btrim(ord.part_number)),'[^[:alnum:]]','','g');
 if coalesce(ord.received_quantity,0)>0 and oldnorm<>norm then raise exception 'После приёмки нельзя менять номер на другую запчасть без переноса складских операций';end if;
 delta=coalesce(x.received_quantity,0)::bigint-coalesce(ord.received_quantity,0)::bigint;
 if abs(delta)>1000000 then raise exception 'Измените количество не более чем на 1000000 за один раз';end if;
 if delta<>0 and not smb_beta_private.can_user(p_user,p_center,'orders.receive') then raise exception 'Нет доступа к приёмке' using errcode='42501';end if;
 if delta<>0 then
  perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||norm,0));
  select count(*),min(s.part_id) into candidates,candidate from public.beta_club_parts_stock s where s.bowling_center=p_center and lower(btrim(s.part_number))=lower(n);
  if candidates=0 then select count(*),min(s.part_id) into candidates,candidate from public.beta_club_parts_stock s where s.bowling_center=p_center and regexp_replace(lower(btrim(s.part_number)),'[^[:alnum:]]','','g')=norm;end if;
  if candidates>1 then raise exception 'Найдено несколько складских карточек с этим номером';end if;
  if candidates=0 then
   if delta<0 then raise exception 'Запчасть отсутствует на складе, отрицательную корректировку провести нельзя';end if;
   if not p_create then return jsonb_build_object('needs_part',true,'part_number',n,'order_id',p_order_id,'revision',ord.revision,'quantity',delta);end if;
   stock=smb_beta_private.f_stock_create_part(p_user,p_center,n,delta::int,p_request,p_photo_id,p_photo_format);candidate=stock->>'part_id';part_created=true;
   if candidate is null then raise exception 'Не удалось создать запчасть';end if;
  else
   insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,equipment_id,created_by)
   values(p_request::text,now(),true,candidate,p_center,case when delta>0 then 'Переоблік плюс' else 'Переоблік мінус' end,abs(delta)::int,null,p_user);
   select to_jsonb(s) into stock from public.beta_club_parts_stock s where s.part_id=candidate and s.bowling_center=p_center;
  end if;
  if not exists(select 1 from public.beta_part_operations where operation_id=p_request::text and part_id=candidate and bowling_center=p_center) then raise exception 'Корректировка склада не создана';end if;
 end if;
 update public.beta_part_orders set part_number=n,requested_quantity=x.requested_quantity,requested_at=x.requested_at,ordered_quantity=x.ordered_quantity,ordered_at=x.ordered_at,received_quantity=x.received_quantity,received_at=x.received_at,currency=x.currency,unit_price=x.unit_price,total_amount=x.total_amount where order_id=p_order_id and bowling_center=p_center returning to_jsonb(part_orders) into saved;
 insert into public.beta_part_order_edits(request_id,order_id,bowling_center,part_id,quantity_delta,patch_digest,actor) values(p_request,p_order_id,p_center,candidate,delta::int,digest,p_user);
 return jsonb_build_object('ok',true,'order',saved,'part',stock,'part_created',part_created);
end;$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_receive_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_quantity integer, p_request uuid, p_received_at timestamp without time zone, p_create boolean DEFAULT false, p_photo_id text DEFAULT NULL::text, p_photo_format text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 ord public.beta_part_orders%rowtype; prior public.beta_part_order_receipts%rowtype; n text; norm text; candidate text; candidates integer; stock jsonb; saved jsonb; part_created boolean:=false;
begin
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_order_id is null or length(p_order_id)>160 then raise exception 'Некорректный запрос'; end if;
 if not smb_beta_private.can_user(p_user,p_center,'orders.receive') then raise exception 'Нет доступа к клубу'; end if;
 if p_revision is null or p_quantity is null or p_quantity<1 or p_quantity>1000000 or p_received_at is null or p_create is null then raise exception 'Укажите количество и дату приёмки'; end if;
 if (p_photo_id is not null or p_photo_format is not null) and not p_create then raise exception 'Некорректная фотография'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into prior from public.beta_part_order_receipts where request_id=p_request;
 if found then
  if prior.actor<>p_user or prior.order_id<>p_order_id or prior.bowling_center<>p_center or prior.quantity<>p_quantity or prior.received_at<>p_received_at then raise exception 'Идентификатор приёмки уже использован'; end if;
  select to_jsonb(o) into saved from public.beta_part_orders o where o.order_id=p_order_id and o.bowling_center=p_center;
  if saved is null then raise exception 'Приёмка уже проведена, заказ удалён'; end if;
  select to_jsonb(s) into stock from public.beta_club_parts_stock s where s.part_id=prior.part_id and s.bowling_center=p_center;
  return jsonb_build_object('ok',true,'order',saved,'part',coalesce(stock,jsonb_build_object('part_id',prior.part_id,'bowling_center',p_center)),'replayed',true);
 end if;
 if exists(select 1 from public.beta_part_operations where operation_id=p_request::text) or exists(select 1 from public.beta_club_parts where create_request_id=p_request) then raise exception 'Идентификатор операции уже использован'; end if;
 select * into ord from public.beta_part_orders where order_id=p_order_id and bowling_center=p_center for update;
 if not found then raise exception 'Заказ не найден'; end if;
 if ord.revision<>p_revision then raise exception 'Заказ изменился. Обновите карточку'; end if;
 if coalesce(ord.ordered_quantity,0)<1 then raise exception 'Сначала оформите заказ'; end if;
 if coalesce(ord.received_quantity,0)::bigint+p_quantity>2147483647 then raise exception 'Слишком большое количество'; end if;
 n=btrim(ord.part_number);norm=regexp_replace(lower(n),'[^[:alnum:]]','','g');
 if n is null or length(norm)=0 or n like '%|%' then raise exception 'Некорректный номер запчасти'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||norm,0));
 select count(*),min(s.part_id) into candidates,candidate from public.beta_club_parts_stock s where s.bowling_center=p_center and lower(btrim(s.part_number))=lower(n);
 if candidates=0 then select count(*),min(s.part_id) into candidates,candidate from public.beta_club_parts_stock s where s.bowling_center=p_center and regexp_replace(lower(btrim(s.part_number)),'[^[:alnum:]]','','g')=norm; end if;
 if candidates>1 then raise exception 'Найдено несколько складских карточек с этим номером'; end if;
 if candidates=0 then
  if not p_create then return jsonb_build_object('needs_part',true,'part_number',n,'order_id',p_order_id,'revision',ord.revision,'quantity',p_quantity);end if;
  stock=smb_beta_private.f_stock_create_part(p_user,p_center,n,p_quantity,p_request,p_photo_id,p_photo_format);
  candidate=stock->>'part_id';part_created=true;
 else
  stock=smb_beta_private.f_stock_receive_part(p_user,p_center,candidate,p_quantity,p_request);
 end if;
 if candidate is null or stock->>'part_id' is distinct from candidate then raise exception 'Не удалось подтвердить приход';end if;
 update public.beta_part_operations set occurred_at=p_received_at at time zone 'Europe/Kyiv',time_known=true where operation_id=p_request::text and bowling_center=p_center and part_id=candidate;
 if not found then raise exception 'Операция прихода не создана';end if;
 update public.beta_part_orders set received_quantity=coalesce(ord.received_quantity,0)+p_quantity,received_at=p_received_at where order_id=p_order_id and bowling_center=p_center returning to_jsonb(part_orders) into saved;
 insert into public.beta_part_order_receipts(request_id,order_id,bowling_center,part_id,quantity,received_at,actor) values(p_request,p_order_id,p_center,candidate,p_quantity,p_received_at,p_user);
 return jsonb_build_object('ok',true,'order',saved,'part',stock,'part_created',part_created);
end;$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_receive_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.beta_part_operations%rowtype; n text; normalized text; available bigint; result jsonb;
begin
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_part_id is null or split_part(p_part_id,'|',1)<>p_center or position('|' in p_part_id)=0 then raise exception 'Некорректная запчасть'; end if;
 if not smb_beta_private.can_user(p_user,p_center,'stock.receive') then raise exception 'Нет доступа к клубу'; end if;
 if p_quantity is null or p_quantity<1 or p_quantity>1000000 then raise exception 'Укажите количество'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into existing from public.beta_part_operations o where o.operation_id=p_request::text;
 if found then
  if existing.created_by is distinct from p_user or existing.bowling_center<>p_center or existing.part_id<>p_part_id or existing.operation_type<>'Надходження' or existing.quantity<>p_quantity or existing.equipment_id is not null then raise exception 'Недопустимый идентификатор операции'; end if;
  select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=p_part_id and s.bowling_center=p_center;
  return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center',p_center,'stock_quantity',0));
 end if;
 select c.part_number into n from public.beta_club_parts c where c.part_id=p_part_id and c.bowling_center=p_center;
 n=coalesce(n,substring(p_part_id from position('|' in p_part_id)+1));
 normalized=regexp_replace(lower(btrim(n)),'[^[:alnum:]]','','g');
 perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||normalized,0));
 select stock_quantity into available from public.beta_club_parts_stock where part_id=p_part_id and bowling_center=p_center;
 if not found then raise exception 'Запчасть не найдена'; end if;
 insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,equipment_id,created_by)
 values(p_request::text,now(),true,p_part_id,p_center,'Надходження',p_quantity,null,p_user);
 select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=p_part_id and s.bowling_center=p_center;
 return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center',p_center,'stock_quantity',0));
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_stock_take_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_equipment text, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.beta_part_operations%rowtype; n text; normalized text; available bigint; result jsonb;
begin
 p_equipment:=smb_beta_private.normalize_lane_equipment(p_equipment);
 if p_user is null or p_request is null or p_center is null or not smb_beta_private.center_exists(p_center) or p_part_id is null or split_part(p_part_id,'|',1)<>p_center or position('|' in p_part_id)=0 then raise exception 'Некорректная запчасть'; end if;
 if not smb_beta_private.can_user(p_user,p_center,'stock.take') then raise exception 'Нет доступа к клубу'; end if;
 if p_quantity is null or p_quantity<1 or p_quantity>1000000 or p_equipment is null or btrim(p_equipment)='' then raise exception 'Укажите количество и оборудование'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into existing from public.beta_part_operations o where o.operation_id=p_request::text;
 if found then
  if existing.created_by is distinct from p_user or existing.bowling_center<>p_center or existing.part_id<>p_part_id or existing.operation_type<>'Взято' or existing.quantity<>p_quantity or existing.equipment_id is distinct from p_equipment then raise exception 'Недопустимый идентификатор операции'; end if;
  select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=p_part_id and s.bowling_center=p_center;
  return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center',p_center,'stock_quantity',0));
 end if;
 select c.part_number into n from public.beta_club_parts c where c.part_id=p_part_id and c.bowling_center=p_center;
 n=coalesce(n,substring(p_part_id from position('|' in p_part_id)+1));
 normalized=regexp_replace(lower(btrim(n)),'[^[:alnum:]]','','g');
 perform pg_advisory_xact_lock(hashtextextended(p_center||'|'||normalized,0));
 if not exists(select 1 from public.beta_club_equipment_options e where e.bowling_center=p_center and e.equipment_id=p_equipment) then raise exception 'Оборудование не входит в настройки клуба'; end if;
 select stock_quantity into available from public.beta_club_parts_stock where part_id=p_part_id and bowling_center=p_center;
 if not found then raise exception 'Запчасть не найдена'; end if;
 if available<p_quantity then raise exception 'Недостаточный остаток. В наличии: %',available; end if;
 insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,equipment_id,created_by)
 values(p_request::text,now(),true,p_part_id,p_center,'Взято',p_quantity,p_equipment,p_user);
 select to_jsonb(s) into result from public.beta_club_parts_stock s where s.part_id=p_part_id and s.bowling_center=p_center;
 return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center',p_center,'stock_quantity',0));
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_store_create_part(p_user uuid, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n text; norm text; lib_number text; lib_url text; matches int; existing public.beta_store_parts%rowtype; new_id text; result jsonb;
begin
 if p_user is null or p_request is null or not smb_beta_private.can_user(p_user,'STORE','store.create') then raise exception 'Нет доступа к магазину';end if;
 n=upper(btrim(coalesce(p_number,'')));norm=regexp_replace(lower(n),'[^[:alnum:]]','','g');
 if length(n)>100 or length(norm)=0 or position('|' in n)>0 or p_quantity is null or p_quantity<0 or p_quantity>1000000 then raise exception 'Проверьте номер и количество';end if;
 if (p_photo_id is null)<>(p_photo_format is null) or (p_photo_id is not null and (p_photo_id<>'BOWLING/smb-stock-'||p_user::text||'-'||p_request::text or p_photo_format not in ('jpg','jpeg','png','webp'))) then raise exception 'Некорректная фотография';end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into existing from public.beta_store_parts where create_request_id=p_request;
 if found then
  if existing.created_by is distinct from p_user then raise exception 'Недопустимый идентификатор запроса';end if;
  select to_jsonb(s) into result from public.beta_store_parts_stock s where s.part_id=existing.part_id;return result;
 end if;
 if exists(select 1 from public.beta_club_parts where create_request_id=p_request) or exists(select 1 from public.beta_part_operations where operation_id=p_request::text) then raise exception 'Идентификатор запроса уже использован';end if;
 perform pg_advisory_xact_lock(hashtextextended('STORE|'||norm,0));
 if exists(select 1 from public.beta_store_parts_stock s where regexp_replace(lower(btrim(s.part_number)),'[^[:alnum:]]','','g')=norm) then raise exception 'Такая запчасть уже есть в магазине';end if;
 select l.part_number,l.image_url into lib_number,lib_url from public.beta_parts_library l where lower(btrim(l.part_number))=lower(n) order by l.part_number limit 1;
 if not found then select count(*) into matches from public.beta_parts_library l where regexp_replace(lower(btrim(l.part_number)),'[^[:alnum:]]','','g')=norm;if matches=1 then select l.part_number,l.image_url into lib_number,lib_url from public.beta_parts_library l where regexp_replace(lower(btrim(l.part_number)),'[^[:alnum:]]','','g')=norm;end if;end if;
 n=coalesce(lib_number,n);new_id='STORE|'||n;
 insert into public.beta_store_parts(part_id,part_number,bowling_center,image_url,photo_source,photo_public_id,photo_format,create_request_id,created_by)
 values(new_id,n,'STORE',case when p_photo_id is null then lib_url else null end,case when p_photo_id is not null then 'Своє фото' when lib_url is not null then 'Картинка з бібліотеки' else 'Без фото' end,p_photo_id,p_photo_format,p_request,p_user);
 if p_quantity>0 then insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,created_by) values(p_request::text,now(),true,new_id,'STORE','Надходження',p_quantity,p_user);end if;
 select to_jsonb(s) into result from public.beta_store_parts_stock s where s.part_id=new_id;return result;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_store_customer_key(p_value text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select case when btrim(coalesce(p_value,'')) ~ '^[+0-9(). -]+$' and length(regexp_replace(p_value,'[^0-9]','','g'))>=6 then
   'phone:'||case when regexp_replace(p_value,'[^0-9]','','g') ~ '^0[0-9]{9}$' then '38'||regexp_replace(p_value,'[^0-9]','','g') else regexp_replace(p_value,'[^0-9]','','g') end
 else 'name:'||lower(regexp_replace(btrim(coalesce(p_value,'')),'[[:space:]]+',' ','g')) end
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_store_delete_part(p_user uuid, p_part_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare asset text;norm text;removed_ops int;removed_parts int;
begin
 if p_user is null or not smb_beta_private.can_user(p_user,'STORE','store.delete') then raise exception 'Нет доступа к магазину';end if;
 if p_part_id is null or split_part(p_part_id,'|',1)<>'STORE' or position('|' in p_part_id)=0 then raise exception 'Некорректная запчасть';end if;
 norm=regexp_replace(lower(btrim(substring(p_part_id from position('|' in p_part_id)+1))),'[^[:alnum:]]','','g');perform pg_advisory_xact_lock(hashtextextended('STORE|'||norm,0));
 select photo_public_id into asset from public.beta_store_parts where part_id=p_part_id for update;
 delete from public.beta_part_operations where bowling_center='STORE' and part_id=p_part_id;get diagnostics removed_ops=row_count;
 delete from public.beta_store_parts where part_id=p_part_id;get diagnostics removed_parts=row_count;
 return jsonb_build_object('ok',true,'removed_operations',removed_ops,'removed_parts',removed_parts,'photo_id',asset);
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.f_store_move_part(p_user uuid, p_part_id text, p_quantity integer, p_request uuid, p_action text, p_buyer text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.beta_part_operations%rowtype; n text; norm text; available numeric; result jsonb; customer text; customer_key text; operation text;
begin
 if p_user is null or p_request is null or not smb_beta_private.can_user(p_user,'STORE',case when p_action='take' then 'store.take' else 'store.receive' end) then raise exception 'Нет доступа к магазину';end if;
 if p_part_id is null or split_part(p_part_id,'|',1)<>'STORE' or position('|' in p_part_id)=0 or p_quantity is null or p_quantity<1 or p_quantity>1000000 or p_action not in ('take','receive') or p_action is null then raise exception 'Проверьте запчасть и количество';end if;
 operation=case when p_action='take' then 'Взято' else 'Надходження' end;
 if p_action='take' then customer=btrim(coalesce(p_buyer,''));if length(customer)<1 or length(customer)>160 then raise exception 'Введите имя или номер телефона покупателя';end if;customer_key=smb_beta_private.f_store_customer_key(customer);end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-request:'||p_request::text,0));
 select * into existing from public.beta_part_operations where operation_id=p_request::text;
 if found then
  if existing.created_by is distinct from p_user or existing.bowling_center<>'STORE' or existing.part_id<>p_part_id or existing.quantity<>p_quantity or existing.operation_type<>operation or (p_action='take' and smb_beta_private.f_store_customer_key(existing.buyer) is distinct from customer_key) then raise exception 'Недопустимый идентификатор операции';end if;
  select to_jsonb(s) into result from public.beta_store_parts_stock s where s.part_id=p_part_id;return result;
 end if;
 n=substring(p_part_id from position('|' in p_part_id)+1);norm=regexp_replace(lower(btrim(n)),'[^[:alnum:]]','','g');perform pg_advisory_xact_lock(hashtextextended('STORE|'||norm,0));
 select stock_quantity into available from public.beta_store_parts_stock where part_id=p_part_id;if not found then raise exception 'Запчасть не найдена';end if;
 if p_action='take' and available<p_quantity then raise exception 'Недостаточно запчастей';end if;
 if p_action='take' then insert into public.beta_store_customers(customer_key,label) values(customer_key,customer) on conflict on constraint store_customers_pkey do nothing;select c.label into customer from public.beta_store_customers c where c.customer_key=smb_beta_private.f_store_customer_key(p_buyer);end if;
 insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,buyer,created_by) values(p_request::text,now(),true,p_part_id,'STORE',operation,p_quantity,customer,p_user);
 select to_jsonb(s) into result from public.beta_store_parts_stock s where s.part_id=p_part_id;return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center','STORE','stock_quantity',0));
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.active_clubs(p_clubs text[])
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select coalesce(array_agg(x.code order by x.ord),array[]::text[]) from unnest(p_clubs) with ordinality x(code,ord) join smb_beta_private.bowling_centers c on c.code=x.code where c.selectable and c.enabled and c.deleted_at is null$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.can_center(actor uuid, center text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select coalesce((select smb_beta_private.session_valid(actor) and smb_beta_private.profile_effective(p) and smb_beta_private.center_exists(center) and center=any(clubs) from smb_beta_private.profiles p where user_id=actor),exists(select 1 from public.beta_monitoring_users u where u.user_id=actor and u.active and smb_beta_private.legacy_role_allowed(u.access_role) and smb_beta_private.center_not_disabled(center) and (u.access_role='ceo' or u.access_role='bb' and center='BLOCKBUSTER' or u.access_role='sm' and center='SKYMALL')))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.can_user(actor uuid, center text, permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce((select smb_beta_private.session_valid(actor) and smb_beta_private.profile_effective(p) and (center is null or center='STORE' or (smb_beta_private.center_exists(center) and center=any(p.clubs))) and (p.owner or (permission=any(p.permissions) and (split_part(permission,'.',2)='read' or split_part(permission,'.',1)='settings' or (split_part(permission,'.',1)||'.read')=any(p.permissions)))) from smb_beta_private.profiles p where p.user_id=actor),
 exists(select 1 from public.beta_monitoring_users u where u.user_id=actor and u.active and smb_beta_private.legacy_role_allowed(u.access_role) and smb_beta_private.center_not_disabled(center) and u.access_role in ('ceo','bb','sm') and (center is null or center='STORE' or u.access_role='ceo' or u.access_role='bb' and center='BLOCKBUSTER' or u.access_role='sm' and center='SKYMALL')
 and (permission<>'settings.lanes' or u.access_role='ceo')))
 $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.center_assignable(p_center text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select exists(select 1 from smb_beta_private.bowling_centers c where c.code=p_center and c.selectable and c.deleted_at is null)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.center_exists(p_center text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select exists(select 1 from smb_beta_private.bowling_centers c where c.code=p_center and c.selectable and c.enabled and c.deleted_at is null)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.center_not_disabled(p_center text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select not exists(select 1 from smb_beta_private.bowling_centers c where c.code=p_center and c.selectable and (not c.enabled or c.deleted_at is not null))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.directory_owner_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select p.user_id from smb_beta_private.profiles p where p.owner and p.enabled and smb_beta_private.explicit_page_access('bowling-centers.read',null) limit 1
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.explicit_page_access(permission text, center text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select exists(select 1 from smb_beta_private.f_smb_my_profile_row() p where p.personal and p.enabled and (p.owner or (permission=any(p.permissions) and (split_part(permission,'.',1)||'.read')=any(p.permissions) and (center is null or center=any(p.clubs)))))
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.guard_billiard_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if current_user='authenticated' then
  if tg_op='INSERT' then
   if not smb_beta_private.explicit_page_access('reserve.create','LUCKY STRIKE KH') then raise exception using errcode='42501',message='Нет права создавать брони.';end if;
  elsif new.deleted is distinct from old.deleted then
   if old.deleted or not new.deleted or not smb_beta_private.explicit_page_access('reserve.delete','LUCKY STRIKE KH') or (new.date,new.table_no,new.start_min,new.end_min,new.name,new.phone,new.comment,new.status) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.name,old.phone,old.comment,old.status) then raise exception using errcode='42501',message='Нет права отменять бронь.';end if;
  elsif not smb_beta_private.explicit_page_access('reserve.edit','LUCKY STRIKE KH') then raise exception using errcode='42501',message='Нет права редактировать бронь.';end if;
 end if;
 if tg_op='INSERT' or (new.date,new.table_no,new.start_min,new.end_min,new.deleted) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.deleted) then
  if not new.deleted then
   if exists(select 1 from public.beta_smb_billiard_bookings b where b.date=new.date and b.table_no=new.table_no and not b.deleted and b.id<>new.id and b.start_min<new.end_min and b.end_min>new.start_min) then raise exception using errcode='23P01',message='Стол уже забронирован на это время.';end if;
   new.legacy_overlap=false;
  end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.has_profile(actor uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select exists(select 1 from smb_beta_private.profiles p where p.user_id=actor)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.initialize_center_lanes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if new.selectable then insert into public.beta_club_lane_settings(bowling_center,lane_count) values(new.code,null) on conflict(bowling_center) do nothing;end if;return new;end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.is_owner(actor uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select smb_beta_private.session_valid(actor) and exists(select 1 from smb_beta_private.profiles p where p.user_id=actor and p.enabled and p.owner)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.legacy_role_allowed(p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select case p_role when 'bb' then smb_beta_private.center_not_disabled('BLOCKBUSTER') when 'sm' then smb_beta_private.center_not_disabled('SKYMALL') else true end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.manual_asset_cleanup_allowed(p_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select auth.uid() is not null and not smb_beta_private.manual_asset_linked(p_path) and (smb_beta_private.is_owner(auth.uid()) or (split_part(p_path,'/',1)=auth.uid()::text and (smb_beta_private.can_user(auth.uid(),null,'manuals.create') or smb_beta_private.can_user(auth.uid(),null,'manuals.edit') or smb_beta_private.can_user(auth.uid(),null,'manuals.delete'))))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.manual_asset_linked(p_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select exists(select 1 from public.beta_manuals m where m.pdf_object_path=p_path) or exists(select 1 from public.beta_schemes s where s.image_object_path=p_path)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.manual_asset_read_allowed(p_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select auth.uid() is not null and (exists(select 1 from public.beta_manuals m where m.pdf_object_path=p_path and smb_beta_private.can_user(auth.uid(),m.bowling_center,'manuals.read')) or exists(select 1 from public.beta_schemes s join public.beta_manuals m on m.manual_id=s.manual_id where s.image_object_path=p_path and smb_beta_private.can_user(auth.uid(),m.bowling_center,'manuals.read')))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.manual_asset_upload_allowed(p_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select auth.uid() is not null and split_part(p_path,'/',1)=auth.uid()::text and p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|png|webp|gif)$' and (smb_beta_private.can_user(auth.uid(),null,'manuals.create') or smb_beta_private.can_user(auth.uid(),null,'manuals.edit'))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.manual_fork(p_center text, p_manual_id text, p_target_scheme text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_manual text:=p_manual_id; v_target text:=p_target_scheme; s public.beta_schemes; v_scheme text;
begin
 if exists(select 1 from public.beta_manuals where manual_id=p_manual_id and bowling_center is distinct from p_center) then
  v_manual:=gen_random_uuid()::text;
  update public.beta_manuals set manual_id=v_manual where manual_id=p_manual_id and bowling_center=p_center;
  for s in select * from public.beta_schemes where manual_id=p_manual_id order by scheme_id loop
   v_scheme:=gen_random_uuid()::text;
   insert into public.beta_schemes(scheme_id,manual_id,name,image_url,image_object_path) values(v_scheme,v_manual,s.name,s.image_url,s.image_object_path);
   insert into public.beta_scheme_parts(link_id,scheme_id,marker,part_number,coordinates) select gen_random_uuid()::text,v_scheme,marker,part_number,coordinates from public.beta_scheme_parts where scheme_id=s.scheme_id;
   if s.scheme_id=p_target_scheme then v_target:=v_scheme;end if;
  end loop;
 end if;
 return jsonb_build_object('manual_id',v_manual,'scheme_id',v_target);
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.normalize_lane_equipment(p_value text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare m text[];begin
 if p_value is null then return null;end if;
 m:=regexp_match(btrim(p_value),'^(?:P[[:space:]]*[.]?[[:space:]]*S[[:space:]]*[.]?|PINSPOTTER|LANE)[[:space:]]*[-–]?[[:space:]]*([0-9]{1,3})(?:[[:space:]]*[-–][[:space:]]*([0-9]{1,3}))?$','i');
 if m is null then m:=regexp_match(btrim(p_value),'^([0-9]{1,3})[[:space:]]*[-–][[:space:]]*([0-9]{1,3})$');end if;
 if m is null then return p_value;end if;
 return 'LANE '||(m[1]::integer)::text||case when m[2] is not null then '-'||(m[2]::integer)::text else '' end;
end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.normalize_operation_lane_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if new.bowling_center<>'STORE' then new.equipment_id:=smb_beta_private.normalize_lane_equipment(new.equipment_id);end if;return new;end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.normalize_task_lane_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin new.equipment:=smb_beta_private.normalize_lane_equipment(new.equipment);return new;end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.prevent_profile_email_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if new.email is distinct from old.email and exists(select 1 from smb_beta_private.profiles p where p.user_id=old.id) then raise exception 'Email управляется администратором' using errcode='42501';end if;return new;end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.profile_effective(p smb_beta_private.profiles)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select p.enabled and (p.owner or cardinality(smb_beta_private.active_clubs(p.clubs))>0)$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.profile_public(p smb_beta_private.profiles)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select jsonb_build_object('personal',true,'owner',p.owner,'enabled',smb_beta_private.profile_effective(p),'clubs',smb_beta_private.active_clubs(p.clubs),'permissions',p.permissions,'email',p.email,'staff_grants',smb_beta_private.staff_scope(p))
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.profile_readable_centers(p_permission text)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(c.code), array[]::text[])
  from (select code from smb_beta_private.bowling_centers union select 'STORE'::text) c
  where auth.uid() is not null
    and smb_beta_private.has_profile(auth.uid())
    and smb_beta_private.can_user(auth.uid(), c.code, p_permission)
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.session_valid(actor uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select case when auth.role()='service_role' then true when auth.uid()=actor then
exists(select 1 from auth.sessions s where s.user_id=actor and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now()))
and (not exists(select 1 from smb_beta_private.profiles p where p.user_id=actor and not smb_beta_private.profile_effective(p)))
and (not exists(select 1 from auth.identities i where i.user_id=actor and i.provider='google') or coalesce(auth.jwt()->'amr','[]'::jsonb) @> '[{"method":"oauth"}]'::jsonb)
else false end
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.staff_grant_catalog(p_center text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select array[
'stock.read','stock.create','stock.receive','stock.take','stock.delete','stock.analytics',
'orders.read','orders.create','orders.edit','orders.receive','orders.delete',
'equipment.read','equipment.create','equipment.edit','equipment.delete','equipment.work-create','equipment.work-edit','equipment.work-delete',
'shopping.read','shopping.create','shopping.delete',
'balls.read','balls.create','balls.play','balls.write-off','balls.delete','balls.analytics',
'frames.read','frames.create','frames.edit','frames.delete','frames.analytics',
'lanes.read','lanes.create','lanes.analytics',
'instructions.read','instructions.create','instructions.edit','instructions.delete',
'tasks.read','tasks.complete','all-tasks.read','all-tasks.create','all-tasks.edit','all-tasks.delete',
'notebook.read','notebook.create','notebook.edit','notebook.delete'
]::text[] ||
case when p_center='LUCKY STRIKE KH' then array['reserve.read','reserve.create','reserve.edit','reserve.delete','reserve.analytics']::text[] else array[]::text[] end ||
case when p_center in ('BLOCKBUSTER','SKYMALL') then array['game.read']::text[] else array[]::text[] end
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.staff_prune_grants()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.clubs is distinct from old.clubs then
  select coalesce(jsonb_object_agg(g.key,g.value),'{}'::jsonb) into new.staff_grants from jsonb_each(new.staff_grants) g where g.key=any(new.clubs);
 end if; return new;
end $function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.staff_scope(p smb_beta_private.profiles)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select coalesce((select jsonb_object_agg(g.key,g.value) from jsonb_each(p.staff_grants) g
 where p.enabled and not p.owner and g.key=any(p.clubs) and smb_beta_private.center_exists(g.key) and jsonb_typeof(g.value)='array' and jsonb_array_length(g.value)>0),'{}'::jsonb)
$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.sync_profile_payload()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if new.user_id is not null then
 update public.beta_monitoring_users set active=smb_beta_private.profile_effective(new),profile_payload=smb_beta_private.profile_public(new) where user_id=new.user_id;
 
 end if;return new;end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.touch_bowling_directory()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$begin new.updated_at=clock_timestamp(); return new; end$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.validate_manual_asset(p_path text, p_old text, p_kind text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select p_path is null or p_path is not distinct from p_old or (smb_beta_private.manual_asset_upload_allowed(p_path) and ((p_kind='pdf' and p_path like '%.pdf') or (p_kind='image' and p_path ~ '\.(jpg|png|webp|gif)$')) and exists(select 1 from storage.objects o where o.bucket_id='smb-manual-files' and o.name=p_path))$function$
;
CREATE OR REPLACE FUNCTION smb_beta_private.validate_profile_centers()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 if new.clubs is null or exists(select 1 from unnest(new.clubs) x where not smb_beta_private.center_assignable(x)) or cardinality(new.clubs)<>(select count(distinct x) from unnest(new.clubs) x) then raise exception 'Некорректный боулинг-центр' using errcode='22023';end if;return new;end$function$
;
alter table public.beta_smb_bowling_directory alter column owner_id set default smb_beta_private.directory_owner_id();
create function public.beta_smb_admin_centers() returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_centers(); end; $beta$; revoke all on function public.beta_smb_admin_centers() from public,anon,authenticated; grant execute on function public.beta_smb_admin_centers() to authenticated,service_role;
create function public.beta_smb_my_profile_row() returns TABLE(personal boolean, owner boolean, enabled boolean, clubs text[], permissions text[], email text) language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return query select * from smb_beta_private.f_smb_my_profile_row(); end; $beta$; revoke all on function public.beta_smb_my_profile_row() from public,anon,authenticated; grant execute on function public.beta_smb_my_profile_row() to authenticated,service_role;
create function public.beta_smb_admin_save_center(p_code text, p_address text, p_latitude double precision, p_longitude double precision, p_members text[], p_create boolean) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_save_center(p_code, p_address, p_latitude, p_longitude, p_members, p_create); end; $beta$; revoke all on function public.beta_smb_admin_save_center(p_code text, p_address text, p_latitude double precision, p_longitude double precision, p_members text[], p_create boolean) from public,anon,authenticated; grant execute on function public.beta_smb_admin_save_center(p_code text, p_address text, p_latitude double precision, p_longitude double precision, p_members text[], p_create boolean) to authenticated,service_role;
create function public.beta_smb_admin_save_profile(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_save_profile(p_email, p_comment, p_clubs, p_permissions, p_enabled); end; $beta$; revoke all on function public.beta_smb_admin_save_profile(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean) from public,anon,authenticated; grant execute on function public.beta_smb_admin_save_profile(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean) to authenticated,service_role;
create function public.beta_smb_admin_set_user_enabled(p_email text, p_enabled boolean) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_set_user_enabled(p_email, p_enabled); end; $beta$; revoke all on function public.beta_smb_admin_set_user_enabled(p_email text, p_enabled boolean) from public,anon,authenticated; grant execute on function public.beta_smb_admin_set_user_enabled(p_email text, p_enabled boolean) to authenticated,service_role;
create function public.beta_stock_take_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_equipment text, p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_take_part(p_user, p_center, p_part_id, p_quantity, p_equipment, p_request); end; $beta$; revoke all on function public.beta_stock_take_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_equipment text, p_request uuid) from public,anon,authenticated; grant execute on function public.beta_stock_take_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_equipment text, p_request uuid) to service_role;
create function public.beta_move_bowling_ball(p_ball_id uuid, p_center text, p_action text, p_date date) returns public.beta_bowling_balls language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_move_bowling_ball(p_ball_id, p_center, p_action, p_date); end; $beta$; revoke all on function public.beta_move_bowling_ball(p_ball_id uuid, p_center text, p_action text, p_date date) from public,anon,authenticated; grant execute on function public.beta_move_bowling_ball(p_ball_id uuid, p_center text, p_action text, p_date date) to authenticated,service_role;
create function public.beta_equipment_delete_entry(p_user uuid, p_center text, p_id text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_equipment_delete_entry(p_user, p_center, p_id); end; $beta$; revoke all on function public.beta_equipment_delete_entry(p_user uuid, p_center text, p_id text) from public,anon,authenticated; grant execute on function public.beta_equipment_delete_entry(p_user uuid, p_center text, p_id text) to service_role;
create function public.beta_store_customer_key(p_value text) returns text language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_store_customer_key(p_value); end; $beta$; revoke all on function public.beta_store_customer_key(p_value text) from public,anon,authenticated; grant execute on function public.beta_store_customer_key(p_value text) to service_role;
create function public.beta_smb_profile_allowed(p_center text, p_permission text) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_profile_allowed(p_center, p_permission); end; $beta$; revoke all on function public.beta_smb_profile_allowed(p_center text, p_permission text) from public,anon,authenticated; grant execute on function public.beta_smb_profile_allowed(p_center text, p_permission text) to authenticated,service_role;
create function public.beta_smb_my_profile() returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_my_profile(); end; $beta$; revoke all on function public.beta_smb_my_profile() from public,anon,authenticated; grant execute on function public.beta_smb_my_profile() to authenticated,service_role;
create function public.beta_smb_admin_profiles() returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_profiles(); end; $beta$; revoke all on function public.beta_smb_admin_profiles() from public,anon,authenticated; grant execute on function public.beta_smb_admin_profiles() to authenticated,service_role;
create function public.beta_store_create_part(p_user uuid, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_store_create_part(p_user, p_number, p_quantity, p_request, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_store_create_part(p_user uuid, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_store_create_part(p_user uuid, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_create_bowling_ball(p_request_id uuid, p_center text, p_number text, p_weight numeric, p_received_date date) returns public.beta_bowling_balls language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_create_bowling_ball(p_request_id, p_center, p_number, p_weight, p_received_date); end; $beta$; revoke all on function public.beta_create_bowling_ball(p_request_id uuid, p_center text, p_number text, p_weight numeric, p_received_date date) from public,anon,authenticated; grant execute on function public.beta_create_bowling_ball(p_request_id uuid, p_center text, p_number text, p_weight numeric, p_received_date date) to authenticated,service_role;
create function public.beta_delete_bowling_ball(p_ball_id uuid, p_center text) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_bowling_ball(p_ball_id, p_center); end; $beta$; revoke all on function public.beta_delete_bowling_ball(p_ball_id uuid, p_center text) from public,anon,authenticated; grant execute on function public.beta_delete_bowling_ball(p_ball_id uuid, p_center text) to authenticated,service_role;
create function public.beta_save_daily_frames(p_center text, p_date date, p_values numeric[], p_expected numeric[] DEFAULT NULL::numeric[]) returns public.beta_lane_frame_history language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_save_daily_frames(p_center, p_date, p_values, p_expected); end; $beta$; revoke all on function public.beta_save_daily_frames(p_center text, p_date date, p_values numeric[], p_expected numeric[]) from public,anon,authenticated; grant execute on function public.beta_save_daily_frames(p_center text, p_date date, p_values numeric[], p_expected numeric[]) to authenticated,service_role;
create function public.beta_create_lane_error(p_center text, p_lane integer, p_request uuid, p_type_id uuid DEFAULT NULL::uuid, p_new_name text DEFAULT NULL::text) returns public.beta_lane_errors language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_create_lane_error(p_center, p_lane, p_request, p_type_id, p_new_name); end; $beta$; revoke all on function public.beta_create_lane_error(p_center text, p_lane integer, p_request uuid, p_type_id uuid, p_new_name text) from public,anon,authenticated; grant execute on function public.beta_create_lane_error(p_center text, p_lane integer, p_request uuid, p_type_id uuid, p_new_name text) to authenticated,service_role;
create function public.beta_delete_instruction_step(p_center text, p_instruction text, p_step text) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_instruction_step(p_center, p_instruction, p_step); end; $beta$; revoke all on function public.beta_delete_instruction_step(p_center text, p_instruction text, p_step text) from public,anon,authenticated; grant execute on function public.beta_delete_instruction_step(p_center text, p_instruction text, p_step text) to authenticated,service_role;
create function public.beta_delete_maintenance_instruction(p_center text, p_id text) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_maintenance_instruction(p_center, p_id); end; $beta$; revoke all on function public.beta_delete_maintenance_instruction(p_center text, p_id text) from public,anon,authenticated; grant execute on function public.beta_delete_maintenance_instruction(p_center text, p_id text) to authenticated,service_role;
create function public.beta_stock_receive_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_quantity integer, p_request uuid, p_received_at timestamp without time zone, p_create boolean DEFAULT false, p_photo_id text DEFAULT NULL::text, p_photo_format text DEFAULT NULL::text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_receive_order(p_user, p_center, p_order_id, p_revision, p_quantity, p_request, p_received_at, p_create, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_stock_receive_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_quantity integer, p_request uuid, p_received_at timestamp without time zone, p_create boolean, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_stock_receive_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_quantity integer, p_request uuid, p_received_at timestamp without time zone, p_create boolean, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_save_maintenance_task(p_center text, p_task text, p_title text, p_assignee text, p_equipment text, p_instruction text, p_period integer, p_last date, p_expected timestamp with time zone) returns public.beta_maintenance_tasks language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_save_maintenance_task(p_center, p_task, p_title, p_assignee, p_equipment, p_instruction, p_period, p_last, p_expected); end; $beta$; revoke all on function public.beta_save_maintenance_task(p_center text, p_task text, p_title text, p_assignee text, p_equipment text, p_instruction text, p_period integer, p_last date, p_expected timestamp with time zone) from public,anon,authenticated; grant execute on function public.beta_save_maintenance_task(p_center text, p_task text, p_title text, p_assignee text, p_equipment text, p_instruction text, p_period integer, p_last date, p_expected timestamp with time zone) to authenticated,service_role;
create function public.beta_save_user_menu_order(p_pages text[]) returns text[] language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_save_user_menu_order(p_pages); end; $beta$; revoke all on function public.beta_save_user_menu_order(p_pages text[]) from public,anon,authenticated; grant execute on function public.beta_save_user_menu_order(p_pages text[]) to authenticated,service_role;
create function public.beta_store_delete_part(p_user uuid, p_part_id text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_store_delete_part(p_user, p_part_id); end; $beta$; revoke all on function public.beta_store_delete_part(p_user uuid, p_part_id text) from public,anon,authenticated; grant execute on function public.beta_store_delete_part(p_user uuid, p_part_id text) to service_role;
create function public.beta_store_move_part(p_user uuid, p_part_id text, p_quantity integer, p_request uuid, p_action text, p_buyer text DEFAULT NULL::text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_store_move_part(p_user, p_part_id, p_quantity, p_request, p_action, p_buyer); end; $beta$; revoke all on function public.beta_store_move_part(p_user uuid, p_part_id text, p_quantity integer, p_request uuid, p_action text, p_buyer text) from public,anon,authenticated; grant execute on function public.beta_store_move_part(p_user uuid, p_part_id text, p_quantity integer, p_request uuid, p_action text, p_buyer text) to service_role;
create function public.beta_delete_daily_frames(p_center text, p_date date, p_expected numeric[]) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_daily_frames(p_center, p_date, p_expected); end; $beta$; revoke all on function public.beta_delete_daily_frames(p_center text, p_date date, p_expected numeric[]) from public,anon,authenticated; grant execute on function public.beta_delete_daily_frames(p_center text, p_date date, p_expected numeric[]) to authenticated,service_role;
create function public.beta_complete_maintenance_task(p_center text, p_task text, p_due date, p_request uuid) returns public.beta_maintenance_tasks language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_complete_maintenance_task(p_center, p_task, p_due, p_request); end; $beta$; revoke all on function public.beta_complete_maintenance_task(p_center text, p_task text, p_due date, p_request uuid) from public,anon,authenticated; grant execute on function public.beta_complete_maintenance_task(p_center text, p_task text, p_due date, p_request uuid) to authenticated,service_role;
create function public.beta_delete_maintenance_task(p_center text, p_task text, p_expected timestamp with time zone) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_maintenance_task(p_center, p_task, p_expected); end; $beta$; revoke all on function public.beta_delete_maintenance_task(p_center text, p_task text, p_expected timestamp with time zone) from public,anon,authenticated; grant execute on function public.beta_delete_maintenance_task(p_center text, p_task text, p_expected timestamp with time zone) to authenticated,service_role;
create function public.beta_delete_shopping_item(p_center text, p_id text, p_created timestamp with time zone) returns boolean language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_delete_shopping_item(p_center, p_id, p_created); end; $beta$; revoke all on function public.beta_delete_shopping_item(p_center text, p_id text, p_created timestamp with time zone) from public,anon,authenticated; grant execute on function public.beta_delete_shopping_item(p_center text, p_id text, p_created timestamp with time zone) to authenticated,service_role;
create function public.beta_equipment_create_entry(p_user uuid, p_center text, p_name text, p_request uuid, p_photo_id text, p_photo_format text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_equipment_create_entry(p_user, p_center, p_name, p_request, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_equipment_create_entry(p_user uuid, p_center text, p_name text, p_request uuid, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_equipment_create_entry(p_user uuid, p_center text, p_name text, p_request uuid, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_equipment_update_entry(p_user uuid, p_center text, p_id text, p_name text, p_request uuid, p_action text, p_photo_id text, p_photo_format text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_equipment_update_entry(p_user, p_center, p_id, p_name, p_request, p_action, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_equipment_update_entry(p_user uuid, p_center text, p_id text, p_name text, p_request uuid, p_action text, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_equipment_update_entry(p_user uuid, p_center text, p_id text, p_name text, p_request uuid, p_action text, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_save_instruction_step(p_actor uuid, p_center text, p_instruction text, p_step text, p_position integer, p_type text, p_body text, p_url text, p_photo_id text, p_photo_format text, p_new boolean) returns public.beta_instruction_steps language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_save_instruction_step(p_actor, p_center, p_instruction, p_step, p_position, p_type, p_body, p_url, p_photo_id, p_photo_format, p_new); end; $beta$; revoke all on function public.beta_save_instruction_step(p_actor uuid, p_center text, p_instruction text, p_step text, p_position integer, p_type text, p_body text, p_url text, p_photo_id text, p_photo_format text, p_new boolean) from public,anon,authenticated; grant execute on function public.beta_save_instruction_step(p_actor uuid, p_center text, p_instruction text, p_step text, p_position integer, p_type text, p_body text, p_url text, p_photo_id text, p_photo_format text, p_new boolean) to service_role;
create function public.beta_save_maintenance_instruction(p_center text, p_id text, p_title text, p_new boolean) returns public.beta_maintenance_instructions language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_save_maintenance_instruction(p_center, p_id, p_title, p_new); end; $beta$; revoke all on function public.beta_save_maintenance_instruction(p_center text, p_id text, p_title text, p_new boolean) from public,anon,authenticated; grant execute on function public.beta_save_maintenance_instruction(p_center text, p_id text, p_title text, p_new boolean) to authenticated,service_role;
create function public.beta_shopping_create_entry(p_user uuid, p_center text, p_name text, p_date date, p_quantity integer, p_price numeric, p_currency text, p_url text, p_request uuid, p_photo_id text, p_photo_format text) returns public.beta_shopping_items language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_shopping_create_entry(p_user, p_center, p_name, p_date, p_quantity, p_price, p_currency, p_url, p_request, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_shopping_create_entry(p_user uuid, p_center text, p_name text, p_date date, p_quantity integer, p_price numeric, p_currency text, p_url text, p_request uuid, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_shopping_create_entry(p_user uuid, p_center text, p_name text, p_date date, p_quantity integer, p_price numeric, p_currency text, p_url text, p_request uuid, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_stock_create_part(p_user uuid, p_center text, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_create_part(p_user, p_center, p_number, p_quantity, p_request, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_stock_create_part(p_user uuid, p_center text, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_stock_create_part(p_user uuid, p_center text, p_number text, p_quantity integer, p_request uuid, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_stock_delete_part(p_user uuid, p_center text, p_part_id text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_delete_part(p_user, p_center, p_part_id); end; $beta$; revoke all on function public.beta_stock_delete_part(p_user uuid, p_center text, p_part_id text) from public,anon,authenticated; grant execute on function public.beta_stock_delete_part(p_user uuid, p_center text, p_part_id text) to service_role;
create function public.beta_stock_edit_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_request uuid, p_patch jsonb, p_create boolean DEFAULT false, p_photo_id text DEFAULT NULL::text, p_photo_format text DEFAULT NULL::text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_edit_order(p_user, p_center, p_order_id, p_revision, p_request, p_patch, p_create, p_photo_id, p_photo_format); end; $beta$; revoke all on function public.beta_stock_edit_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_request uuid, p_patch jsonb, p_create boolean, p_photo_id text, p_photo_format text) from public,anon,authenticated; grant execute on function public.beta_stock_edit_order(p_user uuid, p_center text, p_order_id text, p_revision bigint, p_request uuid, p_patch jsonb, p_create boolean, p_photo_id text, p_photo_format text) to service_role;
create function public.beta_stock_receive_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(auth.role()='service_role',false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_stock_receive_part(p_user, p_center, p_part_id, p_quantity, p_request); end; $beta$; revoke all on function public.beta_stock_receive_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_request uuid) from public,anon,authenticated; grant execute on function public.beta_stock_receive_part(p_user uuid, p_center text, p_part_id text, p_quantity integer, p_request uuid) to service_role;
create function public.beta_smb_admin_set_center_status(p_code text, p_action text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_set_center_status(p_code, p_action); end; $beta$; revoke all on function public.beta_smb_admin_set_center_status(p_code text, p_action text) from public,anon,authenticated; grant execute on function public.beta_smb_admin_set_center_status(p_code text, p_action text) to authenticated,service_role;
create function public.beta_smb_manual_save(p_center text, p_manual_id text, p_name text, p_pdf_url text, p_pdf_path text, p_create boolean) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_manual_save(p_center, p_manual_id, p_name, p_pdf_url, p_pdf_path, p_create); end; $beta$; revoke all on function public.beta_smb_manual_save(p_center text, p_manual_id text, p_name text, p_pdf_url text, p_pdf_path text, p_create boolean) from public,anon,authenticated; grant execute on function public.beta_smb_manual_save(p_center text, p_manual_id text, p_name text, p_pdf_url text, p_pdf_path text, p_create boolean) to authenticated,service_role;
create function public.beta_smb_scheme_save(p_center text, p_manual_id text, p_scheme_id text, p_name text, p_image_url text, p_image_path text, p_create boolean) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_scheme_save(p_center, p_manual_id, p_scheme_id, p_name, p_image_url, p_image_path, p_create); end; $beta$; revoke all on function public.beta_smb_scheme_save(p_center text, p_manual_id text, p_scheme_id text, p_name text, p_image_url text, p_image_path text, p_create boolean) from public,anon,authenticated; grant execute on function public.beta_smb_scheme_save(p_center text, p_manual_id text, p_scheme_id text, p_name text, p_image_url text, p_image_path text, p_create boolean) to authenticated,service_role;
create function public.beta_smb_manual_delete(p_center text, p_manual_id text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_manual_delete(p_center, p_manual_id); end; $beta$; revoke all on function public.beta_smb_manual_delete(p_center text, p_manual_id text) from public,anon,authenticated; grant execute on function public.beta_smb_manual_delete(p_center text, p_manual_id text) to authenticated,service_role;
create function public.beta_smb_scheme_delete(p_center text, p_manual_id text, p_scheme_id text) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_scheme_delete(p_center, p_manual_id, p_scheme_id); end; $beta$; revoke all on function public.beta_smb_scheme_delete(p_center text, p_manual_id text, p_scheme_id text) from public,anon,authenticated; grant execute on function public.beta_smb_scheme_delete(p_center text, p_manual_id text, p_scheme_id text) to authenticated,service_role;
create function public.beta_smb_admin_save_profile_with_grants(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean, p_grants jsonb) returns jsonb language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_smb_admin_save_profile_with_grants(p_email, p_comment, p_clubs, p_permissions, p_enabled, p_grants); end; $beta$; revoke all on function public.beta_smb_admin_save_profile_with_grants(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean, p_grants jsonb) from public,anon,authenticated; grant execute on function public.beta_smb_admin_save_profile_with_grants(p_email text, p_comment text, p_clubs text[], p_permissions text[], p_enabled boolean, p_grants jsonb) to authenticated,service_role;
create function public.beta_complete_maintenance_task_early(p_center text, p_task text, p_due date, p_request uuid) returns public.beta_maintenance_tasks language plpgsql security definer set search_path='' as $beta$ begin if not coalesce((public.beta_access() OR auth.role()='service_role'),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501'; end if; return smb_beta_private.f_complete_maintenance_task_early(p_center, p_task, p_due, p_request); end; $beta$; revoke all on function public.beta_complete_maintenance_task_early(p_center text, p_task text, p_due date, p_request uuid) from public,anon,authenticated; grant execute on function public.beta_complete_maintenance_task_early(p_center text, p_task text, p_due date, p_request uuid) to authenticated,service_role;
set local check_function_bodies=on; notify pgrst,'reload schema';
insert into public.beta_club_parts ("part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at") overriding system value select "part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at" from public.club_parts;
insert into public.beta_equipment ("equipment_id","bowling_center","name","photo_path","image_url","image_source_path","photo_public_id","photo_format","create_request_id","created_by","last_edit_request_id","last_edited_by") overriding system value select "equipment_id","bowling_center","name","photo_path","image_url","image_source_path","photo_public_id","photo_format","create_request_id","created_by","last_edit_request_id","last_edited_by" from public.equipment;
insert into public.beta_equipment_works ("work_id","equipment_id","bowling_center","description","phone","amount","work_date") overriding system value select "work_id","equipment_id","bowling_center","description","phone","amount","work_date" from public.equipment_works;
insert into public.beta_maintenance_videos ("video_id","name","video_url") overriding system value select "video_id","name","video_url" from public.maintenance_videos;
insert into public.beta_manuals ("manual_id","name","bowling_center","pdf_url","pdf_object_path") overriding system value select "manual_id","name","bowling_center","pdf_url","pdf_object_path" from public.manuals;
insert into public.beta_monitoring_users ("user_id","active","access_role","profile_payload") overriding system value select "user_id","active","access_role","profile_payload" from public.monitoring_users;
insert into public.beta_notebook_notes ("note_id","owner_id","body","photo_public_id","photo_format","legacy_photo_path","created_at","updated_at") overriding system value select "note_id","owner_id","body","photo_public_id","photo_format","legacy_photo_path","created_at","updated_at" from public.notebook_notes;
insert into public.beta_notebook_photos ("photo_id","note_id","owner_id","photo_public_id","photo_format","created_at") overriding system value select "photo_id","note_id","owner_id","photo_public_id","photo_format","created_at" from public.notebook_photos;
insert into public.beta_part_order_edits ("request_id","order_id","bowling_center","part_id","quantity_delta","patch_digest","actor","created_at") overriding system value select "request_id","order_id","bowling_center","part_id","quantity_delta","patch_digest","actor","created_at" from public.part_order_edits;
insert into public.beta_part_order_receipts ("request_id","order_id","bowling_center","part_id","quantity","received_at","actor","created_at") overriding system value select "request_id","order_id","bowling_center","part_id","quantity","received_at","actor","created_at" from public.part_order_receipts;
insert into public.beta_part_orders ("order_id","bowling_center","part_number","requested_quantity","requested_at","ordered_quantity","ordered_at","received_quantity","received_at","status","unit_price","total_amount","exported","currency","revision","create_request_id") overriding system value select "order_id","bowling_center","part_number","requested_quantity","requested_at","ordered_quantity","ordered_at","received_quantity","received_at","status","unit_price","total_amount","exported","currency","revision","create_request_id" from public.part_orders;
insert into public.beta_parts_library ("part_number","image_url") overriding system value select "part_number","image_url" from public.parts_library;
insert into public.beta_scheme_parts ("link_id","scheme_id","marker","part_number","coordinates","alternative_numbers") overriding system value select "link_id","scheme_id","marker","part_number","coordinates","alternative_numbers" from public.scheme_parts;
insert into public.beta_schemes ("scheme_id","manual_id","name","image_url","image_object_path") overriding system value select "scheme_id","manual_id","name","image_url","image_object_path" from public.schemes;
insert into public.beta_smb_billiard_bookings ("id","source_row","date","table_no","start_min","end_min","name","phone","comment","status","deleted","legacy_overlap","created_at","updated_at") overriding system value select "id","source_row","date","table_no","start_min","end_min","name","phone","comment","status","deleted","legacy_overlap","created_at","updated_at" from public.smb_billiard_bookings;
insert into public.beta_smb_bowling_directory ("id","owner_id","name","city","address","latitude","longitude","lane_count","equipment","contacts","is_open","created_at","updated_at","instagram_url") overriding system value select "id","owner_id","name","city","address","latitude","longitude","lane_count","equipment","contacts","is_open","created_at","updated_at","instagram_url" from public.smb_bowling_directory;
insert into public.beta_store_customers ("customer_key","label","created_at") overriding system value select "customer_key","label","created_at" from public.store_customers;
insert into public.beta_store_parts ("part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at") overriding system value select "part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at" from public.store_parts;
insert into public.beta_user_menu_preferences ("user_id","page_order","updated_at") overriding system value select "user_id","page_order","updated_at" from public.user_menu_preferences;
insert into smb_beta_private.bowling_centers ("code","selectable","address","latitude","longitude","created_at","updated_at","enabled","deleted_at") overriding system value select "code","selectable","address","latitude","longitude","created_at","updated_at","enabled","deleted_at" from smb_private.bowling_centers;
insert into public.beta_bowling_balls ("ball_id","bowling_center","inventory_number","weight","status","received_date","in_play_date","written_off_date","created_at") overriding system value select "ball_id","bowling_center","inventory_number","weight","status","received_date","in_play_date","written_off_date","created_at" from public.bowling_balls;
insert into public.beta_club_lane_settings ("bowling_center","lane_count") overriding system value select "bowling_center","lane_count" from public.club_lane_settings;
insert into public.beta_lane_error_types ("type_id","bowling_center","name","source_code","created_at") overriding system value select "type_id","bowling_center","name","source_code","created_at" from public.lane_error_types;
insert into public.beta_lane_error_category_archive ("bowling_center","period","lane_number","error_type_id","error_count","source_method","source_sheet","source_sheet_id","source_row") overriding system value select "bowling_center","period","lane_number","error_type_id","error_count","source_method","source_sheet","source_sheet_id","source_row" from public.lane_error_category_archive;
insert into public.beta_lane_errors ("error_id","bowling_center","lane_number","error_date","error_type_id","entry_kind","occurred_at","source_row","source_id","source_center","created_by","created_at") overriding system value select "error_id","bowling_center","lane_number","error_date","error_type_id","entry_kind","occurred_at","source_row","source_id","source_center","created_by","created_at" from public.lane_errors;
insert into public.beta_lane_frame_history ("bowling_center","frame_date","entry_kind","frame_type","lane_values","source_id","updated_at") overriding system value select "bowling_center","frame_date","entry_kind","frame_type","lane_values","source_id","updated_at" from public.lane_frame_history;
insert into public.beta_maintenance_instructions ("bowling_center","instruction_id","title","source_order","created_at","updated_at") overriding system value select "bowling_center","instruction_id","title","source_order","created_at","updated_at" from public.maintenance_instructions;
insert into public.beta_instruction_steps ("bowling_center","step_id","instruction_id","position","content_type","body","source_photo_path","photo_public_id","photo_format","video_url","updated_at") overriding system value select "bowling_center","step_id","instruction_id","position","content_type","body","source_photo_path","photo_public_id","photo_format","video_url","updated_at" from public.instruction_steps;
insert into public.beta_maintenance_task_completions ("request_id","bowling_center","task_id","performed_by","previous_due","completed_date","next_due_date","completed_at","task_group") overriding system value select "request_id","bowling_center","task_id","performed_by","previous_due","completed_date","next_due_date","completed_at","task_group" from public.maintenance_task_completions;
insert into public.beta_maintenance_tasks ("bowling_center","task_id","title","assignee","equipment","instruction_id","period_days","last_completed_date","source_order","created_at","updated_at") overriding system value select "bowling_center","task_id","title","assignee","equipment","instruction_id","period_days","last_completed_date","source_order","created_at","updated_at" from public.maintenance_tasks;
insert into public.beta_part_operations ("operation_id","occurred_at","time_known","part_id","bowling_center","operation_type","quantity","equipment_id","created_by","buyer") overriding system value select "operation_id","occurred_at","time_known","part_id","bowling_center","operation_type","quantity","equipment_id","created_by","buyer" from public.part_operations;
insert into public.beta_shopping_items ("shopping_id","bowling_center","name","photo_path","purchase_date","purchase_url","image_url","created_at","quantity","unit_price","currency","photo_public_id","photo_format","created_by","create_request_id") overriding system value select "shopping_id","bowling_center","name","photo_path","purchase_date","purchase_url","image_url","created_at","quantity","unit_price","currency","photo_public_id","photo_format","created_by","create_request_id" from public.shopping_items;
insert into smb_beta_private.profiles ("email","user_id","owner","enabled","private_comment","clubs","permissions","claim_id","owner_code_hash","created_at","updated_at","staff_grants","staff_created_by","staff_home_center","staff_label") overriding system value select "email","user_id","owner","enabled","private_comment","clubs","permissions","claim_id","owner_code_hash","created_at","updated_at","staff_grants","staff_created_by","staff_home_center","staff_label" from smb_private.profiles;
CREATE TRIGGER smb_normalize_task_lane BEFORE INSERT OR UPDATE OF equipment ON public.beta_maintenance_tasks FOR EACH ROW EXECUTE FUNCTION smb_beta_private.normalize_task_lane_before_write();
CREATE TRIGGER smb_normalize_operation_lane BEFORE INSERT OR UPDATE OF equipment_id ON public.beta_part_operations FOR EACH ROW EXECUTE FUNCTION smb_beta_private.normalize_operation_lane_before_write();
CREATE TRIGGER smb_bowling_directory_touch BEFORE UPDATE ON public.beta_smb_bowling_directory FOR EACH ROW EXECUTE FUNCTION smb_beta_private.touch_bowling_directory();
CREATE TRIGGER smb_update_profile_payload AFTER UPDATE ON smb_beta_private.profiles FOR EACH ROW EXECUTE FUNCTION smb_beta_private.sync_profile_payload();
CREATE TRIGGER smb_validate_profile_centers BEFORE INSERT OR UPDATE OF clubs ON smb_beta_private.profiles FOR EACH ROW EXECUTE FUNCTION smb_beta_private.validate_profile_centers();
CREATE TRIGGER smb_billiard_booking_guard BEFORE INSERT OR UPDATE ON public.beta_smb_billiard_bookings FOR EACH ROW EXECUTE FUNCTION smb_beta_private.guard_billiard_booking();
CREATE TRIGGER smb_center_lane_settings AFTER INSERT ON smb_beta_private.bowling_centers FOR EACH ROW EXECUTE FUNCTION smb_beta_private.initialize_center_lanes();
CREATE TRIGGER part_orders_derive_status BEFORE UPDATE ON public.beta_part_orders FOR EACH ROW EXECUTE FUNCTION smb_beta_private.f_part_orders_before_update();
CREATE TRIGGER bowling_ball_status_from_dates BEFORE INSERT OR UPDATE ON public.beta_bowling_balls FOR EACH ROW EXECUTE FUNCTION smb_beta_private.f_derive_bowling_ball_status();
CREATE TRIGGER smb_prune_staff_grants BEFORE UPDATE OF clubs ON smb_beta_private.profiles FOR EACH ROW EXECUTE FUNCTION smb_beta_private.staff_prune_grants();
create function public.beta_reset_data() returns void language plpgsql security definer set search_path='' as $beta$ begin if not coalesce(public.beta_access(),false) then raise exception 'Beta: доступ только владельцу' using errcode='42501';end if; perform pg_advisory_xact_lock(hashtext('smb-beta-reset')); alter table public.beta_maintenance_tasks disable trigger user; alter table public.beta_part_operations disable trigger user; alter table public.beta_smb_bowling_directory disable trigger user; alter table smb_beta_private.profiles disable trigger user; alter table public.beta_smb_billiard_bookings disable trigger user; alter table smb_beta_private.bowling_centers disable trigger user; alter table public.beta_part_orders disable trigger user; alter table public.beta_bowling_balls disable trigger user; truncate public.beta_club_parts,public.beta_equipment,public.beta_equipment_works,public.beta_maintenance_videos,public.beta_manuals,public.beta_monitoring_users,public.beta_notebook_notes,public.beta_notebook_photos,public.beta_notebook_uploads,public.beta_part_order_edits,public.beta_part_order_receipts,public.beta_part_orders,public.beta_parts_library,public.beta_scheme_parts,public.beta_schemes,public.beta_smb_billiard_bookings,public.beta_smb_bowling_directory,public.beta_store_customers,public.beta_store_parts,public.beta_user_menu_preferences,smb_beta_private.bowling_centers,public.beta_bowling_balls,public.beta_club_lane_settings,public.beta_lane_error_types,public.beta_lane_error_category_archive,public.beta_lane_errors,public.beta_lane_frame_history,public.beta_maintenance_instructions,public.beta_instruction_steps,public.beta_maintenance_task_completions,public.beta_maintenance_tasks,public.beta_part_operations,public.beta_shopping_items,smb_beta_private.profiles; insert into public.beta_club_parts ("part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at") overriding system value select "part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at" from public.club_parts;
insert into public.beta_equipment ("equipment_id","bowling_center","name","photo_path","image_url","image_source_path","photo_public_id","photo_format","create_request_id","created_by","last_edit_request_id","last_edited_by") overriding system value select "equipment_id","bowling_center","name","photo_path","image_url","image_source_path","photo_public_id","photo_format","create_request_id","created_by","last_edit_request_id","last_edited_by" from public.equipment;
insert into public.beta_equipment_works ("work_id","equipment_id","bowling_center","description","phone","amount","work_date") overriding system value select "work_id","equipment_id","bowling_center","description","phone","amount","work_date" from public.equipment_works;
insert into public.beta_maintenance_videos ("video_id","name","video_url") overriding system value select "video_id","name","video_url" from public.maintenance_videos;
insert into public.beta_manuals ("manual_id","name","bowling_center","pdf_url","pdf_object_path") overriding system value select "manual_id","name","bowling_center","pdf_url","pdf_object_path" from public.manuals;
insert into public.beta_monitoring_users ("user_id","active","access_role","profile_payload") overriding system value select "user_id","active","access_role","profile_payload" from public.monitoring_users;
insert into public.beta_notebook_notes ("note_id","owner_id","body","photo_public_id","photo_format","legacy_photo_path","created_at","updated_at") overriding system value select "note_id","owner_id","body","photo_public_id","photo_format","legacy_photo_path","created_at","updated_at" from public.notebook_notes;
insert into public.beta_notebook_photos ("photo_id","note_id","owner_id","photo_public_id","photo_format","created_at") overriding system value select "photo_id","note_id","owner_id","photo_public_id","photo_format","created_at" from public.notebook_photos;
insert into public.beta_part_order_edits ("request_id","order_id","bowling_center","part_id","quantity_delta","patch_digest","actor","created_at") overriding system value select "request_id","order_id","bowling_center","part_id","quantity_delta","patch_digest","actor","created_at" from public.part_order_edits;
insert into public.beta_part_order_receipts ("request_id","order_id","bowling_center","part_id","quantity","received_at","actor","created_at") overriding system value select "request_id","order_id","bowling_center","part_id","quantity","received_at","actor","created_at" from public.part_order_receipts;
insert into public.beta_part_orders ("order_id","bowling_center","part_number","requested_quantity","requested_at","ordered_quantity","ordered_at","received_quantity","received_at","status","unit_price","total_amount","exported","currency","revision","create_request_id") overriding system value select "order_id","bowling_center","part_number","requested_quantity","requested_at","ordered_quantity","ordered_at","received_quantity","received_at","status","unit_price","total_amount","exported","currency","revision","create_request_id" from public.part_orders;
insert into public.beta_parts_library ("part_number","image_url") overriding system value select "part_number","image_url" from public.parts_library;
insert into public.beta_scheme_parts ("link_id","scheme_id","marker","part_number","coordinates","alternative_numbers") overriding system value select "link_id","scheme_id","marker","part_number","coordinates","alternative_numbers" from public.scheme_parts;
insert into public.beta_schemes ("scheme_id","manual_id","name","image_url","image_object_path") overriding system value select "scheme_id","manual_id","name","image_url","image_object_path" from public.schemes;
insert into public.beta_smb_billiard_bookings ("id","source_row","date","table_no","start_min","end_min","name","phone","comment","status","deleted","legacy_overlap","created_at","updated_at") overriding system value select "id","source_row","date","table_no","start_min","end_min","name","phone","comment","status","deleted","legacy_overlap","created_at","updated_at" from public.smb_billiard_bookings;
insert into public.beta_smb_bowling_directory ("id","owner_id","name","city","address","latitude","longitude","lane_count","equipment","contacts","is_open","created_at","updated_at","instagram_url") overriding system value select "id","owner_id","name","city","address","latitude","longitude","lane_count","equipment","contacts","is_open","created_at","updated_at","instagram_url" from public.smb_bowling_directory;
insert into public.beta_store_customers ("customer_key","label","created_at") overriding system value select "customer_key","label","created_at" from public.store_customers;
insert into public.beta_store_parts ("part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at") overriding system value select "part_id","part_number","bowling_center","image_url","photo_source","photo_path","photo_public_id","photo_format","create_request_id","created_by","created_at" from public.store_parts;
insert into public.beta_user_menu_preferences ("user_id","page_order","updated_at") overriding system value select "user_id","page_order","updated_at" from public.user_menu_preferences;
insert into smb_beta_private.bowling_centers ("code","selectable","address","latitude","longitude","created_at","updated_at","enabled","deleted_at") overriding system value select "code","selectable","address","latitude","longitude","created_at","updated_at","enabled","deleted_at" from smb_private.bowling_centers;
insert into public.beta_bowling_balls ("ball_id","bowling_center","inventory_number","weight","status","received_date","in_play_date","written_off_date","created_at") overriding system value select "ball_id","bowling_center","inventory_number","weight","status","received_date","in_play_date","written_off_date","created_at" from public.bowling_balls;
insert into public.beta_club_lane_settings ("bowling_center","lane_count") overriding system value select "bowling_center","lane_count" from public.club_lane_settings;
insert into public.beta_lane_error_types ("type_id","bowling_center","name","source_code","created_at") overriding system value select "type_id","bowling_center","name","source_code","created_at" from public.lane_error_types;
insert into public.beta_lane_error_category_archive ("bowling_center","period","lane_number","error_type_id","error_count","source_method","source_sheet","source_sheet_id","source_row") overriding system value select "bowling_center","period","lane_number","error_type_id","error_count","source_method","source_sheet","source_sheet_id","source_row" from public.lane_error_category_archive;
insert into public.beta_lane_errors ("error_id","bowling_center","lane_number","error_date","error_type_id","entry_kind","occurred_at","source_row","source_id","source_center","created_by","created_at") overriding system value select "error_id","bowling_center","lane_number","error_date","error_type_id","entry_kind","occurred_at","source_row","source_id","source_center","created_by","created_at" from public.lane_errors;
insert into public.beta_lane_frame_history ("bowling_center","frame_date","entry_kind","frame_type","lane_values","source_id","updated_at") overriding system value select "bowling_center","frame_date","entry_kind","frame_type","lane_values","source_id","updated_at" from public.lane_frame_history;
insert into public.beta_maintenance_instructions ("bowling_center","instruction_id","title","source_order","created_at","updated_at") overriding system value select "bowling_center","instruction_id","title","source_order","created_at","updated_at" from public.maintenance_instructions;
insert into public.beta_instruction_steps ("bowling_center","step_id","instruction_id","position","content_type","body","source_photo_path","photo_public_id","photo_format","video_url","updated_at") overriding system value select "bowling_center","step_id","instruction_id","position","content_type","body","source_photo_path","photo_public_id","photo_format","video_url","updated_at" from public.instruction_steps;
insert into public.beta_maintenance_task_completions ("request_id","bowling_center","task_id","performed_by","previous_due","completed_date","next_due_date","completed_at","task_group") overriding system value select "request_id","bowling_center","task_id","performed_by","previous_due","completed_date","next_due_date","completed_at","task_group" from public.maintenance_task_completions;
insert into public.beta_maintenance_tasks ("bowling_center","task_id","title","assignee","equipment","instruction_id","period_days","last_completed_date","source_order","created_at","updated_at") overriding system value select "bowling_center","task_id","title","assignee","equipment","instruction_id","period_days","last_completed_date","source_order","created_at","updated_at" from public.maintenance_tasks;
insert into public.beta_part_operations ("operation_id","occurred_at","time_known","part_id","bowling_center","operation_type","quantity","equipment_id","created_by","buyer") overriding system value select "operation_id","occurred_at","time_known","part_id","bowling_center","operation_type","quantity","equipment_id","created_by","buyer" from public.part_operations;
insert into public.beta_shopping_items ("shopping_id","bowling_center","name","photo_path","purchase_date","purchase_url","image_url","created_at","quantity","unit_price","currency","photo_public_id","photo_format","created_by","create_request_id") overriding system value select "shopping_id","bowling_center","name","photo_path","purchase_date","purchase_url","image_url","created_at","quantity","unit_price","currency","photo_public_id","photo_format","created_by","create_request_id" from public.shopping_items;
insert into smb_beta_private.profiles ("email","user_id","owner","enabled","private_comment","clubs","permissions","claim_id","owner_code_hash","created_at","updated_at","staff_grants","staff_created_by","staff_home_center","staff_label") overriding system value select "email","user_id","owner","enabled","private_comment","clubs","permissions","claim_id","owner_code_hash","created_at","updated_at","staff_grants","staff_created_by","staff_home_center","staff_label" from smb_private.profiles; alter table public.beta_maintenance_tasks enable trigger user; alter table public.beta_part_operations enable trigger user; alter table public.beta_smb_bowling_directory enable trigger user; alter table smb_beta_private.profiles enable trigger user; alter table public.beta_smb_billiard_bookings enable trigger user; alter table smb_beta_private.bowling_centers enable trigger user; alter table public.beta_part_orders enable trigger user; alter table public.beta_bowling_balls enable trigger user; end; $beta$; revoke all on function public.beta_reset_data() from public,anon; grant execute on function public.beta_reset_data() to authenticated;