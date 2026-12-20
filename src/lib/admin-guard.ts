import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function requireAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!user || !p) redirect("/login");
  if (p.role !== "admin") redirect("/admin/queue");
  return { supabase, user };
}
export const one = <T,>(x: T | T[] | null | undefined): T | undefined => (Array.isArray(x) ? x[0] : x ?? undefined);
