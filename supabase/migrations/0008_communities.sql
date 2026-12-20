-- 0008_communities.sql  (run after 0005, 0006, 0007)
-- Communities: admin creates them, jobs are assigned to one or more (AI or rules),
-- users join up to a plan limit, and get rule-based suggestions from their details.
-- Needs: profiles(id, role, plan), jobs, user_preferences, plans(key), is_admin(), is_staff(), audit_log.

-- 1. Communities --------------------------------------------------------------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '',
  -- Plain-language brief the AI reads when deciding if a job belongs here.
  ai_brief text not null default '',
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Rule-based matching (used for user suggestions and as a fallback for jobs).
-- kind: role | level | work_mode | keyword | city
create table if not exists public.community_rules (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  kind text not null check (kind in ('role','level','work_mode','keyword','city')),
  value text not null check (char_length(value) between 1 and 80),
  weight int not null default 1 check (weight between 1 and 10),
  unique (community_id, kind, value)
);
create index if not exists community_rules_community on public.community_rules (community_id);

-- A job can sit in many communities. assigned_by: ai | rule | admin
create table if not exists public.job_communities (
  job_id uuid not null references public.jobs(id) on delete cascade,
  community_id uuid not null references public.communities(id) on delete cascade,
  assigned_by text not null default 'rule' check (assigned_by in ('ai','rule','admin')),
  score int check (score between 0 and 100),
  reason text,
  created_at timestamptz not null default now(),
  primary key (job_id, community_id)
);
create index if not exists job_communities_community on public.job_communities (community_id, created_at desc);

-- Membership. source: suggested (from rules) | browsed (premium picked it) | admin
create table if not exists public.user_communities (
  user_id uuid not null references public.profiles(id) on delete cascade,
  community_id uuid not null references public.communities(id) on delete cascade,
  source text not null default 'suggested' check (source in ('suggested','browsed','admin')),
  joined_at timestamptz not null default now(),
  primary key (user_id, community_id)
);
create index if not exists user_communities_community on public.user_communities (community_id);

-- 2. Plan limits for communities (admin edits these per plan) -------------------
create table if not exists public.plan_community_limits (
  plan text primary key references public.plans(key) on update cascade on delete cascade,
  max_joined int check (max_joined >= 0),         -- null = unlimited
  can_browse boolean not null default false       -- may see and join any community
);
insert into public.plan_community_limits (plan, max_joined, can_browse) values
  ('free', 2, false), ('plus', 5, true), ('premium', 10, true)
on conflict (plan) do nothing;
-- Plans added later start like free.
insert into public.plan_community_limits (plan, max_joined, can_browse)
select key, 2, false from public.plans on conflict (plan) do nothing;

-- 3. RLS ----------------------------------------------------------------------
alter table public.communities enable row level security;
alter table public.community_rules enable row level security;
alter table public.job_communities enable row level security;
alter table public.user_communities enable row level security;
alter table public.plan_community_limits enable row level security;

drop policy if exists communities_read on public.communities;
create policy communities_read on public.communities for select using (active or public.is_staff());
drop policy if exists community_rules_read on public.community_rules;
create policy community_rules_read on public.community_rules for select using (public.is_staff());
drop policy if exists job_communities_read on public.job_communities;
create policy job_communities_read on public.job_communities for select using (true);
drop policy if exists user_communities_own on public.user_communities;
create policy user_communities_own on public.user_communities for select using (user_id = auth.uid() or public.is_staff());
drop policy if exists pcl_read on public.plan_community_limits;
create policy pcl_read on public.plan_community_limits for select using (true);
-- No insert/update/delete policies: all writes go through the functions below.

-- 4. Helpers ------------------------------------------------------------------
create or replace function public._my_community_limit() returns table (max_joined int, can_browse boolean)
language sql stable security definer set search_path = public as $$
  select l.max_joined, l.can_browse
  from public.profiles p
  join public.plan_community_limits l on l.plan = case
       when p.plan_expires_at is not null and p.plan_expires_at < now() then 'free' else p.plan end
  where p.id = auth.uid()
  union all select 2, false where not exists (select 1 from public.profiles where id = auth.uid())
  limit 1
$$;

-- Rule-based suggestions from the user's saved details.
-- Score = sum of weights of rules that match their roles, levels, work modes.
create or replace function public.suggest_communities(p_limit int default 6)
returns table (community_id uuid, slug text, name text, description text, score int)
language sql stable security definer set search_path = public as $$
  with pref as (
    select coalesce(roles,'{}') roles, coalesce(levels,'{}') levels, coalesce(work_modes,'{}') modes
    from public.user_preferences where user_id = auth.uid()
  )
  select c.id, c.slug, c.name, c.description, sum(r.weight)::int as score
  from public.communities c
  join public.community_rules r on r.community_id = c.id
  cross join pref
  where c.active and (
       (r.kind = 'role'      and exists (select 1 from unnest(pref.roles)  x where lower(x) = lower(r.value)))
    or (r.kind = 'level'     and exists (select 1 from unnest(pref.levels) x where lower(x) = lower(r.value)))
    or (r.kind = 'work_mode' and exists (select 1 from unnest(pref.modes)  x where lower(x) = lower(r.value))))
  group by c.id
  order by score desc, c.name
  limit greatest(least(p_limit, 20), 1)
$$;

-- 5. User actions -------------------------------------------------------------
create or replace function public.join_community(p_community uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); lim record; n int; src text; suggested boolean;
begin
  if uid is null then return jsonb_build_object('ok', false, 'message', 'Log in first.'); end if;
  if not exists (select 1 from communities where id = p_community and active) then
    return jsonb_build_object('ok', false, 'message', 'Community not found.');
  end if;
  if exists (select 1 from user_communities where user_id = uid and community_id = p_community) then
    return jsonb_build_object('ok', true, 'message', 'Already joined.');
  end if;
  select * into lim from public._my_community_limit();
  suggested := exists (select 1 from public.suggest_communities(20) s where s.community_id = p_community);
  -- Free users may only join communities that were suggested to them.
  if not lim.can_browse and not suggested then
    return jsonb_build_object('ok', false, 'message', 'Your plan can only join suggested communities. Upgrade to browse all.');
  end if;
  select count(*) into n from user_communities where user_id = uid;
  if lim.max_joined is not null and n >= lim.max_joined then
    return jsonb_build_object('ok', false, 'message', format('Your plan allows %s communities. Leave one or upgrade.', lim.max_joined));
  end if;
  src := case when suggested then 'suggested' else 'browsed' end;
  insert into user_communities (user_id, community_id, source) values (uid, p_community, src);
  return jsonb_build_object('ok', true, 'message', 'Joined.');
end $$;

create or replace function public.leave_community(p_community uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.user_communities where user_id = auth.uid() and community_id = p_community
$$;

-- 6. Assigning jobs -----------------------------------------------------------
-- Rule-based assignment by job text. The AI worker calls assign_job_communities(...) instead.
create or replace function public.rule_assign_job(p_job uuid) returns int
language plpgsql security definer set search_path = public as $$
declare j record; n int := 0; c record; hit int;
begin
  select id, title, coalesce(description,'') d, level::text lvl, work_mode::text wm, coalesce(location,'') loc into j from jobs where id = p_job;
  if not found then return 0; end if;
  for c in select id from communities where active loop
    select coalesce(sum(r.weight),0) into hit from community_rules r
    where r.community_id = c.id and (
         (r.kind = 'keyword'   and (lower(j.title) like '%'||lower(r.value)||'%' or lower(j.d) like '%'||lower(r.value)||'%'))
      or (r.kind = 'role'      and lower(j.title) like '%'||lower(r.value)||'%')
      or (r.kind = 'level'     and lower(coalesce(j.lvl,'')) = lower(r.value))
      or (r.kind = 'work_mode' and lower(coalesce(j.wm,''))  = lower(r.value))
      or (r.kind = 'city'      and lower(j.loc) like '%'||lower(r.value)||'%'));
    if hit > 0 then
      insert into job_communities (job_id, community_id, assigned_by, score, reason)
      values (p_job, c.id, 'rule', least(hit * 20, 100), 'Matched community rules')
      on conflict (job_id, community_id) do nothing;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Called by the worker (service role) with the AI's decision. A job may get many communities.
create or replace function public.assign_job_communities(p_job uuid, p_items jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare it jsonb; n int := 0; cid uuid;
begin
  if auth.role() <> 'service_role' and not public.is_staff() then raise exception 'not allowed'; end if;
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    select id into cid from communities where slug = it->>'slug' and active;
    if cid is null then continue; end if;
    insert into job_communities (job_id, community_id, assigned_by, score, reason)
    values (p_job, cid, 'ai', nullif(it->>'score','')::int, left(it->>'reason', 300))
    on conflict (job_id, community_id) do update set assigned_by = 'ai', score = excluded.score, reason = excluded.reason;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.assign_job_communities(uuid, jsonb) from public, anon;
grant execute on function public.assign_job_communities(uuid, jsonb) to authenticated, service_role;

-- 7. Admin functions ------------------------------------------------------------
create or replace function public.admin_upsert_community(p_id uuid, p_slug text, p_name text, p_description text, p_ai_brief text, p_active boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_id is null then
    insert into communities (slug, name, description, ai_brief, active, created_by)
    values (lower(trim(p_slug)), trim(p_name), coalesce(p_description,''), coalesce(p_ai_brief,''), coalesce(p_active,true), auth.uid()) returning id into rid;
  else
    update communities set name = trim(p_name), description = coalesce(p_description,''), ai_brief = coalesce(p_ai_brief,''), active = coalesce(p_active,true)
    where id = p_id returning id into rid;
  end if;
  insert into audit_log (actor_id, action, entity_type, entity_id, diff) values (auth.uid(), 'community_saved', 'community', rid, jsonb_build_object('name', p_name));
  return rid;
end $$;

create or replace function public.admin_delete_community(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  delete from communities where id = p_id;
  insert into audit_log (actor_id, action, entity_type, entity_id, diff) values (auth.uid(), 'community_deleted', 'community', p_id, '{}'::jsonb);
end $$;

-- Replace all rules of a community in one go. p_rules: [{"kind":"role","value":"Data / ML","weight":3}, ...]
create or replace function public.admin_set_community_rules(p_id uuid, p_rules jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  delete from community_rules where community_id = p_id;
  for r in select * from jsonb_array_elements(coalesce(p_rules,'[]'::jsonb)) loop
    insert into community_rules (community_id, kind, value, weight)
    values (p_id, r->>'kind', left(trim(r->>'value'), 80), greatest(least(coalesce((r->>'weight')::int, 1), 10), 1))
    on conflict do nothing;
  end loop;
end $$;

create or replace function public.admin_set_community_limit(p_plan text, p_max int, p_browse boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  insert into plan_community_limits (plan, max_joined, can_browse) values (p_plan, p_max, p_browse)
  on conflict (plan) do update set max_joined = excluded.max_joined, can_browse = excluded.can_browse;
end $$;

-- When a user is downgraded, nothing is removed; they just cannot join more until under the limit.
-- When a plan is added, give it free-plan community limits automatically.
create or replace function public.plans_default_community_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into plan_community_limits (plan, max_joined, can_browse) values (new.key, 2, false) on conflict (plan) do nothing;
  return new;
end $$;
drop trigger if exists plans_default_community_limit on public.plans;
create trigger plans_default_community_limit after insert on public.plans for each row execute function public.plans_default_community_limit();

-- 8. Starter community -----------------------------------------------------------
insert into public.communities (slug, name, description, ai_brief)
values ('ai-fresher', 'AI Fresher', 'Entry-level AI, ML and data roles for fresh graduates.',
        'Entry-level or fresher roles in AI, machine learning, data science, computer vision or NLP. Exclude senior roles.')
on conflict (slug) do nothing;
insert into public.community_rules (community_id, kind, value, weight)
select c.id, v.kind, v.value, v.weight from public.communities c,
  (values ('role','Data / ML',3), ('level','fresher',2), ('level','intern',1), ('keyword','machine learning',2), ('keyword','ai engineer',2)) as v(kind, value, weight)
where c.slug = 'ai-fresher' on conflict do nothing;

-- Backfill: put the existing demo jobs into communities by rules.
select public.rule_assign_job(id) from public.jobs;
