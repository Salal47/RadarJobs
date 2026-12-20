"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jobSchema, recruiterCreateSchema, recruiterEditSchema } from "@/lib/validators/admin";
import type { FormState } from "./admin";
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!user || p?.role !== "admin") redirect("/jobs");
  return { supabase, user };
}
const path = (u: string | null) => { try { return u ? new URL(u).pathname : ""; } catch { return ""; } };
const hash = (cid: string, title: string, loc: string, url: string | null) =>
  createHash("sha1").update([cid, title.toLowerCase().trim(), loc.toLowerCase().trim(), path(url)].join("|")).digest("hex");
const parseJob = (fd: FormData) => jobSchema.safeParse({
  companyId: s(fd, "companyId"), title: s(fd, "title"), description: s(fd, "description"), location: s(fd, "location") || "Lahore",
  workMode: s(fd, "workMode"), level: s(fd, "level"), jobType: s(fd, "jobType") || "full_time", salaryText: s(fd, "salaryText"),
  applyUrl: s(fd, "applyUrl"), status: s(fd, "status") || "open", reviewStatus: s(fd, "reviewStatus") || "approved",
});
const jobRow = (d: NonNullable<ReturnType<typeof parseJob>["data"]>) => ({
  company_id: d.companyId, title: d.title, description: d.description || null, location: d.location, work_mode: d.workMode, level: d.level,
  job_type: d.jobType, salary_text: d.salaryText || null, apply_url: d.applyUrl, dedupe_hash: hash(d.companyId, d.title, d.location, d.applyUrl),
});
const DUP = "A job with this title, location and link already exists for this company.";

// Companies
export async function deleteCompany(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("companies").delete().eq("id", id);
  redirect("/admin/companies");
}

// Jobs
export async function createJob(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireAdmin();
  const p = parseJob(fd);
  if (!p.success) return { error: p.error.issues[0]?.message };
  const { error } = await supabase.from("jobs").insert({ ...jobRow(p.data), source: "admin", posted_by: user.id, status: "open", review_status: "approved", posted_at: new Date().toISOString() });
  if (error) return { error: error.code === "23505" ? DUP : "Could not save the job. Try again." };
  redirect("/admin/jobs");
}
export async function updateJob(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const p = parseJob(fd);
  if (!p.success) return { error: p.error.issues[0]?.message };
  const { error } = await supabase.from("jobs").update({
    ...jobRow(p.data), status: p.data.status, review_status: p.data.reviewStatus,
    closed_at: p.data.status === "closed" ? new Date().toISOString() : null,
  }).eq("id", id);
  if (error) return { error: error.code === "23505" ? DUP : "Could not save changes. Try again." };
  revalidatePath("/admin/jobs");
  return { ok: "Saved." };
}
export async function deleteJob(id: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("jobs").delete().eq("id", id);
  redirect("/admin/jobs");
}

// Recruiters
export async function createRecruiter(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireAdmin();
  const p = recruiterCreateSchema.safeParse({
    displayName: s(fd, "displayName"), email: s(fd, "email"), password: s(fd, "password"),
    linkedinUrl: s(fd, "linkedinUrl"), companyId: s(fd, "companyId"), trust: s(fd, "trust") || "none",
  });
  if (!p.success) return { error: p.error.issues[0]?.message };
  const d = p.data;
  let admin;
  try { admin = createAdminClient(); } catch { return { error: "Add SUPABASE_SERVICE_ROLE_KEY to the server environment first." }; }
  const { data, error } = await admin.auth.admin.createUser({
    email: d.email, password: d.password, email_confirm: true,
    user_metadata: { display_name: d.displayName, role: "recruiter", linkedin_url: d.linkedinUrl },
  });
  if (error || !data.user) return { error: /registered|exists/i.test(error?.message ?? "") ? "An account with this email already exists." : "Could not create the account. Try again." };
  const uid = data.user.id;
  if (d.trust !== "none") await supabase.rpc("set_recruiter_trust", { uid, new_trust: d.trust });
  if (d.companyId) await supabase.from("company_members").insert({ company_id: d.companyId, user_id: uid, member_role: "recruiter", status: "approved", decided_by: user.id, decided_at: new Date().toISOString() });
  redirect(`/admin/recruiters/${uid}`);
}
export async function updateRecruiter(uid: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const p = recruiterEditSchema.safeParse({ displayName: s(fd, "displayName"), linkedinUrl: s(fd, "linkedinUrl"), workEmail: s(fd, "workEmail") });
  if (!p.success) return { error: p.error.issues[0]?.message };
  const a = await supabase.from("profiles").update({ display_name: p.data.displayName }).eq("id", uid);
  const b = await supabase.from("recruiter_profiles").update({ linkedin_url: p.data.linkedinUrl, work_email: p.data.workEmail }).eq("user_id", uid);
  if (a.error || b.error) return { error: "Could not save changes. Try again." };
  revalidatePath(`/admin/recruiters/${uid}`);
  return { ok: "Saved." };
}
export async function setTrust(uid: string, fd: FormData) {
  const { supabase } = await requireAdmin();
  const t = s(fd, "trust");
  if (["none", "verified", "trusted"].includes(t)) await supabase.rpc("set_recruiter_trust", { uid, new_trust: t });
  revalidatePath(`/admin/recruiters/${uid}`);
}
export async function revokeRecruiterAccess(uid: string) {
  const { supabase } = await requireAdmin();
  await supabase.rpc("revoke_recruiter", { uid });
  revalidatePath(`/admin/recruiters/${uid}`);
}
export async function addMembership(uid: string, fd: FormData) {
  const { supabase, user } = await requireAdmin();
  const companyId = s(fd, "companyId");
  if (!companyId) return;
  await supabase.from("company_members").upsert({ company_id: companyId, user_id: uid, member_role: "recruiter", status: "approved", decided_by: user.id, decided_at: new Date().toISOString() }, { onConflict: "company_id,user_id" });
  revalidatePath(`/admin/recruiters/${uid}`);
}
export async function removeMembership(memberId: string, uid: string) {
  const { supabase } = await requireAdmin();
  await supabase.from("company_members").delete().eq("id", memberId);
  revalidatePath(`/admin/recruiters/${uid}`);
}
export async function deleteRecruiter(uid: string) {
  const { supabase, user } = await requireAdmin();
  if (uid === user.id) redirect("/admin/recruiters");
  await supabase.from("jobs").update({ status: "hidden" }).eq("posted_by", uid);
  await createAdminClient().auth.admin.deleteUser(uid);
  redirect("/admin/recruiters");
}

// Users
export async function setUserRole(uid: string, fd: FormData) {
  const { supabase, user } = await requireAdmin();
  const r = s(fd, "role");
  if (uid === user.id || !["user", "recruiter", "moderator", "admin"].includes(r)) return;
  await supabase.from("profiles").update({ role: r }).eq("id", uid);
  revalidatePath("/admin/users");
}
export async function setBanned(uid: string, ban: boolean) {
  const { supabase, user } = await requireAdmin();
  if (uid === user.id) return;
  await createAdminClient().auth.admin.updateUserById(uid, { ban_duration: ban ? "876000h" : "none" });
  await supabase.from("profiles").update({ banned_at: ban ? new Date().toISOString() : null }).eq("id", uid);
  revalidatePath("/admin/users");
}
