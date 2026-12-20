import { createClient } from "@/lib/supabase/server";

export type Community = { id: string; slug: string; name: string; description: string };
export type CommunityLimit = { max_joined: number | null; can_browse: boolean };

/** Everything the Communities page needs in one go. */
export async function getMyCommunities() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const uid = user?.id ?? "";
  const [{ data: joinedRows }, { data: suggested }, { data: prof }] = await Promise.all([
    supabase.from("user_communities").select("community_id,source,communities(id,slug,name,description)").eq("user_id", uid).limit(50),
    supabase.rpc("suggest_communities", { p_limit: 8 }),
    supabase.from("profiles").select("plan,plan_expires_at").eq("id", uid).maybeSingle(),
  ]);
  const expired = prof?.plan_expires_at && new Date(prof.plan_expires_at) < new Date();
  const planKey = expired ? "free" : prof?.plan ?? "free";
  const { data: lim } = await supabase.from("plan_community_limits").select("max_joined,can_browse").eq("plan", planKey).maybeSingle();
  const limit: CommunityLimit = lim ?? { max_joined: 2, can_browse: false };
  const joined = (joinedRows ?? []).map((r) => (Array.isArray(r.communities) ? r.communities[0] : r.communities)).filter(Boolean) as Community[];
  const joinedIds = new Set(joined.map((c) => c.id));
  let all: Community[] = [];
  if (limit.can_browse) {
    const { data } = await supabase.from("communities").select("id,slug,name,description").eq("active", true).order("name").limit(200);
    all = data ?? [];
  }
  return {
    limit, joined,
    suggested: ((suggested ?? []) as { community_id: string; slug: string; name: string; description: string; score: number }[])
      .filter((s) => !joinedIds.has(s.community_id)).map((s) => ({ id: s.community_id, slug: s.slug, name: s.name, description: s.description })),
    browse: all.filter((c) => !joinedIds.has(c.id)),
  };
}

/** Job ids in a community (newest first). Used by the Jobs feed filter. */
export async function jobIdsInCommunity(slug: string): Promise<string[] | null> {
  const supabase = await createClient();
  const { data: c } = await supabase.from("communities").select("id").eq("slug", slug).eq("active", true).maybeSingle();
  if (!c) return null;
  const { data } = await supabase.from("job_communities").select("job_id").eq("community_id", c.id).order("created_at", { ascending: false }).limit(2000);
  return (data ?? []).map((r) => r.job_id);
}
