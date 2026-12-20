"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { preferencesSchema } from "@/lib/validators/preferences";
export type PrefState = { error?: string; ok?: string } | undefined;

export async function savePreferences(_: PrefState, fd: FormData): Promise<PrefState> {
  const p = preferencesSchema.safeParse({
    roles: fd.getAll("roles"), levels: fd.getAll("levels"), workModes: fd.getAll("workModes"),
    minMatch: fd.get("minMatch"), telegramEnabled: fd.get("telegramEnabled") === "on", emailEnabled: fd.get("emailEnabled") === "on",
  });
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check your preferences and try again." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Log in again to save." };
  const { error } = await supabase.from("user_preferences").upsert({
    user_id: user.id, roles: p.data.roles, levels: p.data.levels, work_modes: p.data.workModes,
    min_match: p.data.minMatch, telegram_enabled: p.data.telegramEnabled, email_enabled: p.data.emailEnabled,
  });
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/me");
  return { ok: "Preferences saved." };
}

export async function toggleFollow(companyId: string, slug: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { data } = await supabase.from("user_company_watch").select("company_id").eq("company_id", companyId).maybeSingle();
  if (data) await supabase.from("user_company_watch").delete().eq("company_id", companyId).eq("user_id", user.id);
  else await supabase.from("user_company_watch").insert({ user_id: user.id, company_id: companyId });
  revalidatePath(`/companies/${slug}`);
}
