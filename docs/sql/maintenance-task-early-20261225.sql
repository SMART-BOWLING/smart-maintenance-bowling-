CREATE OR REPLACE FUNCTION public.complete_maintenance_task_early(p_center text, p_task text, p_due date, p_request uuid)
 RETURNS maintenance_tasks
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); t public.maintenance_tasks; prev public.maintenance_task_completions; d date:=(now() at time zone 'Europe/Kyiv')::date;
begin if actor is null or p_center is null or not smb_private.center_exists(p_center) or not smb_private.can_user(actor,p_center,'tasks.complete') then raise exception 'Нет доступа к клубу' using errcode='42501';end if;
 if p_task is null or p_due is null or p_request is null then raise exception 'Некорректная задача';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prev from public.maintenance_task_completions where request_id=p_request;
 if found then
  if prev.bowling_center<>p_center or prev.task_id<>p_task or prev.performed_by<>actor or prev.previous_due<>p_due then raise exception 'Запрос уже выполнен';end if;
  select * into t from public.maintenance_tasks where bowling_center=p_center and task_id=p_task;return t;
 end if;
 select * into t from public.maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found then raise exception 'Задача не найдена';end if;
 if t.next_due_date<>p_due or t.next_due_date<=d then raise exception 'Срок уже изменился. Обновите задачи.';end if;
 if t.last_completed_date>=d then raise exception 'Задача уже выполнена сегодня.';end if;
 update public.maintenance_tasks set last_completed_date=d,updated_at=now() where bowling_center=p_center and task_id=p_task returning * into t;
 insert into public.maintenance_task_completions(request_id,bowling_center,task_id,performed_by,previous_due,completed_date,next_due_date,task_group) values(p_request,p_center,p_task,actor,p_due,d,t.next_due_date,t.task_group);
 return t;
end $function$
;
revoke all on function public.complete_maintenance_task_early(text,text,date,uuid) from public,anon;
grant execute on function public.complete_maintenance_task_early(text,text,date,uuid) to authenticated,service_role;
