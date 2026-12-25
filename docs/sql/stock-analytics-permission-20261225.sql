CREATE OR REPLACE FUNCTION smb_private.staff_grant_catalog(p_center text)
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