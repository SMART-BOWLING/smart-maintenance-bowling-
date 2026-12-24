
alter table smb_private.profiles
 add column if not exists staff_grants jsonb not null default '{}'::jsonb,
 add column if not exists staff_created_by text,
 add column if not exists staff_home_center text,
 add column if not exists staff_label text not null default '';
-- Scope catalog: only club-specific modules, plus the user's own private notebook.
create or replace function smb_private.staff_grant_catalog(p_center text)
returns text[] language sql immutable set search_path='' as $$
select array[
'stock.read','stock.create','stock.receive','stock.take','stock.delete',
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
$$;
create or replace function smb_private.staff_scope(p smb_private.profiles)
returns jsonb language sql stable set search_path='' as $$
select coalesce((select jsonb_object_agg(g.key,g.value) from jsonb_each(p.staff_grants) g
 where p.enabled and not p.owner and g.key=any(p.clubs) and smb_private.center_exists(g.key) and jsonb_typeof(g.value)='array' and jsonb_array_length(g.value)>0),'{}'::jsonb)
$$;
create or replace function smb_private.profile_public(p smb_private.profiles)
returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('personal',true,'owner',p.owner,'enabled',smb_private.profile_effective(p),'clubs',smb_private.active_clubs(p.clubs),'permissions',p.permissions,'email',p.email,'staff_grants',smb_private.staff_scope(p))
$$;
create or replace function public.smb_my_profile()
returns jsonb language sql stable security definer set search_path='' as $$
select coalesce((select smb_private.profile_public(p)||jsonb_build_object('enabled',smb_private.profile_effective(p) and smb_private.session_valid(p.user_id)) from smb_private.profiles p where p.user_id=auth.uid()),'null'::jsonb)
$$;
create or replace function smb_private.staff_prune_grants()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.clubs is distinct from old.clubs then
  select coalesce(jsonb_object_agg(g.key,g.value),'{}'::jsonb) into new.staff_grants from jsonb_each(new.staff_grants) g where g.key=any(new.clubs);
 end if; return new;
end $$;
create trigger smb_prune_staff_grants before update of clubs on smb_private.profiles for each row execute function smb_private.staff_prune_grants();
-- Owner can set a separate grant allowlist for each assigned center, atomically with the profile.
create or replace function public.smb_admin_save_profile_with_grants(p_email text,p_comment text,p_clubs text[],p_permissions text[],p_enabled boolean,p_grants jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g record; perms text[]; result jsonb; clean jsonb:='{}'::jsonb; e text:=lower(btrim(p_email));
begin
 if not smb_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 if p_grants is null or jsonb_typeof(p_grants)<>'object' or p_clubs is null then raise exception 'Проверьте права управляющего' using errcode='22023';end if;
 for g in select key,value from jsonb_each(p_grants) loop
  if not (g.key=any(p_clubs)) or not smb_private.center_assignable(g.key) or jsonb_typeof(g.value)<>'array' then raise exception 'Центр управляющего не назначен' using errcode='22023';end if;
  if exists(select 1 from jsonb_array_elements(g.value) x where jsonb_typeof(x)<>'string') then raise exception 'Некорректные права' using errcode='22023';end if;
  select coalesce(array_agg(distinct x order by x),array[]::text[]) into perms from jsonb_array_elements_text(g.value) x;
  if not perms<@smb_private.staff_grant_catalog(g.key) or exists(select 1 from unnest(perms) x where split_part(x,'.',2)<>'read' and not ((split_part(x,'.',1)||'.read')=any(perms))) then raise exception 'Права выходят за пределы клуба или отсутствует просмотр' using errcode='22023';end if;
  if cardinality(perms)>0 then clean:=clean||jsonb_build_object(g.key,to_jsonb(perms));end if;
 end loop;
 -- Existing owner-only profile RPC remains the single authority for ordinary profile writes.
 result:=public.smb_admin_save_profile(p_email,p_comment,p_clubs,p_permissions,p_enabled);
 update smb_private.profiles set staff_grants=clean,updated_at=now() where email=e and not owner;
 return result||jsonb_build_object('staff_grants',clean);
end $$;
-- Manager context never returns owner-private comments, other managers or unrelated employees.
create or replace function public.smb_staff_context()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare m smb_private.profiles; scope jsonb;
begin
 select * into m from smb_private.profiles where user_id=auth.uid();
 if not found or m.owner or not smb_private.session_valid(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
 scope:=smb_private.staff_scope(m);
 if scope='{}'::jsonb then raise exception 'Нет доступа' using errcode='42501';end if;
 return jsonb_build_object('grants',scope,'employees',coalesce((select jsonb_agg(jsonb_build_object('email',p.email,'label',p.staff_label,'center',p.staff_home_center,'enabled',p.enabled,'registered',p.user_id is not null,'permissions',p.permissions) order by p.email)
 from smb_private.profiles p where p.staff_created_by=m.email and not p.owner and p.email<>m.email and p.staff_grants='{}'::jsonb and p.staff_home_center is not null and p.clubs=array[p.staff_home_center] and scope ? p.staff_home_center and p.permissions<@array(select jsonb_array_elements_text(scope->p.staff_home_center))),'[]'::jsonb));
end $$;
create or replace function public.smb_staff_save_employee(p_center text,p_email text,p_label text,p_permissions text[],p_enabled boolean,p_create boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m smb_private.profiles; p smb_private.profiles; e text:=lower(btrim(p_email)); allowed text[];
begin
 select * into m from smb_private.profiles where user_id=auth.uid() for update;
 if not found or m.owner or not smb_private.session_valid(auth.uid()) or not m.enabled or p_center is null or not(p_center=any(m.clubs)) or not smb_private.center_exists(p_center) or not(m.staff_grants ? p_center) then raise exception 'Нет доступа к управлению сотрудниками этого клуба' using errcode='42501';end if;
 perform 1 from smb_private.bowling_centers where code=p_center and enabled and selectable and deleted_at is null for share;
 if not found then raise exception 'Клуб отключён' using errcode='42501';end if;
 allowed:=array(select jsonb_array_elements_text(m.staff_grants->p_center));
 if cardinality(allowed)=0 or e is null or e=m.email or e='bowlingblock.b@gmail.com' or length(e)>254 or e like '%@pinspotter.example.com' or e !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or p_permissions is null or p_enabled is null or p_create is null or length(coalesce(p_label,''))>200 then raise exception 'Проверьте данные сотрудника' using errcode='22023';end if;
 if not p_permissions<@allowed or not p_permissions<@smb_private.staff_grant_catalog(p_center) or exists(select 1 from unnest(p_permissions) x where x is null or (split_part(x,'.',2)<>'read' and not ((split_part(x,'.',1)||'.read')=any(p_permissions)))) or cardinality(p_permissions)<>(select count(distinct x) from unnest(p_permissions) x) then raise exception 'Вы не можете выдавать эти права' using errcode='42501';end if;
 select * into p from smb_private.profiles where email=e for update;
 if p_create then
  if found or exists(select 1 from auth.users u where lower(u.email)=e) then raise exception 'Эта учётная запись уже существует. Обратитесь к владельцу.' using errcode='42501';end if;
  insert into smb_private.profiles(email,clubs,permissions,enabled,staff_created_by,staff_home_center,staff_label) values(e,array[p_center],p_permissions,p_enabled,m.email,p_center,coalesce(p_label,'')) returning * into p;
 else
  if not found or p.owner or p.email=m.email or p.staff_created_by is distinct from m.email or p.staff_home_center is distinct from p_center or p.clubs<>array[p_center] or p.staff_grants<>'{}'::jsonb or not p.permissions<@allowed then raise exception 'Этот профиль управляется владельцем' using errcode='42501';end if;
  update smb_private.profiles set permissions=p_permissions,enabled=p_enabled,staff_label=coalesce(p_label,''),updated_at=now() where email=e returning * into p;
 end if;
 return jsonb_build_object('email',p.email,'center',p.staff_home_center,'enabled',p.enabled,'registered',p.user_id is not null,'permissions',p.permissions);
end $$;
revoke all on function smb_private.staff_grant_catalog(text),smb_private.staff_scope(smb_private.profiles),smb_private.staff_prune_grants() from public,anon,authenticated;
revoke all on function public.smb_admin_save_profile_with_grants(text,text,text[],text[],boolean,jsonb),public.smb_staff_context(),public.smb_staff_save_employee(text,text,text,text[],boolean,boolean) from public,anon;
grant execute on function public.smb_admin_save_profile_with_grants(text,text,text[],text[],boolean,jsonb),public.smb_staff_context(),public.smb_staff_save_employee(text,text,text,text[],boolean,boolean) to authenticated;
-- Owner's existing list retains every original field and adds grant/manager metadata.
create or replace function public.smb_admin_profiles()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if not smb_private.is_owner(auth.uid()) then raise exception 'Нет доступа' using errcode='42501';end if;
return coalesce((select jsonb_agg(jsonb_build_object('email',p.email,'owner',p.owner,'enabled',p.enabled,'effective_enabled',smb_private.profile_effective(p),'comment',p.private_comment,'clubs',p.clubs,'permissions',p.permissions,'registered',p.user_id is not null,'updated_at',p.updated_at,'google_linked',exists(select 1 from auth.identities i where i.user_id=p.user_id and i.provider='google'),'password_fallback',exists(select 1 from auth.users u where u.id=p.user_id and coalesce(u.encrypted_password,'')<>'') and not exists(select 1 from auth.identities i where i.user_id=p.user_id and i.provider='google'),'staff_grants',p.staff_grants,'staff_created_by',p.staff_created_by,'staff_home_center',p.staff_home_center,'staff_label',p.staff_label) order by p.owner desc,p.email) from smb_private.profiles p),'[]'::jsonb);end $$;
-- Backfill the public-facing payload without changing any existing rights.
update public.monitoring_users u set profile_payload=smb_private.profile_public(p) from smb_private.profiles p where p.user_id=u.user_id;
