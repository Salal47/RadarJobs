"use client";
import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { refreshJobs, type RefreshState } from "@/app/actions/refresh";
export function RefreshButton({ left, plan }: { left: number | null; plan: string }) {
  const [state, action, pending] = useActionState((_: RefreshState) => refreshJobs(), undefined);
  const out = left === 0;
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <button disabled={pending || out} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm disabled:opacity-50">
        <RefreshCw size={16} className={pending ? "animate-spin" : ""} />{pending ? "Refreshing" : "Refresh jobs"}
      </button>
      <span className="text-xs text-muted">{left === null ? `${plan}: unlimited` : `${left} left today (${plan})`}</span>
      {state && <span role="status" className={`max-w-56 text-right text-xs ${state.ok ? "text-ok" : "text-[#FF9A9A]"}`}>{state.message}</span>}
    </form>
  );
}
