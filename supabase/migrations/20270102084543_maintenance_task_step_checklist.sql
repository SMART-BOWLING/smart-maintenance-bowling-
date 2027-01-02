
alter table public.maintenance_tasks add column if not exists step_progress jsonb not null default '{}'::jsonb;
create or replace function public.maintenance_task_checklist(p_center text,p_task text default null) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked) order by t.task_id),'[]'::jsonb)
 from public.maintenance_tasks t
 cross join lateral (
  select coalesce(jsonb_agg(s.step_id order by s.position,s.step_id),'[]'::jsonb) steps,
   coalesce(jsonb_agg(s.step_id order by s.position,s.step_id) filter(where t.step_progress->s.step_id = to_jsonb(s.updated_at)),'[]'::jsonb) checked
  from public.instruction_steps s where s.bowling_center=t.bowling_center and s.instruction_id=t.instruction_id
   and (case when exists(select 1 from public.instruction_steps a where a.bowling_center=t.bowling_center and a.instruction_id=t.instruction_id and a.content_type='ТЕКСТ' and a.body ~ '^[0-9]+[.][[:space:]]') 
      then s.content_type='ТЕКСТ' and s.body ~ '^[0-9]+[.][[:space:]]'
      when exists(select 1 from public.instruction_steps a where a.bowling_center=t.bowling_center and a.instruction_id=t.instruction_id and a.content_type='ТЕКСТ' and btrim(coalesce(a.body,''))<>'' and a.body not like '## %')
      then s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %'
      else s.content_type in ('ФОТО','ВІДЕО') end)
 ) x where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
$$;
revoke all on function public.maintenance_task_checklist(text,text) from public,anon;
grant execute on function public.maintenance_task_checklist(text,text) to authenticated;
create or replace function public.set_maintenance_task_step(p_center text,p_task text,p_due date,p_step text,p_done boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.maintenance_tasks; state jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not coalesce(smb_private.center_exists(p_center) and smb_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_step is null or p_done is null or p_due is null then raise exception 'Некорректная отметка'; end if;
 select * into t from public.maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
 state:=public.maintenance_task_checklist(p_center,p_task)->0;
 if not coalesce((state->'steps') ? p_step,false) then raise exception 'Пункт изменился. Обновите инструкцию.'; end if;
 select updated_at into stamp from public.instruction_steps where bowling_center=p_center and instruction_id=t.instruction_id and step_id=p_step;
 if stamp is null then raise exception 'Пункт не найден'; end if;
 update public.maintenance_tasks set step_progress=case when p_done then jsonb_set(step_progress,ARRAY[p_step],to_jsonb(stamp),true) else step_progress-p_step end where bowling_center=p_center and task_id=p_task;
 return public.maintenance_task_checklist(p_center,p_task)->0;
end $$;
revoke all on function public.set_maintenance_task_step(text,text,date,text,boolean) from public,anon;
grant execute on function public.set_maintenance_task_step(text,text,date,text,boolean) to authenticated;
create or replace function public.complete_maintenance_task_checked(p_center text,p_task text,p_due date,p_request uuid,p_early boolean default false) returns public.maintenance_tasks
language plpgsql security definer set search_path='' as $$
declare t public.maintenance_tasks; state jsonb;
begin
 if auth.uid() is null or not coalesce(smb_private.center_exists(p_center) and smb_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_request is null or p_due is null then raise exception 'Некорректная задача'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 if not exists(select 1 from public.maintenance_task_completions where request_id=p_request) then
  select * into t from public.maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
  if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
  state:=public.maintenance_task_checklist(p_center,p_task)->0;
  if jsonb_array_length(state->'steps') <> jsonb_array_length(state->'checked') then raise exception 'Отметьте все пункты инструкции перед завершением.'; end if;
 end if;
 if p_early then return public.complete_maintenance_task_early(p_center,p_task,p_due,p_request); end if;
 return public.complete_maintenance_task(p_center,p_task,p_due,p_request);
end $$;
revoke all on function public.complete_maintenance_task_checked(text,text,date,uuid,boolean) from public,anon;
grant execute on function public.complete_maintenance_task_checked(text,text,date,uuid,boolean) to authenticated;


alter table public.beta_maintenance_tasks add column if not exists step_progress jsonb not null default '{}'::jsonb;
create or replace function public.beta_maintenance_task_checklist(p_center text,p_task text default null) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked) order by t.task_id),'[]'::jsonb)
 from public.beta_maintenance_tasks t
 cross join lateral (
  select coalesce(jsonb_agg(s.step_id order by s.position,s.step_id),'[]'::jsonb) steps,
   coalesce(jsonb_agg(s.step_id order by s.position,s.step_id) filter(where t.step_progress->s.step_id = to_jsonb(s.updated_at)),'[]'::jsonb) checked
  from public.beta_instruction_steps s where s.bowling_center=t.bowling_center and s.instruction_id=t.instruction_id
   and (case when exists(select 1 from public.beta_instruction_steps a where a.bowling_center=t.bowling_center and a.instruction_id=t.instruction_id and a.content_type='ТЕКСТ' and a.body ~ '^[0-9]+[.][[:space:]]') 
      then s.content_type='ТЕКСТ' and s.body ~ '^[0-9]+[.][[:space:]]'
      when exists(select 1 from public.beta_instruction_steps a where a.bowling_center=t.bowling_center and a.instruction_id=t.instruction_id and a.content_type='ТЕКСТ' and btrim(coalesce(a.body,''))<>'' and a.body not like '## %')
      then s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %'
      else s.content_type in ('ФОТО','ВІДЕО') end)
 ) x where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
$$;
revoke all on function public.beta_maintenance_task_checklist(text,text) from public,anon;
grant execute on function public.beta_maintenance_task_checklist(text,text) to authenticated;
create or replace function public.beta_set_maintenance_task_step(p_center text,p_task text,p_due date,p_step text,p_done boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.beta_maintenance_tasks; state jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not coalesce(public.beta_access() and smb_beta_private.center_exists(p_center) and smb_beta_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_step is null or p_done is null or p_due is null then raise exception 'Некорректная отметка'; end if;
 select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
 state:=public.beta_maintenance_task_checklist(p_center,p_task)->0;
 if not coalesce((state->'steps') ? p_step,false) then raise exception 'Пункт изменился. Обновите инструкцию.'; end if;
 select updated_at into stamp from public.beta_instruction_steps where bowling_center=p_center and instruction_id=t.instruction_id and step_id=p_step;
 if stamp is null then raise exception 'Пункт не найден'; end if;
 update public.beta_maintenance_tasks set step_progress=case when p_done then jsonb_set(step_progress,ARRAY[p_step],to_jsonb(stamp),true) else step_progress-p_step end where bowling_center=p_center and task_id=p_task;
 return public.beta_maintenance_task_checklist(p_center,p_task)->0;
end $$;
revoke all on function public.beta_set_maintenance_task_step(text,text,date,text,boolean) from public,anon;
grant execute on function public.beta_set_maintenance_task_step(text,text,date,text,boolean) to authenticated;
create or replace function public.beta_complete_maintenance_task_checked(p_center text,p_task text,p_due date,p_request uuid,p_early boolean default false) returns public.beta_maintenance_tasks
language plpgsql security definer set search_path='' as $$
declare t public.beta_maintenance_tasks; state jsonb;
begin
 if auth.uid() is null or not coalesce(public.beta_access() and smb_beta_private.center_exists(p_center) and smb_beta_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_request is null or p_due is null then raise exception 'Некорректная задача'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 if not exists(select 1 from public.beta_maintenance_task_completions where request_id=p_request) then
  select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
  if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
  state:=public.beta_maintenance_task_checklist(p_center,p_task)->0;
  if jsonb_array_length(state->'steps') <> jsonb_array_length(state->'checked') then raise exception 'Отметьте все пункты инструкции перед завершением.'; end if;
 end if;
 if p_early then return public.beta_complete_maintenance_task_early(p_center,p_task,p_due,p_request); end if;
 return public.beta_complete_maintenance_task(p_center,p_task,p_due,p_request);
end $$;
revoke all on function public.beta_complete_maintenance_task_checked(text,text,date,uuid,boolean) from public,anon;
grant execute on function public.beta_complete_maintenance_task_checked(text,text,date,uuid,boolean) to authenticated;


create or replace function smb_private.reset_maintenance_step_progress() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.last_completed_date is distinct from old.last_completed_date or new.instruction_id is distinct from old.instruction_id or new.equipment is distinct from old.equipment then new.step_progress:='{}'::jsonb; end if;
 return new;
end $$;
revoke all on function smb_private.reset_maintenance_step_progress() from public,anon,authenticated;

drop trigger if exists smb_reset_step_progress on public.maintenance_tasks;
create trigger smb_reset_step_progress before update on public.maintenance_tasks for each row execute function smb_private.reset_maintenance_step_progress();
drop trigger if exists smb_reset_step_progress on public.beta_maintenance_tasks;
create trigger smb_reset_step_progress before update on public.beta_maintenance_tasks for each row execute function smb_private.reset_maintenance_step_progress();