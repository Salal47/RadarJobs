import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminTabs } from "@/components/AdminTabs";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();
  if (!p || !["admin", "moderator"].includes(p.role)) redirect("/jobs");
  return <><AdminTabs role={p.role} />{children}</>;
}
