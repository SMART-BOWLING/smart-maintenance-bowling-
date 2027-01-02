create or replace function public.maintenance_task_checklist(p_center text,p_task text default null) returns jsonb
language sql stable security invoker set search_path='' as $$
with tasks as materialized (
 select t.task_id,t.instruction_id,t.next_due_date,t.equipment,t.title,t.step_progress
 from public.maintenance_tasks t where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
), ranked as materialized (
 select s.instruction_id,s.step_id,s.position,s.updated_at,
 case when s.content_type='ТЕКСТ' and s.body ~ '^[0-9]+[.][[:space:]]' then 0
 when s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %' then 1
 when s.content_type in ('ФОТО','ВІДЕО') then 2 else 3 end priority
 from public.instruction_steps s join (select distinct instruction_id from tasks where instruction_id is not null) i on i.instruction_id=s.instruction_id
 where s.bowling_center=p_center
), thresholds as (
 select instruction_id,min(priority) as priority from ranked group by instruction_id
), eligible as materialized (
 select r.* from ranked r join thresholds m on m.instruction_id=r.instruction_id
 where r.priority=m.priority and r.priority<3
)
select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked) order by t.task_id),'[]'::jsonb)
from tasks t
cross join lateral (
 select coalesce(jsonb_agg(e.step_id order by e.position,e.step_id),'[]'::jsonb) steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where t.step_progress->e.step_id = to_jsonb(e.updated_at)),'[]'::jsonb) checked
 from eligible e where e.instruction_id=t.instruction_id
) x
$$;
create or replace function public.beta_maintenance_task_checklist(p_center text,p_task text default null) returns jsonb
language sql stable security invoker set search_path='' as $$
with tasks as materialized (
 select t.task_id,t.instruction_id,t.next_due_date,t.equipment,t.title,t.step_progress
 from public.beta_maintenance_tasks t where t.bowling_center=p_center and (p_task is null or t.task_id=p_task)
), ranked as materialized (
 select s.instruction_id,s.step_id,s.position,s.updated_at,
 case when s.content_type='ТЕКСТ' and s.body ~ '^[0-9]+[.][[:space:]]' then 0
 when s.content_type='ТЕКСТ' and btrim(coalesce(s.body,''))<>'' and s.body not like '## %' then 1
 when s.content_type in ('ФОТО','ВІДЕО') then 2 else 3 end priority
 from public.beta_instruction_steps s join (select distinct instruction_id from tasks where instruction_id is not null) i on i.instruction_id=s.instruction_id
 where s.bowling_center=p_center
), thresholds as (
 select instruction_id,min(priority) as priority from ranked group by instruction_id
), eligible as materialized (
 select r.* from ranked r join thresholds m on m.instruction_id=r.instruction_id
 where r.priority=m.priority and r.priority<3
)
select coalesce(jsonb_agg(jsonb_build_object('task_id',t.task_id,'instruction_id',t.instruction_id,'due',t.next_due_date,'equipment',t.equipment,'title',t.title,'steps',x.steps,'checked',x.checked) order by t.task_id),'[]'::jsonb)
from tasks t
cross join lateral (
 select coalesce(jsonb_agg(e.step_id order by e.position,e.step_id),'[]'::jsonb) steps,
 coalesce(jsonb_agg(e.step_id order by e.position,e.step_id) filter(where t.step_progress->e.step_id = to_jsonb(e.updated_at)),'[]'::jsonb) checked
 from eligible e where e.instruction_id=t.instruction_id
) x
$$;