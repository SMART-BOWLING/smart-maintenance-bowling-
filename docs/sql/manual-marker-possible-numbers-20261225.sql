alter table public.scheme_parts add column alternative_numbers text[] not null default '{}'::text[];
create index scheme_parts_alternative_numbers_idx on public.scheme_parts using gin (alternative_numbers);
comment on column public.scheme_parts.alternative_numbers is 'Possible reference numbers for this specific manual marker only; does not imply stock or order equivalence.';
