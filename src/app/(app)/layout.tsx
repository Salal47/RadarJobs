import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  let role = "user";
  if (user) { const { data: p } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle(); role = p?.role ?? "user"; }
  return <AppShell role={role}>{children}</AppShell>;
}
