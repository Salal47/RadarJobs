"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./admin";
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const ACTIONS = ["job_refresh", "experience", "suggestion", "comment", "report"];

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!user || p?.role !== "admin") redirect("/jobs");
  return supabase;
}

export async function setUserPlan(uid: string, fd: FormData) {
  const supabase = await requireAdmin();
  const d = s(fd, "expires");
  await supabase.rpc("admin_set_user_plan", { p_uid: uid, p_plan: s(fd, "plan"), p_expires: d ? `${d}T23:59:59+05:00` : null });
  revalidatePath("/admin/users");
}

export async function savePlan(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const key = s(fd, "key").trim().toLowerCase();
  if (!/^[a-z][a-z0-9_]{1,29}$/.test(key)) return { error: "Plan key: 2 to 30 letters, numbers or underscores, starting with a letter." };
  if (!s(fd, "label").trim()) return { error: "Enter a plan name." };
  const { error } = await supabase.rpc("admin_upsert_plan", {
    p_key: key, p_label: s(fd, "label"), p_description: s(fd, "description"), p_sort: Number(s(fd, "sort")) || 100, p_active: fd.get("active") === "on",
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/plans");
  return { ok: "Plan saved." };
}

// A blank box means unlimited.
export async function savePlanLimits(plan: string, fd: FormData) {
  const supabase = await requireAdmin();
  for (const a of ACTIONS) {
    const v = s(fd, `limit_${a}`).trim();
    if (v !== "" && !/^\d+$/.test(v)) continue;
    await supabase.rpc("admin_set_plan_limit", { p_plan: plan, p_action: a, p_limit: v === "" ? null : Number(v) });
  }
  revalidatePath("/admin/plans");
}

export async function deletePlan(key: string) {
  const supabase = await requireAdmin();
  await supabase.rpc("admin_delete_plan", { p_key: key });
  revalidatePath("/admin/plans");
}
