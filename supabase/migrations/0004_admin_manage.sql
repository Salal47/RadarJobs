-- Lets admin add jobs by hand and delete users/companies cleanly. Run after 0003.
alter type job_source add value if not exists 'admin';

alter table jobs drop constraint if exists jobs_posted_by_fkey,
  add constraint jobs_posted_by_fkey foreign key (posted_by) references profiles(id) on delete set null;
alter table companies drop constraint if exists companies_created_by_fkey,
  add constraint companies_created_by_fkey foreign key (created_by) references profiles(id) on delete set null;
alter table companies drop constraint if exists companies_approved_by_fkey,
  add constraint companies_approved_by_fkey foreign key (approved_by) references profiles(id) on delete set null;
alter table recruiter_profiles drop constraint if exists recruiter_profiles_verified_by_fkey,
  add constraint recruiter_profiles_verified_by_fkey foreign key (verified_by) references profiles(id) on delete set null;
alter table company_members drop constraint if exists company_members_decided_by_fkey,
  add constraint company_members_decided_by_fkey foreign key (decided_by) references profiles(id) on delete set null;
alter table audit_log drop constraint if exists audit_log_actor_id_fkey,
  add constraint audit_log_actor_id_fkey foreign key (actor_id) references profiles(id) on delete set null;
