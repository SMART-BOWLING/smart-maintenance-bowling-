create table if not exists smb_private.stock_reference_prices (
 bowling_center text not null check (bowling_center in ('SKYMALL','BLOCKBUSTER','LUCKY STRIKE KH')),
 normalized_number text not null check (length(normalized_number) between 1 and 80),
 unit_usd numeric(12,2) not null check(unit_usd>=0),
 supplier_sku text not null,
 source_kind text not null check(source_kind in ('catalog','analog')),
 quoted_on date not null,
 primary key(bowling_center,normalized_number)
);
alter table smb_private.stock_reference_prices enable row level security;
revoke all on table smb_private.stock_reference_prices from public,anon,authenticated;
create or replace function public.stock_reference_prices(p_center text)
returns table(normalized_number text,unit_usd numeric,supplier_sku text,source_kind text,quoted_on date)
language sql stable security definer set search_path=''
as $$select p.normalized_number,p.unit_usd,p.supplier_sku,p.source_kind,p.quoted_on from smb_private.stock_reference_prices p where p.bowling_center=p_center and smb_private.is_owner(auth.uid())$$;
revoke all on function public.stock_reference_prices(text) from public,anon,authenticated;
grant execute on function public.stock_reference_prices(text) to authenticated;
create or replace function public.beta_stock_reference_prices(p_center text)
returns table(normalized_number text,unit_usd numeric,supplier_sku text,source_kind text,quoted_on date)
language sql stable security invoker set search_path=''
as $$select * from public.stock_reference_prices(p_center)$$;
revoke all on function public.beta_stock_reference_prices(text) from public,anon,authenticated;
grant execute on function public.beta_stock_reference_prices(text) to authenticated;
comment on table smb_private.stock_reference_prices is 'Read-only approximate current replacement values; private owner-only, reference shared with beta. No inventory changes or historical actual costs.';
