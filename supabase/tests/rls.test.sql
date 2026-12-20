-- rls.test.sql: RLS, quota and moderation tests (pgTAP).
-- Run with the Supabase CLI:  supabase test db
-- Or paste into the SQL Editor. It ends with ROLLBACK, so it leaves no data behind.
-- In the editor only the last result shows: an empty result from finish() means every test passed.
create extension if not exists pgtap with schema extensions;
begin;
set local search_path = public, extensions;
select no_plan();

-- Runs one statement as a logged-in user. Returns the first value as text, or 'ERR: message' on error.
create function pg_temp.val_as(uid uuid, q text) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
  set local role authenticated;
  execute q into v;
  reset role;
  return v;
exception when others then
  reset role;
  return 'ERR: ' || sqlerrm;
end $$;

-- ---------- fixtures (as postgres) ----------
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
 ('a0000000-0000-0000-0000-00000000000a', 'a@test.dev', 'authenticated', 'authenticated', '{"display_name":"A"}'),
 ('b0000000-0000-0000-0000-00000000000b', 'b@test.dev', 'authenticated', 'authenticated', '{"display_name":"B"}'),
 ('c0000000-0000-0000-0000-00000000000c', 'admin@test.dev', 'authenticated', 'authenticated', '{"display_name":"Admin"}'),
 ('d0000000-0000-0000-0000-00000000000d', 'plus@test.dev', 'authenticated', 'authenticated', '{"display_name":"Plus"}'),
 ('e0000000-0000-0000-0000-00000000000e', 'e@test.dev', 'authenticated', 'authenticated', '{"display_name":"E"}');
update profiles set role = 'admin' where id = 'c0000000-0000-0000-0000-00000000000c';
update profiles set plan = 'plus'  where id = 'd0000000-0000-0000-0000-00000000000d';
insert into companies (id, slug, name, status) values ('10000000-0000-0000-0000-0000000000c1', 'rls-test-co', 'RLS Test Co', 'approved');
insert into interview_experiences (id, company_id, user_id, role_title, status) values
 ('20000000-0000-0000-0000-0000000000e1', '10000000-0000-0000-0000-0000000000c1', 'b0000000-0000-0000-0000-00000000000b', 'Dev', 'pending'),
 ('20000000-0000-0000-0000-0000000000e2', '10000000-0000-0000-0000-0000000000c1', 'b0000000-0000-0000-0000-00000000000b', 'QA',  'approved');
insert into company_submissions (id, submitted_by, payload) values
 ('30000000-0000-0000-0000-0000000000f1', 'b0000000-0000-0000-0000-00000000000b', '{"name":"Suggested Co","careers_url":"https://example.com/careers"}');

select is((select count(*) from profiles where id in ('a0000000-0000-0000-0000-00000000000a','b0000000-0000-0000-0000-00000000000b','c0000000-0000-0000-0000-00000000000c','d0000000-0000-0000-0000-00000000000d','e0000000-0000-0000-0000-00000000000e'))::text, '5', 'signup trigger created a profile for each test user');

-- ---------- reading other people's content ----------
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from interview_experiences where id = '20000000-0000-0000-0000-0000000000e1'$q$), '0', 'user cannot read another user''s pending experience');
select is(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$select count(*) from interview_experiences where id = '20000000-0000-0000-0000-0000000000e1'$q$), '1', 'author can read their own pending experience');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from interview_experiences where id = '20000000-0000-0000-0000-0000000000e2'$q$), '1', 'user can read an approved experience');
select is(pg_temp.val_as('c0000000-0000-0000-0000-00000000000c', $q$select count(*) from interview_experiences where company_id = '10000000-0000-0000-0000-0000000000c1'$q$), '2', 'admin can read pending and approved');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from company_submissions$q$), '0', 'user cannot read another user''s company suggestion');

-- ---------- writing ----------
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into interview_experiences (company_id, role_title, status) values ('10000000-0000-0000-0000-0000000000c1', 'Intern', 'approved') returning status$q$), 'pending', 'an experience inserted as approved is stored as pending');
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into interview_experiences (company_id, user_id, role_title) values ('10000000-0000-0000-0000-0000000000c1', 'b0000000-0000-0000-0000-00000000000b', 'Fake') returning id::text$q$), 'ERR:%', 'user cannot post as someone else');
select like(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$update interview_experiences set status = 'approved' where id = '20000000-0000-0000-0000-0000000000e1' returning status$q$), 'ERR:%', 'author cannot approve their own item');
select is(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$with u as (update interview_experiences set tips = 'x' where id = '20000000-0000-0000-0000-0000000000e2' returning 1) select count(*) from u$q$), '0', 'author cannot edit an item after it is approved');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$with u as (update interview_experiences set tips = 'x' where id = '20000000-0000-0000-0000-0000000000e1' returning 1) select count(*) from u$q$), '0', 'user cannot edit another user''s item');
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into company_people (company_id, name, linkedin_url) values ('10000000-0000-0000-0000-0000000000c1', 'Some HR', 'http://evil.example.com/in/x') returning id::text$q$), 'ERR:%', 'people links must be https LinkedIn URLs');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into company_people (company_id, name, linkedin_url) values ('10000000-0000-0000-0000-0000000000c1', 'Some HR', 'https://www.linkedin.com/in/some-hr') returning status$q$), 'pending', 'a valid people link is accepted as pending');

-- ---------- verified applicant ----------
insert into applications (user_id, company_id, status) values ('a0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-0000000000c1', 'applied');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into interview_experiences (company_id, role_title) values ('10000000-0000-0000-0000-0000000000c1', 'Applied Dev') returning verified_applicant::text$q$), 'true', 'verified_applicant is set from the user''s application');
select is(pg_temp.val_as('e0000000-0000-0000-0000-00000000000e', $q$insert into interview_experiences (company_id, role_title, verified_applicant) values ('10000000-0000-0000-0000-0000000000c1', 'Never applied', true) returning verified_applicant::text$q$), 'false', 'a user cannot fake verified_applicant');
select is(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$select count(*) from applications$q$), '0', 'applications are private to their owner');

-- ---------- reports, audit log, admin-only data ----------
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into reports (entity_type, entity_id, reason) values ('experience', '20000000-0000-0000-0000-0000000000e2', 'spam')$q$), null, 'user can file a report');
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into reports (reporter_id, entity_type, entity_id, reason) values ('b0000000-0000-0000-0000-00000000000b', 'experience', '20000000-0000-0000-0000-0000000000e1', 'spam')$q$), 'ERR:%', 'user cannot file a report as someone else');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from reports$q$), '0', 'user cannot read reports');
select is(pg_temp.val_as('c0000000-0000-0000-0000-00000000000c', $q$select count(*) from reports$q$), '1', 'admin can read reports');

-- ---------- moderation RPCs ----------
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select public.moderate_item('experience', '20000000-0000-0000-0000-0000000000e1', 'approved', null)::text$q$), 'ERR:%', 'a normal user cannot moderate');
select unlike(pg_temp.val_as('c0000000-0000-0000-0000-00000000000c', $q$select public.moderate_item('experience', '20000000-0000-0000-0000-0000000000e1', 'approved', 'ok')::text$q$), 'ERR:%', 'admin can approve an experience');
select is((select status::text from interview_experiences where id = '20000000-0000-0000-0000-0000000000e1'), 'approved', 'the experience is now approved');
select is((select reputation::text from profiles where id = 'b0000000-0000-0000-0000-00000000000b'), '10', 'author earned +10 reputation');
select is((select count(*) from notifications where user_id = 'b0000000-0000-0000-0000-00000000000b' and kind = 'moderation_result')::text, '1', 'author was notified');
select is((select count(*) from audit_log where action = 'moderate_item')::text, '1', 'the decision was written to the audit log');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from audit_log$q$), '0', 'user cannot read the audit log');

select unlike(pg_temp.val_as('c0000000-0000-0000-0000-00000000000c', $q$select public.approve_company_submission('30000000-0000-0000-0000-0000000000f1')::text$q$), 'ERR:%', 'admin can approve a company suggestion');
select is((select status::text from companies where slug = 'suggested-co'), 'approved', 'the suggested company now exists and is approved');

-- ---------- helpful votes ----------
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$insert into reactions (entity_type, entity_id) values ('experience', '20000000-0000-0000-0000-0000000000e2')$q$), null, 'user can mark an experience helpful');
select is((select helpful_count::text from interview_experiences where id = '20000000-0000-0000-0000-0000000000e2'), '1', 'helpful_count went up');

-- ---------- plans and quotas ----------
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$update profiles set plan = 'premium' where id = 'a0000000-0000-0000-0000-00000000000a'$q$), 'ERR:%', 'a user cannot give themselves a plan');
select is((select plan from profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 'free', 'the plan did not change');
select is((select role::text from profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 'user', 'a user cannot make themselves admin');
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select public.admin_set_user_plan('a0000000-0000-0000-0000-00000000000a', 'premium', null)::text$q$), 'ERR:%', 'only an admin can call admin_set_user_plan');
select unlike(pg_temp.val_as('c0000000-0000-0000-0000-00000000000c', $q$select public.admin_set_user_plan('e0000000-0000-0000-0000-00000000000e', 'plus', null)::text$q$), 'ERR:%', 'admin can change a user plan');
select is((select plan from profiles where id = 'e0000000-0000-0000-0000-00000000000e'), 'plus', 'the plan was saved');

select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select public.request_job_refresh()->>'ok'$q$), 'true', 'free user refresh 1 of 2 works');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select public.request_job_refresh()->>'ok'$q$), 'true', 'free user refresh 2 of 2 works');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select public.request_job_refresh()->>'ok'$q$), 'false', 'free user refresh 3 is blocked');
select is(pg_temp.val_as('d0000000-0000-0000-0000-00000000000d', $q$select public.request_job_refresh()->>'ok'$q$), 'true', 'plus user refresh 1 works');
select is(pg_temp.val_as('d0000000-0000-0000-0000-00000000000d', $q$select public.request_job_refresh()->>'ok'$q$), 'true', 'plus user refresh 2 works');
select is(pg_temp.val_as('d0000000-0000-0000-0000-00000000000d', $q$select public.request_job_refresh()->>'ok'$q$), 'true', 'plus user refresh 3 works (unlimited)');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from job_refresh_requests$q$), '2', 'a user sees only their own refresh requests');
select like(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select count(*) from rate_counters$q$), 'ERR:%', 'rate counters are not readable by users');
select is(pg_temp.val_as('a0000000-0000-0000-0000-00000000000a', $q$select (public.get_my_quota()->'limits'->0->>'used')$q$) is not null, true, 'get_my_quota works');

-- a user on the free plan may post 5 experiences a day, the 6th is blocked (A already posted 2 above)
select unlike(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$insert into interview_experiences (company_id, role_title) values ('10000000-0000-0000-0000-0000000000c1', 'Q') returning id::text$q$), 'ERR:%', 'experience ' || g || ' of 5 is accepted') from generate_series(1, 5) g;
select like(pg_temp.val_as('b0000000-0000-0000-0000-00000000000b', $q$insert into interview_experiences (company_id, role_title) values ('10000000-0000-0000-0000-0000000000c1', 'Q') returning id::text$q$), 'ERR: Daily limit%', 'experience 6 is blocked by the daily limit');

select * from finish();
rollback;
