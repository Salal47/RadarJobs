import { createClient } from "@/lib/supabase/server";
import { PreferencesForm } from "@/components/PreferencesForm";
import { LogoutButton } from "@/components/LogoutButton";
import { PlanCard } from "@/components/PlanCard";
import { getMyQuota } from "@/lib/plans";
export default async function Me() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [quota, { data: prof }, { data: pr }] = await Promise.all([
    getMyQuota(),
    supabase.from("profiles").select("display_name,role").eq("id", user?.id ?? "").maybeSingle(),
    supabase.from("user_preferences").select("roles,levels,work_modes,min_match,telegram_enabled,email_enabled").eq("user_id", user?.id ?? "").maybeSingle(),
  ]);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold">{prof?.display_name ?? "My profile"}</h1>
      <p className="text-sm text-muted capitalize">{prof?.role ?? "user"} account, {user?.email}</p>
      {quota && <PlanCard q={quota} />}
      <PreferencesForm d={{ roles: pr?.roles ?? [], levels: pr?.levels ?? [], workModes: pr?.work_modes ?? [], minMatch: pr?.min_match ?? 70, telegram: pr?.telegram_enabled ?? true, email: pr?.email_enabled ?? true }} />
      <button disabled className="mt-3 h-12 w-full rounded-full border border-line text-muted">Connect Telegram (coming soon)</button>
      <LogoutButton />
    </div>
  );
}
