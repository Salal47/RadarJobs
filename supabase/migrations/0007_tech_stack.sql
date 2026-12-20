-- 0007_tech_stack.sql  (run after 0006)
-- Company tech stack: any number of items, no total length limit.
-- Drop any old CHECK constraint on tech_stack (length or item count).
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.companies'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%tech_stack%'
  loop execute format('alter table public.companies drop constraint %I', c.conname); end loop;
end $$;
alter table public.companies alter column tech_stack type text[] using coalesce(tech_stack, '{}');
create index if not exists companies_tech_stack_gin on public.companies using gin (tech_stack);
