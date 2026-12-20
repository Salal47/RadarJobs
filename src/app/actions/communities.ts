"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./admin";
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function joinCommunity(id: string, _fd?: FormData) {
  const supabase = await createClient();
  await supabase.rpc("join_community", { p_community: id });
  revalidatePath("/communities"); revalidatePath("/jobs");
}
export async function leaveCommunity(id: string, _fd?: FormData) {
  const supabase = await createClient();
  await supabase.rpc("leave_community", { p_community: id });
  revalidatePath("/communities"); revalidatePath("/jobs");
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!user || p?.role !== "admin") redirect("/jobs");
  return supabase;
}
const slugify = (t: string) => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export async function saveCommunity(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const name = s(fd, "name").trim();
  if (name.length < 2) return { error: "Enter a community name (at least 2 characters)." };
  const slug = slugify(s(fd, "slug") || name);
  if (slug.length < 2) return { error: "Slug needs letters or numbers." };
  const { error } = await supabase.rpc("admin_upsert_community", {
    p_id: id, p_slug: slug, p_name: name, p_description: s(fd, "description"), p_ai_brief: s(fd, "aiBrief"), p_active: fd.get("active") === "on",
  });
  if (error) return { error: error.code === "23505" ? "A community with this slug already exists." : "Could not save the community." };
  revalidatePath("/admin/communities");
  return { ok: "Saved." };
}

export async function deleteCommunity(id: string) {
  const supabase = await requireAdmin();
  await supabase.rpc("admin_delete_community", { p_id: id });
  revalidatePath("/admin/communities");
}

// Rules textarea: one rule per line, "kind: value" or "kind: value x3" (weight). Kinds: role, level, work_mode, keyword, city.
export async function saveCommunityRules(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const kinds = new Set(["role", "level", "work_mode", "keyword", "city"]);
  const rules: { kind: string; value: string; weight: number }[] = [];
  for (const line of s(fd, "rules").split("\n")) {
    const m = line.trim().match(/^(\w+)\s*:\s*(.+?)(?:\s+x(\d{1,2}))?$/i);
    if (!m) continue;
    const kind = m[1].toLowerCase();
    if (!kinds.has(kind)) return { error: `Unknown rule type "${m[1]}". Use role, level, work_mode, keyword or city.` };
    rules.push({ kind, value: m[2].trim(), weight: Math.min(Math.max(Number(m[3] ?? 1), 1), 10) });
  }
  const { error } = await supabase.rpc("admin_set_community_rules", { p_id: id, p_rules: rules });
  if (error) return { error: "Could not save the rules." };
  revalidatePath("/admin/communities");
  return { ok: `${rules.length} rule${rules.length === 1 ? "" : "s"} saved.` };
}

export async function saveCommunityLimit(plan: string, fd: FormData) {
  const supabase = await requireAdmin();
  const v = s(fd, "max").trim();
  if (v !== "" && !/^\d+$/.test(v)) return;
  await supabase.rpc("admin_set_community_limit", { p_plan: plan, p_max: v === "" ? null : Number(v), p_browse: fd.get("browse") === "on" });
  revalidatePath("/admin/communities");
}
