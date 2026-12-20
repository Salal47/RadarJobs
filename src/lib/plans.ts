import { createClient } from "@/lib/supabase/server";
export type Quota = { plan: string; label: string; expires_at: string | null; limits: { action: string; limit: number | null; used: number }[] };
export const ACTION_LABELS: Record<string, string> = {
  job_refresh: "Job refreshes", experience: "Experiences shared", suggestion: "Company suggestions", comment: "Comments", report: "Reports",
};
export async function getMyQuota(): Promise<Quota | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_my_quota");
  return (data as Quota | null) ?? null;
}
/** How many uses are left today. null = unlimited. */
export function quotaLeft(q: Quota | null, action: string): number | null {
  const l = q?.limits.find((x) => x.action === action);
  return !l || l.limit === null ? null : Math.max(l.limit - l.used, 0);
}
