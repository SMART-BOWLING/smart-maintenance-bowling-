CREATE OR REPLACE FUNCTION public.beta_maintenance_task_checklist(p_center text, p_task text, p_split boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with tasks as materialized (
 select t.task_id,t.instruction_id,t.next_due_date,t.equipment,t.title,t.step_progress
 from public.beta_maintenance_tasks t where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
), ranked as materialized (
 select s.instruction_id,s.step_id,s.position,s.updated_at,
 case when s.content_type='ТЕКСТ' and (s.body ~ '^[0-9]+[.][[:space:]]' or (p_split and s.instruction_id in ('2a64ef54','b05463a9-76b5-5348-ac16-1b56affbed9a','1d07c830-1a91-588b-a6bd-42ae3b856995') and s.body like 'Дополнение SMB · %')) then 0
 when s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %' then 1
 when s.content_type in ('ФОТО','ВІДЕО') then 2 else 3 end priority
 from public.beta_instruction_steps s join (select distinct instruction_id from tasks where instruction_id is not null) i on i.instruction_id=s.instruction_id
 where s.bowling_center=p_center
), thresholds as (
 select instruction_id,min(priority) as priority from ranked group by instruction_id
), eligible as materialized (
 select r.*, (p_split and r.instruction_id in ('2a64ef54','b05463a9-76b5-5348-ac16-1b56affbed9a','1d07c830-1a91-588b-a6bd-42ae3b856995') and r.step_id in ('719a8f62-deed-50cc-a2d6-62d2556d36a4','711b8d1c-dd14-5e07-8468-770161858d29','d67abc10-b7d7-5848-82fa-c47a133df64d','eb4b5162-84d8-5904-8b4f-2b63439630d4','b5b295b4-f1ca-57e8-a7dd-8917043da8f3','81d09eef-688d-5a4a-bce2-2e9b04af039e','7d58e0fa-f309-544f-a76c-3ce34f2a582e','aeaef3aa-5619-52bb-8fbe-d8d5fec94db6','85436fe0-8cd9-555a-8444-44cc7e1900a9','484f3d52-72c8-5ada-92e7-e501ff29576f','eccb3d08-9d8e-5855-971d-8c317c812aa9','1e309608-d97e-53b6-b7df-d4fbbbac3153','b8f1df30-5499-5eb6-894a-339166b54e6d','b17fd64d-6369-576e-9199-8ccfd106015b','e87e257b-0dbf-5153-a9d4-5091d3a2113f','ead7f8a2-c501-50ea-8036-2782a68da988','63c32766342a734d768e2921550e7c96','db0226b41051e42712e050cd8273f629','4d8b896542c1b0a6cfbdb778918472f1','20f6f5e3-ee8a-574d-a266-f478e2d2a72c','6874dddcaf3e633869c8fdd986289af4','0d5dc236e9aabba9560c59d276622b5f','95231856ff266fe42b6f6e42107356a9','3f88ba4791ff990c8b7a3a51d11a936c','7fe35d6131a6b8aef22113148a208a64','8eaf246145a649a3b14c81c10faf2418','c2a84ff3d02ca40b853500fc392d0bee','3d60b7139a1c239099f0c5a3755c5efd','f30c4cbb7ee2a2170710336266a2a51b','e9832fb63ba22445a66fe404979d6cc3','c2ca93345fb1081878f507f0d474fe8a','01942a0c7409fb024603d2dc699e0d4a','a6f1ae266072f0bb1759c1a029a87725')) as advanced from ranked r join thresholds m on m.instruction_id=r.instruction_id
 where r.priority=m.priority and r.priority<3
)
select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked,'basic_steps',x.basic_steps,'advanced_steps',x.advanced_steps) order by t.task_id),'[]'::jsonb)
from tasks t
cross join lateral (
 select coalesce(jsonb_agg(e.step_id order by e.position,e.step_id),'[]'::jsonb) steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where t.step_progress->e.step_id = to_jsonb(e.updated_at)),'[]'::jsonb) checked,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where not e.advanced),'[]'::jsonb) basic_steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where e.advanced),'[]'::jsonb) advanced_steps
 from eligible e where e.instruction_id=t.instruction_id
) x
$function$;
REVOKE ALL ON FUNCTION public.beta_maintenance_task_checklist(text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.beta_maintenance_task_checklist(text,text,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.beta_set_maintenance_task_step(p_center text, p_task text, p_due date, p_step text, p_done boolean, p_split boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.beta_maintenance_tasks; state jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not coalesce(public.beta_access() and smb_beta_private.center_exists(p_center) and smb_beta_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_step is null or p_done is null or p_due is null then raise exception 'Некорректная отметка'; end if;
 select * into t from public.beta_maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
 state:=public.beta_maintenance_task_checklist(p_center,p_task,p_split)->0;
 if not coalesce((state->'steps') ? p_step,false) then raise exception 'Пункт изменился. Обновите инструкцию.'; end if;
 select updated_at into stamp from public.beta_instruction_steps where bowling_center=p_center and instruction_id=t.instruction_id and step_id=p_step;
 if stamp is null then raise exception 'Пункт не найден'; end if;
 update public.beta_maintenance_tasks set step_progress=case when p_done then jsonb_set(step_progress,ARRAY[p_step],to_jsonb(stamp),true) else step_progress-p_step end where bowling_center=p_center and task_id=p_task;
 return public.beta_maintenance_task_checklist(p_center,p_task,p_split)->0;
end $function$;
REVOKE ALL ON FUNCTION public.beta_set_maintenance_task_step(text,text,date,text,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.beta_set_maintenance_task_step(text,text,date,text,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.maintenance_task_checklist(p_center text, p_task text, p_split boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with tasks as materialized (
 select t.task_id,t.instruction_id,t.next_due_date,t.equipment,t.title,t.step_progress
 from public.maintenance_tasks t where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
), ranked as materialized (
 select s.instruction_id,s.step_id,s.position,s.updated_at,
 case when s.content_type='ТЕКСТ' and (s.body ~ '^[0-9]+[.][[:space:]]' or (p_split and s.instruction_id in ('2a64ef54','b05463a9-76b5-5348-ac16-1b56affbed9a','1d07c830-1a91-588b-a6bd-42ae3b856995') and s.body like 'Дополнение SMB · %')) then 0
 when s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %' then 1
 when s.content_type in ('ФОТО','ВІДЕО') then 2 else 3 end priority
 from public.instruction_steps s join (select distinct instruction_id from tasks where instruction_id is not null) i on i.instruction_id=s.instruction_id
 where s.bowling_center=p_center
), thresholds as (
 select instruction_id,min(priority) as priority from ranked group by instruction_id
), eligible as materialized (
 select r.*, (p_split and r.instruction_id in ('2a64ef54','b05463a9-76b5-5348-ac16-1b56affbed9a','1d07c830-1a91-588b-a6bd-42ae3b856995') and r.step_id in ('719a8f62-deed-50cc-a2d6-62d2556d36a4','711b8d1c-dd14-5e07-8468-770161858d29','d67abc10-b7d7-5848-82fa-c47a133df64d','eb4b5162-84d8-5904-8b4f-2b63439630d4','b5b295b4-f1ca-57e8-a7dd-8917043da8f3','81d09eef-688d-5a4a-bce2-2e9b04af039e','7d58e0fa-f309-544f-a76c-3ce34f2a582e','aeaef3aa-5619-52bb-8fbe-d8d5fec94db6','85436fe0-8cd9-555a-8444-44cc7e1900a9','484f3d52-72c8-5ada-92e7-e501ff29576f','eccb3d08-9d8e-5855-971d-8c317c812aa9','1e309608-d97e-53b6-b7df-d4fbbbac3153','b8f1df30-5499-5eb6-894a-339166b54e6d','b17fd64d-6369-576e-9199-8ccfd106015b','e87e257b-0dbf-5153-a9d4-5091d3a2113f','ead7f8a2-c501-50ea-8036-2782a68da988','63c32766342a734d768e2921550e7c96','db0226b41051e42712e050cd8273f629','4d8b896542c1b0a6cfbdb778918472f1','20f6f5e3-ee8a-574d-a266-f478e2d2a72c','6874dddcaf3e633869c8fdd986289af4','0d5dc236e9aabba9560c59d276622b5f','95231856ff266fe42b6f6e42107356a9','3f88ba4791ff990c8b7a3a51d11a936c','7fe35d6131a6b8aef22113148a208a64','8eaf246145a649a3b14c81c10faf2418','c2a84ff3d02ca40b853500fc392d0bee','3d60b7139a1c239099f0c5a3755c5efd','f30c4cbb7ee2a2170710336266a2a51b','e9832fb63ba22445a66fe404979d6cc3','c2ca93345fb1081878f507f0d474fe8a','01942a0c7409fb024603d2dc699e0d4a','a6f1ae266072f0bb1759c1a029a87725')) as advanced from ranked r join thresholds m on m.instruction_id=r.instruction_id
 where r.priority=m.priority and r.priority<3
)
select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked,'basic_steps',x.basic_steps,'advanced_steps',x.advanced_steps) order by t.task_id),'[]'::jsonb)
from tasks t
cross join lateral (
 select coalesce(jsonb_agg(e.step_id order by e.position,e.step_id),'[]'::jsonb) steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where t.step_progress->e.step_id = to_jsonb(e.updated_at)),'[]'::jsonb) checked,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where not e.advanced),'[]'::jsonb) basic_steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where e.advanced),'[]'::jsonb) advanced_steps
 from eligible e where e.instruction_id=t.instruction_id
) x
$function$;
REVOKE ALL ON FUNCTION public.maintenance_task_checklist(text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.maintenance_task_checklist(text,text,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_maintenance_task_step(p_center text, p_task text, p_due date, p_step text, p_done boolean, p_split boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.maintenance_tasks; state jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not coalesce(smb_private.center_exists(p_center) and smb_private.can_user(auth.uid(),p_center,'tasks.complete'),false) then raise exception 'Нет доступа к задаче' using errcode='42501'; end if;
 if p_step is null or p_done is null or p_due is null then raise exception 'Некорректная отметка'; end if;
 select * into t from public.maintenance_tasks where bowling_center=p_center and task_id=p_task for update;
 if not found or t.next_due_date is distinct from p_due then raise exception 'Задача изменилась. Обновите страницу.'; end if;
 state:=public.maintenance_task_checklist(p_center,p_task,p_split)->0;
 if not coalesce((state->'steps') ? p_step,false) then raise exception 'Пункт изменился. Обновите инструкцию.'; end if;
 select updated_at into stamp from public.instruction_steps where bowling_center=p_center and instruction_id=t.instruction_id and step_id=p_step;
 if stamp is null then raise exception 'Пункт не найден'; end if;
 update public.maintenance_tasks set step_progress=case when p_done then jsonb_set(step_progress,ARRAY[p_step],to_jsonb(stamp),true) else step_progress-p_step end where bowling_center=p_center and task_id=p_task;
 return public.maintenance_task_checklist(p_center,p_task,p_split)->0;
end $function$;
REVOKE ALL ON FUNCTION public.set_maintenance_task_step(text,text,date,text,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_maintenance_task_step(text,text,date,text,boolean,boolean) TO authenticated, service_role;