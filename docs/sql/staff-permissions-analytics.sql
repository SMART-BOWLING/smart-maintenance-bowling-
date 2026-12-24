alter table smb_private.profiles drop constraint profiles_permissions_check, add constraint profiles_permissions_check check (permissions <@ array['game.read','manuals.read','manuals.create','manuals.edit','manuals.delete','parts.read','stock.read','stock.create','stock.receive','stock.take','stock.delete','store.read','store.create','store.receive','store.take','store.delete','orders.read','orders.create','orders.edit','orders.receive','orders.delete','equipment.read','equipment.create','equipment.edit','equipment.delete','equipment.work-create','equipment.work-edit','equipment.work-delete','shopping.read','shopping.create','shopping.delete','balls.read','balls.create','balls.play','balls.write-off','balls.delete','balls.analytics','frames.read','frames.create','frames.edit','frames.delete','frames.analytics','lanes.read','lanes.create','lanes.analytics','instructions.read','instructions.create','instructions.edit','instructions.delete','tasks.read','tasks.complete','all-tasks.read','all-tasks.create','all-tasks.edit','all-tasks.delete','videos.read','notebook.read','notebook.create','notebook.edit','notebook.delete','settings.lanes','reserve.read','reserve.create','reserve.edit','reserve.delete','reserve.analytics','bowling-centers.read','bowling-centers.create','bowling-centers.edit','bowling-centers.delete']::text[]);
create function smb_private.explicit_page_access(permission text, center text default null) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.smb_my_profile_row() p where p.personal and p.enabled and (p.owner or (permission=any(p.permissions) and (split_part(permission,'.',1)||'.read')=any(p.permissions) and (center is null or center=any(p.clubs)))))
$$;
revoke all on function smb_private.explicit_page_access(text,text) from public,anon;
grant execute on function smb_private.explicit_page_access(text,text) to authenticated;
create function smb_private.directory_owner_id() returns uuid language sql stable security definer set search_path='' as $$
 select p.user_id from smb_private.profiles p where p.owner and p.enabled and smb_private.explicit_page_access('bowling-centers.read',null) limit 1
$$;
revoke all on function smb_private.directory_owner_id() from public,anon;
grant execute on function smb_private.directory_owner_id() to authenticated;
alter table public.smb_bowling_directory alter column owner_id set default smb_private.directory_owner_id();
revoke insert,update on public.smb_bowling_directory from authenticated;
grant insert(name,city,address,latitude,longitude,lane_count,equipment,contacts,is_open,instagram_url) on public.smb_bowling_directory to authenticated;
grant update(name,city,address,latitude,longitude,lane_count,equipment,contacts,is_open,instagram_url) on public.smb_bowling_directory to authenticated;
drop policy "Owner may manage own directory" on public.smb_bowling_directory;
create policy smb_directory_select on public.smb_bowling_directory for select to authenticated using (owner_id=(select smb_private.directory_owner_id()) and (select smb_private.explicit_page_access('bowling-centers.read',null)));
create policy smb_directory_insert on public.smb_bowling_directory for insert to authenticated with check (owner_id=(select smb_private.directory_owner_id()) and (select smb_private.explicit_page_access('bowling-centers.create',null)));
create policy smb_directory_update on public.smb_bowling_directory for update to authenticated using (owner_id=(select smb_private.directory_owner_id()) and (select smb_private.explicit_page_access('bowling-centers.edit',null))) with check (owner_id=(select smb_private.directory_owner_id()) and (select smb_private.explicit_page_access('bowling-centers.edit',null)));
create policy smb_directory_delete on public.smb_bowling_directory for delete to authenticated using (owner_id=(select smb_private.directory_owner_id()) and (select smb_private.explicit_page_access('bowling-centers.delete',null)));
alter policy smb_billiard_owner_select on public.smb_billiard_bookings using ((select smb_private.explicit_page_access('reserve.read','LUCKY STRIKE KH')));
alter policy smb_billiard_owner_insert on public.smb_billiard_bookings with check ((select smb_private.explicit_page_access('reserve.create','LUCKY STRIKE KH')) and source_row is null and not deleted and not legacy_overlap);
alter policy smb_billiard_owner_update on public.smb_billiard_bookings using (not deleted and (select smb_private.explicit_page_access('reserve.edit','LUCKY STRIKE KH') or smb_private.explicit_page_access('reserve.delete','LUCKY STRIKE KH'))) with check ((select smb_private.explicit_page_access('reserve.edit','LUCKY STRIKE KH') or smb_private.explicit_page_access('reserve.delete','LUCKY STRIKE KH')));
create or replace function smb_private.guard_billiard_booking() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if current_user='authenticated' then
  if tg_op='INSERT' then
   if not smb_private.explicit_page_access('reserve.create','LUCKY STRIKE KH') then raise exception using errcode='42501',message='Нет права создавать брони.';end if;
  elsif new.deleted is distinct from old.deleted then
   if old.deleted or not new.deleted or not smb_private.explicit_page_access('reserve.delete','LUCKY STRIKE KH') or (new.date,new.table_no,new.start_min,new.end_min,new.name,new.phone,new.comment,new.status) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.name,old.phone,old.comment,old.status) then raise exception using errcode='42501',message='Нет права отменять бронь.';end if;
  elsif not smb_private.explicit_page_access('reserve.edit','LUCKY STRIKE KH') then raise exception using errcode='42501',message='Нет права редактировать бронь.';end if;
 end if;
 if tg_op='INSERT' or (new.date,new.table_no,new.start_min,new.end_min,new.deleted) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.deleted) then
  if not new.deleted then
   if exists(select 1 from public.smb_billiard_bookings b where b.date=new.date and b.table_no=new.table_no and not b.deleted and b.id<>new.id and b.start_min<new.end_min and b.end_min>new.start_min) then raise exception using errcode='23P01',message='Стол уже забронирован на это время.';end if;
   new.legacy_overlap=false;
  end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $$;
alter policy profile_allow_select on public.lane_frame_history using (smb_private.has_profile((select auth.uid())) and (smb_private.can_user((select auth.uid()),bowling_center,'frames.read') or smb_private.can_user((select auth.uid()),bowling_center,'lanes.analytics')));
alter policy profile_limit_select on public.lane_frame_history using (not smb_private.has_profile((select auth.uid())) or (smb_private.can_user((select auth.uid()),bowling_center,'frames.read') or smb_private.can_user((select auth.uid()),bowling_center,'lanes.analytics')));
