"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { companySchema, sourceSchema, slugify } from "@/lib/validators/admin";
export type FormState = { error?: string; ok?: string } | undefined;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!user || p?.role !== "admin") redirect("/jobs");
  return { supabase, user };
}
const parseCompany = (fd: FormData) => companySchema.safeParse({
  name: s(fd, "name"), website: s(fd, "website"), careersUrl: s(fd, "careersUrl"), linkedinUrl: s(fd, "linkedinUrl"),
  industry: s(fd, "industry"), sizeRange: s(fd, "sizeRange"), priority: s(fd, "priority") || "P3", techStack: s(fd, "techStack"),
  scrapeEnabled: fd.get("scrapeEnabled") === "on", adminNotes: s(fd, "adminNotes"),
});

export async function createCompany(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireAdmin();
  const p = parseCompany(fd);
  if (!p.success) return { error: p.error.issues[0]?.message };
  const d = p.data;
  const { data, error } = await supabase.from("companies").insert({
    slug: slugify(d.name), name: d.name, website: d.website, careers_url: d.careersUrl, linkedin_url: d.linkedinUrl,
    industry: d.industry || null, size_range: d.sizeRange || null, priority: d.priority, tech_stack: d.techStack,
    status: "approved", scrape_enabled: !!d.careersUrl, created_by: user.id, approved_by: user.id, approved_at: new Date().toISOString(),
  }).select("id").single();
  if (error) return { error: error.code === "23505" ? "A company with this name already exists." : "Could not save the company. Try again." };
  redirect(`/admin/companies/${data.id}`);
}

export async function updateCompany(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const p = parseCompany(fd);
  if (!p.success) return { error: p.error.issues[0]?.message };
  const d = p.data;
  const { error } = await supabase.from("companies").update({
    name: d.name, website: d.website, careers_url: d.careersUrl, linkedin_url: d.linkedinUrl, industry: d.industry || null,
    size_range: d.sizeRange || null, priority: d.priority, tech_stack: d.techStack, scrape_enabled: d.scrapeEnabled, admin_notes: d.adminNotes || null,
  }).eq("id", id);
  if (error) return { error: "Could not save changes. Try again." };
  revalidatePath("/admin/companies");
  return { ok: "Saved." };
}

export async function upsertSource(companyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const p = sourceSchema.safeParse({ kind: s(fd, "kind"), url: s(fd, "url") });
  if (!p.success) return { error: p.error.issues[0]?.message };
  const { data: ex } = await supabase.from("sources").select("id").eq("company_id", companyId).limit(1).maybeSingle();
  const row = { kind: p.data.kind, url: p.data.url, enabled: true, consecutive_failures: 0, incident_opened_at: null };
  const { error } = ex ? await supabase.from("sources").update(row).eq("id", ex.id) : await supabase.from("sources").insert({ ...row, company_id: companyId });
  if (error) return { error: "Could not save the source. Try again." };
  revalidatePath(`/admin/companies/${companyId}`);
  return { ok: "Source saved. The next scrape run will use it." };
}

// Review queue actions: each calls an RPC that checks the role, writes audit_log and notifies the author.
export async function decideCompany(id: string, fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc("admin_set_company_status", { cid: id, new_status: s(fd, "decision"), note: s(fd, "reason") || null });
  revalidatePath("/admin/queue");
}
export async function decideJob(id: string, fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc("moderate_job", { jid: id, decision: s(fd, "decision"), note: s(fd, "reason") || null });
  revalidatePath("/admin/queue");
}
export async function decideRecruiter(uid: string, fd: FormData) {
  const supabase = await createClient();
  const d = s(fd, "decision");
  if (d === "revoke") await supabase.rpc("revoke_recruiter", { uid });
  else if (d === "verified" || d === "trusted") await supabase.rpc("set_recruiter_trust", { uid, new_trust: d });
  revalidatePath("/admin/queue");
}
