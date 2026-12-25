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
 if p_action='take' then insert into public.beta_store_customers(customer_key,label) values(customer_key,customer) on conflict on constraint beta_store_customers_pkey do nothing;select c.label into customer from public.beta_store_customers c where c.customer_key=smb_beta_private.f_store_customer_key(p_buyer);end if;
 insert into public.beta_part_operations(operation_id,occurred_at,time_known,part_id,bowling_center,operation_type,quantity,buyer,created_by) values(p_request::text,now(),true,p_part_id,'STORE',operation,p_quantity,customer,p_user);
 select to_jsonb(s) into result from public.beta_store_parts_stock s where s.part_id=p_part_id;return coalesce(result,jsonb_build_object('part_id',p_part_id,'bowling_center','STORE','stock_quantity',0));
end $function$;
CREATE OR REPLACE FUNCTION smb_beta_private.guard_billiard_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if current_user='authenticated' then
  if tg_op='INSERT' then
   if not public.beta_smb_profile_allowed('LUCKY STRIKE KH','reserve.create') then raise exception using errcode='42501',message='Нет права создавать брони.';end if;
  elsif new.deleted is distinct from old.deleted then
   if old.deleted or not new.deleted or not public.beta_smb_profile_allowed('LUCKY STRIKE KH','reserve.delete') or (new.date,new.table_no,new.start_min,new.end_min,new.name,new.phone,new.comment,new.status) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.name,old.phone,old.comment,old.status) then raise exception using errcode='42501',message='Нет права отменять бронь.';end if;
  elsif not public.beta_smb_profile_allowed('LUCKY STRIKE KH','reserve.edit') then raise exception using errcode='42501',message='Нет права редактировать бронь.';end if;
 end if;
 if tg_op='INSERT' or (new.date,new.table_no,new.start_min,new.end_min,new.deleted) is distinct from (old.date,old.table_no,old.start_min,old.end_min,old.deleted) then
  if not new.deleted then
   if exists(select 1 from public.beta_smb_billiard_bookings b where b.date=new.date and b.table_no=new.table_no and not b.deleted and b.id<>new.id and b.start_min<new.end_min and b.end_min>new.start_min) then raise exception using errcode='23P01',message='Стол уже забронирован на это время.';end if;
   new.legacy_overlap=false;
  end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end $function$;
alter table public.beta_smb_bowling_directory alter column owner_id set default auth.uid();