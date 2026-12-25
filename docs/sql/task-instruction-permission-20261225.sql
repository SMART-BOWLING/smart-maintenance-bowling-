-- A task-only account may read the instructions linked to its club's tasks,
-- but not the independent instruction library. Scheduling editors also need
-- the complete list of instruction titles to assign an instruction to a task.
create policy smb_linked_instruction_metadata_only on public.maintenance_instructions
 as restrictive for select to authenticated
 using (
  not (select smb_private.has_profile(auth.uid()))
  or smb_private.can_user((select auth.uid()),bowling_center,'instructions.read')
  or smb_private.can_user((select auth.uid()),bowling_center,'all-tasks.create')
  or smb_private.can_user((select auth.uid()),bowling_center,'all-tasks.edit')
  or (
   (smb_private.can_user((select auth.uid()),bowling_center,'tasks.read')
    or smb_private.can_user((select auth.uid()),bowling_center,'all-tasks.read'))
   and exists(select 1 from public.maintenance_tasks t
    where t.bowling_center=maintenance_instructions.bowling_center and t.instruction_id=maintenance_instructions.instruction_id)
  )
 );
create policy smb_linked_instruction_steps_only on public.instruction_steps
 as restrictive for select to authenticated
 using (
  not (select smb_private.has_profile(auth.uid()))
  or smb_private.can_user((select auth.uid()),bowling_center,'instructions.read')
  or (
   (smb_private.can_user((select auth.uid()),bowling_center,'tasks.read')
    or smb_private.can_user((select auth.uid()),bowling_center,'all-tasks.read'))
   and exists(select 1 from public.maintenance_tasks t
    where t.bowling_center=instruction_steps.bowling_center and t.instruction_id=instruction_steps.instruction_id)
  )
 );
