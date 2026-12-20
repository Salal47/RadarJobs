-- 0006_community.sql  (run after 0005)
-- Community tables, RLS, triggers and moderation RPCs (spec sections 6 and 10).

create or replace function public.community_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create or replace function public.valid_ratings(r jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(r) = 'object' and not exists (
    select 1 from jsonb_each(r) e
    where e.key not in ('pay','culture','mentorship','work_life','reply_speed')
       or jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}')::numeric not between 1 and 5)
$$;

-- ---------- tables ----------
create table if not exists public.company_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  detected jsonb,
  company_id uuid references public.companies(id) on delete set null,
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.interview_experiences (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'interview' check (kind in ('interview','work_life')),
  role_title text not null check (char_length(role_title) between 2 and 120),
  outcome public.outcome,
  difficulty smallint check (difficulty between 1 and 3),
  rounds_count smallint check (rounds_count between 0 and 20),
  duration_days smallint check (duration_days between 0 and 365),
  questions text check (char_length(questions) <= 8000),
  tips text check (char_length(tips) <= 4000),
  is_anonymous boolean not null default true,
  verified_applicant boolean not null default false,
  helpful_count int not null default 0,
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.company_reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ratings jsonb not null default '{}'::jsonb check (public.valid_ratings(ratings)),
  pros text check (char_length(pros) <= 3000),
  cons text check (char_length(cons) <= 3000),
  is_anonymous boolean not null default true,
  helpful_count int not null default 0,
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (company_id, user_id)
);

create table if not exists public.guides (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (kind in ('interview','hiring')),
  current_version_id uuid,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (company_id, kind)
);
create table if not exists public.guide_versions (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references public.guides(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body_md text not null check (char_length(body_md) between 20 and 20000),
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.guides drop constraint if exists guides_current_version_fk;
alter table public.guides add constraint guides_current_version_fk foreign key (current_version_id) references public.guide_versions(id) on delete set null;

-- public LinkedIn link only: never email or phone columns
create table if not exists public.company_people (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  role_title text check (char_length(role_title) <= 120),
  linkedin_url text not null check (linkedin_url ~* '^https://([a-z0-9-]+\.)?linkedin\.com/(in|company)/[^\s]+$'),
  submitted_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('company','experience','review','guide','job')),
  entity_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.company_replies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  review_id uuid not null references public.company_reviews(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  status public.review_status not null default 'pending',
  ai_flags jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users(id), reviewer_note text, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.reactions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('experience','review','comment','guide_version','reply')),
  entity_id uuid not null,
  kind text not null default 'helpful' check (kind = 'helpful'),
  created_at timestamptz not null default now(),
  primary key (user_id, entity_type, entity_id, kind)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('job','experience','review','guide_version','person','comment','reply')),
  entity_id uuid not null,
  reason text not null check (char_length(reason) between 2 and 60),
  details text check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  handled_by uuid references auth.users(id), handled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, entity_type, entity_id)
);

-- ---------- indexes ----------
create index if not exists sub_status_idx   on public.company_submissions (status, created_at desc);
create index if not exists exp_status_idx   on public.interview_experiences (status, created_at desc);
create index if not exists exp_company_idx  on public.interview_experiences (company_id, status, created_at desc);
create index if not exists rev_status_idx   on public.company_reviews (status, created_at desc);
create index if not exists rev_company_idx  on public.company_reviews (company_id, status, created_at desc);
create index if not exists gv_status_idx    on public.guide_versions (status, created_at desc);
create index if not exists ppl_status_idx   on public.company_people (status, created_at desc);
create index if not exists ppl_company_idx  on public.company_people (company_id, status);
create index if not exists cmt_status_idx   on public.comments (status, created_at desc);
create index if not exists cmt_entity_idx   on public.comments (entity_type, entity_id, status, created_at desc);
create index if not exists rep_status_idx   on public.company_replies (status, created_at desc);
create index if not exists rep_review_idx   on public.company_replies (review_id, status);
create index if not exists reports_idx      on public.reports (status, created_at desc);
create index if not exists react_entity_idx on public.reactions (entity_type, entity_id);

-- ---------- moderation guard (authors cannot self-approve or touch reviewer fields) ----------
create or replace function public.guard_moderated() returns trigger language plpgsql as $$
begin
  if auth.uid() is null or coalesce(current_setting('app.system', true), '') = '1' or public.is_staff() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.ai_flags := '{}'::jsonb;
    new.reviewer_id := null; new.reviewer_note := null; new.reviewed_at := null;
    return new;
  end if;
  if old.status not in ('pending','needs_edit') then raise exception 'This item was already reviewed and cannot be edited.'; end if;
  if new.status is distinct from old.status and not (old.status = 'needs_edit' and new.status = 'pending') then
    raise exception 'You cannot change the review status.';
  end if;
  new.ai_flags := old.ai_flags; new.reviewer_id := old.reviewer_id; new.reviewer_note := old.reviewer_note; new.reviewed_at := old.reviewed_at;
  return new;
end $$;

-- ---------- RLS, policies and triggers for the moderated tables ----------
do $$
declare r record;
begin
  for r in select * from (values
    ('company_submissions','submitted_by',false,'suggestion'),
    ('interview_experiences','user_id',true,'experience'),
    ('company_reviews','user_id',true,null),
    ('guide_versions','author_id',true,null),
    ('company_people','submitted_by',true,null),
    ('comments','user_id',true,'comment'),
    ('company_replies','author_id',true,null)
  ) as t(tbl, col, is_public, quota) loop
    execute format('alter table public.%I enable row level security', r.tbl);
    execute format('drop policy if exists %I on public.%I', r.tbl || '_select', r.tbl);
    execute format('drop policy if exists %I on public.%I', r.tbl || '_insert', r.tbl);
    execute format('drop policy if exists %I on public.%I', r.tbl || '_update', r.tbl);
    execute format('drop policy if exists %I on public.%I', r.tbl || '_delete', r.tbl);
    execute format('create policy %I on public.%I for select to authenticated using (%I = auth.uid() or public.is_staff() %s)',
      r.tbl || '_select', r.tbl, r.col, case when r.is_public then 'or status = ''approved''' else '' end);
    execute format('create policy %I on public.%I for insert to authenticated with check (%I = auth.uid() and public.not_banned() and (status = ''pending'' or public.is_staff()))',
      r.tbl || '_insert', r.tbl, r.col);
    execute format('create policy %I on public.%I for update to authenticated using ((%I = auth.uid() and status in (''pending'',''needs_edit'')) or public.is_staff()) with check (%I = auth.uid() or public.is_staff())',
      r.tbl || '_update', r.tbl, r.col, r.col);
    execute format('create policy %I on public.%I for delete to authenticated using ((%I = auth.uid() and status in (''pending'',''needs_edit'')) or public.is_admin())',
      r.tbl || '_delete', r.tbl, r.col);
    execute format('drop trigger if exists %I on public.%I', r.tbl || '_guard', r.tbl);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.guard_moderated()', r.tbl || '_guard', r.tbl);
    execute format('drop trigger if exists %I on public.%I', r.tbl || '_touch', r.tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.community_touch()', r.tbl || '_touch', r.tbl);
    if r.quota is not null then
      execute format('drop trigger if exists %I on public.%I', r.tbl || '_quota', r.tbl);
      execute format('create trigger %I before insert on public.%I for each row execute function public.enforce_quota(%L)', r.tbl || '_quota', r.tbl, r.quota);
    end if;
  end loop;
end $$;

-- only approved members of the company may reply to reviews
drop policy if exists company_replies_member on public.company_replies;
create policy company_replies_member on public.company_replies as restrictive for insert to authenticated
  with check (public.is_staff() or exists (select 1 from public.company_members m
    where m.company_id = company_replies.company_id and m.user_id = auth.uid() and m.status = 'approved'));

-- guides: a container row anyone can create; text lives in guide_versions
alter table public.guides enable row level security;
drop policy if exists guides_select on public.guides; drop policy if exists guides_insert on public.guides; drop policy if exists guides_update on public.guides;
create policy guides_select on public.guides for select to authenticated using (true);
create policy guides_insert on public.guides for insert to authenticated with check (public.not_banned() and current_version_id is null);
create policy guides_update on public.guides for update to authenticated using (public.is_staff()) with check (public.is_staff());
drop trigger if exists guides_touch on public.guides;
create trigger guides_touch before update on public.guides for each row execute function public.community_touch();

-- reactions: own rows only
alter table public.reactions enable row level security;
drop policy if exists reactions_select on public.reactions; drop policy if exists reactions_insert on public.reactions; drop policy if exists reactions_delete on public.reactions;
create policy reactions_select on public.reactions for select to authenticated using (user_id = auth.uid());
create policy reactions_insert on public.reactions for insert to authenticated with check (user_id = auth.uid() and public.not_banned());
create policy reactions_delete on public.reactions for delete to authenticated using (user_id = auth.uid());

-- reports: anyone can file one, staff only can read or handle them
alter table public.reports enable row level security;
drop policy if exists reports_select on public.reports; drop policy if exists reports_insert on public.reports; drop policy if exists reports_update on public.reports;
create policy reports_select on public.reports for select to authenticated using (public.is_staff());
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid() and public.not_banned() and status = 'open');
create policy reports_update on public.reports for update to authenticated using (public.is_staff()) with check (public.is_staff());
drop trigger if exists reports_quota on public.reports;
create trigger reports_quota before insert on public.reports for each row execute function public.enforce_quota('report');

-- ---------- triggers ----------
-- Verified applicant: the user has an applications row for this company at applied or later.
create or replace function public.set_verified_applicant() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.verified_applicant := exists (select 1 from applications a where a.user_id = new.user_id and a.company_id = new.company_id
                                    and a.status in ('applied','interview','offer','rejected'));
  return new;
end $$;
drop trigger if exists exp_verified on public.interview_experiences;
create trigger exp_verified before insert on public.interview_experiences for each row execute function public.set_verified_applicant();

-- helpful_count from reactions (+1 reputation for the author, not for self votes)
create or replace function public.reactions_count() returns trigger language plpgsql security definer set search_path = public as $$
declare d int; r reactions; t text; a text; v_author uuid;
begin
  r := case when tg_op = 'INSERT' then new else old end;
  d := case when tg_op = 'INSERT' then 1 else -1 end;
  t := case r.entity_type when 'experience' then 'interview_experiences' when 'review' then 'company_reviews' end;
  if t is null then return null; end if;
  perform set_config('app.system', '1', true);
  execute format('update public.%I set helpful_count = greatest(helpful_count + $1, 0) where id = $2 returning user_id', t) into v_author using d, r.entity_id;
  if v_author is not null and v_author <> r.user_id then update profiles set reputation = reputation + d where id = v_author; end if;
  perform set_config('app.system', '', true);
  return null;
end $$;
drop trigger if exists reactions_count_trg on public.reactions;
create trigger reactions_count_trg after insert or delete on public.reactions for each row execute function public.reactions_count();

-- approving a guide version makes it the current one
create or replace function public.guide_version_approved() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    perform set_config('app.system', '1', true);
    update guides set current_version_id = new.id where id = new.guide_id;
    perform set_config('app.system', '', true);
  end if;
  return null;
end $$;
drop trigger if exists gv_approved on public.guide_versions;
create trigger gv_approved after update on public.guide_versions for each row execute function public.guide_version_approved();

-- ---------- views that hide the author of anonymous posts ----------
create or replace view public.interview_experiences_public with (security_invoker = true) as
select e.id, e.company_id, e.status, e.created_at, e.kind, e.role_title, e.outcome, e.difficulty, e.rounds_count, e.duration_days,
       e.questions, e.tips, e.is_anonymous, e.verified_applicant, e.helpful_count,
       case when e.is_anonymous and e.user_id <> auth.uid() and not public.is_staff() then null else e.user_id end as user_id
from public.interview_experiences e;
create or replace view public.company_reviews_public with (security_invoker = true) as
select r.id, r.company_id, r.status, r.created_at, r.ratings, r.pros, r.cons, r.is_anonymous, r.helpful_count,
       case when r.is_anonymous and r.user_id <> auth.uid() and not public.is_staff() then null else r.user_id end as user_id
from public.company_reviews r;
grant select on public.interview_experiences_public, public.company_reviews_public to authenticated;

-- ---------- moderation RPCs ----------
create or replace function public._entity_map(p_type text) returns text[] language sql immutable as $$
  select case p_type
    when 'experience'    then array['interview_experiences','user_id']
    when 'review'        then array['company_reviews','user_id']
    when 'guide_version' then array['guide_versions','author_id']
    when 'person'        then array['company_people','submitted_by']
    when 'comment'       then array['comments','user_id']
    when 'reply'         then array['company_replies','author_id'] end
$$;

create or replace function public.moderate_item(p_type text, p_id uuid, p_decision public.review_status, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare m text[] := public._entity_map(p_type); v_author uuid; v_old public.review_status; v_pts int := 0;
begin
  if not public.is_staff() then raise exception 'Only staff can moderate.'; end if;
  if m is null then raise exception 'Unknown item type.'; end if;
  if p_decision = 'pending' then raise exception 'Choose approved, rejected or needs_edit.'; end if;
  execute format('select %I, status from public.%I where id = $1', m[2], m[1]) into v_author, v_old using p_id;
  if v_old is null then raise exception 'Item not found.'; end if;
  execute format('update public.%I set status = $2, reviewer_id = auth.uid(), reviewer_note = $3, reviewed_at = now() where id = $1', m[1]) using p_id, p_decision, p_note;
  if p_decision = 'approved' and v_old <> 'approved' then
    v_pts := case p_type when 'experience' then 10 when 'guide_version' then 15 else 0 end;
    if v_pts > 0 then
      perform set_config('app.system', '1', true);
      update profiles set reputation = reputation + v_pts where id = v_author;
      perform set_config('app.system', '', true);
    end if;
  end if;
  perform public._audit('moderate_item', p_type, p_id, jsonb_build_object('from', v_old, 'to', p_decision, 'note', p_note));
  perform public._notify(v_author, 'moderation_result', jsonb_build_object('entity_type', p_type, 'entity_id', p_id, 'decision', p_decision, 'note', p_note));
end $$;

create or replace function public.approve_company_submission(p_id uuid, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare s company_submissions; v_slug text; v_base text; v_n int := 1; v_cid uuid; v_careers text;
begin
  if not public.is_admin() then raise exception 'Only an admin can approve companies.'; end if;
  select * into s from company_submissions where id = p_id and status in ('pending','needs_edit');
  if not found then raise exception 'Submission not found or already decided.'; end if;
  if coalesce(trim(s.payload->>'name'), '') = '' then raise exception 'The submission has no company name.'; end if;
  v_base := trim(both '-' from regexp_replace(lower(s.payload->>'name'), '[^a-z0-9]+', '-', 'g'));
  v_base := coalesce(nullif(v_base, ''), 'company'); v_slug := v_base;
  while exists (select 1 from companies where slug = v_slug) loop v_n := v_n + 1; v_slug := v_base || '-' || v_n; exit when v_n > 50; end loop;
  v_careers := nullif(s.payload->>'careers_url', '');
  insert into companies (slug, name, website, linkedin_url, careers_url, size_range, city, status, scrape_enabled, created_by, approved_by, approved_at)
  values (v_slug, trim(s.payload->>'name'), nullif(s.payload->>'website', ''), nullif(s.payload->>'linkedin_url', ''), v_careers,
          nullif(s.payload->>'size', ''), coalesce(nullif(s.payload->>'city', ''), 'Lahore'), 'approved', v_careers is not null, s.submitted_by, auth.uid(), now())
  returning id into v_cid;
  if s.detected ? 'kind' and coalesce(s.detected->>'url', v_careers) is not null then
    insert into sources (company_id, kind, url, enabled) values (v_cid, (s.detected->>'kind')::source_kind, coalesce(s.detected->>'url', v_careers), true);
  end if;
  if exists (select 1 from profiles where id = s.submitted_by and role = 'recruiter') then
    insert into company_members (company_id, user_id, member_role, status, decided_by, decided_at)
    values (v_cid, s.submitted_by, 'owner', 'approved', auth.uid(), now());
  end if;
  update company_submissions set status = 'approved', company_id = v_cid, reviewer_id = auth.uid(), reviewer_note = p_note, reviewed_at = now() where id = p_id;
  perform public._audit('approve_company_submission', 'company_submission', p_id, jsonb_build_object('company_id', v_cid));
  perform public._notify(s.submitted_by, 'company_approved', jsonb_build_object('company_id', v_cid, 'name', s.payload->>'name'));
  return v_cid;
end $$;

create or replace function public.reject_submission(p_id uuid, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_by uuid;
begin
  if not public.is_admin() then raise exception 'Only an admin can reject submissions.'; end if;
  update company_submissions set status = 'rejected', reviewer_id = auth.uid(), reviewer_note = p_note, reviewed_at = now()
   where id = p_id and status in ('pending','needs_edit') returning submitted_by into v_by;
  if v_by is null then raise exception 'Submission not found or already decided.'; end if;
  perform public._audit('reject_submission', 'company_submission', p_id, jsonb_build_object('note', p_note));
  perform public._notify(v_by, 'moderation_result', jsonb_build_object('entity_type', 'company_submission', 'entity_id', p_id, 'decision', 'rejected', 'note', p_note));
end $$;

create or replace function public.decide_company_member(p_company uuid, p_user uuid, p_decision public.review_status, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Only staff can decide memberships.'; end if;
  update company_members set status = p_decision, decided_by = auth.uid(), decided_at = now() where company_id = p_company and user_id = p_user;
  if not found then raise exception 'Membership request not found.'; end if;
  perform public._audit('decide_company_member', 'company_member', p_company, jsonb_build_object('user_id', p_user, 'decision', p_decision, 'note', p_note));
  perform public._notify(p_user, 'moderation_result', jsonb_build_object('entity_type', 'company_member', 'entity_id', p_company, 'decision', p_decision, 'note', p_note));
end $$;

-- Actioning a report hides the item (jobs: hidden; others: rejected) and costs the author 20 reputation.
create or replace function public.handle_report(p_report uuid, p_action text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r reports; m text[]; v_author uuid;
begin
  if not public.is_staff() then raise exception 'Only staff can handle reports.'; end if;
  if p_action not in ('actioned','dismissed') then raise exception 'Choose actioned or dismissed.'; end if;
  select * into r from reports where id = p_report and status = 'open';
  if not found then raise exception 'Report not found or already handled.'; end if;
  if p_action = 'actioned' then
    if r.entity_type = 'job' then
      update jobs set status = 'hidden' where id = r.entity_id returning posted_by into v_author;
    else
      m := public._entity_map(r.entity_type);
      execute format('update public.%I set status = ''rejected'', reviewer_id = auth.uid(), reviewer_note = $2, reviewed_at = now() where id = $1 returning %I', m[1], m[2])
        into v_author using r.entity_id, p_note;
    end if;
    if v_author is not null then
      perform set_config('app.system', '1', true);
      update profiles set reputation = reputation - 20 where id = v_author;
      perform set_config('app.system', '', true);
      perform public._notify(v_author, 'moderation_result', jsonb_build_object('entity_type', r.entity_type, 'entity_id', r.entity_id, 'decision', 'removed', 'note', p_note));
    end if;
  end if;
  update reports set status = p_action, handled_by = auth.uid(), handled_at = now() where id = p_report;
  perform public._audit('handle_report', r.entity_type, r.entity_id, jsonb_build_object('report_id', p_report, 'action', p_action, 'note', p_note));
end $$;

grant execute on function public.moderate_item(text, uuid, public.review_status, text), public.approve_company_submission(uuid, text),
  public.reject_submission(uuid, text), public.decide_company_member(uuid, uuid, public.review_status, text),
  public.handle_report(uuid, text, text) to authenticated;
