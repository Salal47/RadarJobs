"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export type RefreshState = { ok: boolean; message: string } | undefined;

// Optional: starts the scrape workflow on GitHub. Needs GITHUB_REPO (owner/name) and GITHUB_DISPATCH_TOKEN in env.
async function dispatchScrape() {
  const token = process.env.GITHUB_DISPATCH_TOKEN, repo = process.env.GITHUB_REPO;
  if (!token || !repo) return;
  try {
    await fetch(`https://api.github.com/repos/${repo}/actions/workflows/scrape.yml/dispatches`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: JSON.stringify({ ref: "main" }),
    });
  } catch { /* the request is still saved; the worker picks it up on its next run */ }
}

export async function refreshJobs(): Promise<RefreshState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_job_refresh");
  if (error || !data) return { ok: false, message: "Could not refresh right now. Try again soon." };
  if (!data.ok) return { ok: false, message: data.message };
  if (data.dispatch) await dispatchScrape();
  revalidatePath("/jobs");
  return { ok: true, message: data.dispatch ? "Refresh started. New jobs appear in a few minutes." : "A refresh is already running. New jobs will show up shortly." };
}
