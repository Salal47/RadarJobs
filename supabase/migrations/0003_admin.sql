-- Audit log, notifications and admin RPCs (spec section 6). Run after 0001 and 0002.
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id), action text not null, entity_type text not null,
  entity_id uuid, diff jsonb, created_at timestamptz not null default now()
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null, payload jsonb not null default '{}', read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on audit_log (created_at desc, id desc);
create index on notifications (user_id, created_at desc, id desc);
alter table audit_log enable row level security;
alter table notifications enable row level security;
create policy audit_staff_read on audit_log for select using (is_staff());
create policy notif_own_read on notifications for select using (user_id = auth.uid());
create policy notif_own_update on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function log_and_notify(act text, etype text, eid uuid, d jsonb, target uuid, nkind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor_id, action, entity_type, entity_id, diff) values (auth.uid(), act, etype, eid, d);
  if target is not null then insert into notifications (user_id, kind, payload) values (target, nkind, d || jsonb_build_object('entity_id', eid)); end if;
end $$;

create or replace function admin_set_company_status(cid uuid, new_status review_status, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare creator uuid;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  update companies set status = new_status,
    approved_by = case when new_status = 'approved' then auth.uid() else approved_by end,
    approved_at = case when new_status = 'approved' then now() else approved_at end,
    scrape_enabled = case when new_status = 'approved' then careers_url is not null else false end
  where id = cid returning created_by into creator;
  if new_status = 'rejected' then update jobs set status = 'hidden' where company_id = cid and source = 'recruiter'; end if;
  perform log_and_notify('company_' || new_status, 'company', cid, jsonb_build_object('note', note), creator, 'company_decision');
end $$;

create or replace function moderate_job(jid uuid, decision review_status, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare poster uuid;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  update jobs set review_status = decision, reviewer_id = auth.uid(), reviewer_note = note, reviewed_at = now()
  where id = jid returning posted_by into poster;
  perform log_and_notify('job_' || decision, 'job', jid, jsonb_build_object('note', note), poster, 'moderation_result');
end $$;

create or replace function set_recruiter_trust(uid uuid, new_trust trust)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update recruiter_profiles set trust = new_trust,
    verified_at = case when new_trust = 'none' then null else now() end,
    verified_by = case when new_trust = 'none' then null else auth.uid() end
  where user_id = uid;
  perform log_and_notify('recruiter_trust_' || new_trust, 'recruiter', uid, jsonb_build_object('trust', new_trust), uid, 'recruiter_verified');
end $$;

create or replace function revoke_recruiter(uid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update recruiter_profiles set trust = 'none', verified_at = null, verified_by = null where user_id = uid;
  update jobs set status = 'hidden' where posted_by = uid;
  update company_members set status = 'rejected', decided_by = auth.uid(), decided_at = now() where user_id = uid;
  perform log_and_notify('recruiter_revoked', 'recruiter', uid, '{}'::jsonb, uid, 'recruiter_revoked');
end $$;
