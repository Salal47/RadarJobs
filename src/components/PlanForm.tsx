"use client";
import { useActionState } from "react";
import { savePlan } from "@/app/actions/admin-plans";
import { Notice } from "@/components/CompanyForm";
type D = { key?: string; label?: string; description?: string; sort?: number; active?: boolean };
const input = "h-12 rounded-input border border-line bg-bg px-4 text-base text-fg";
export function PlanForm({ d = {}, submit }: { d?: D; submit: string }) {
  const [state, action, pending] = useActionState(savePlan, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm text-muted">Key{d.key ? <input type="hidden" name="key" value={d.key} /> : null}
          <input name={d.key ? undefined : "key"} defaultValue={d.key} disabled={!!d.key} placeholder="gold" className={`${input} disabled:opacity-60`} /></label>
        <label className="flex flex-col gap-1.5 text-sm text-muted">Name<input name="label" required defaultValue={d.label} placeholder="Gold" className={input} /></label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Description<input name="description" defaultValue={d.description} className={input} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm text-muted">Order<input name="sort" type="number" defaultValue={d.sort ?? 100} className={input} /></label>
        <label className="flex min-h-12 items-end justify-between pb-3 text-sm"><span>Active</span><input type="checkbox" name="active" defaultChecked={d.active ?? true} className="size-5 accent-[#B6F24A]" /></label>
      </div>
      <Notice s={state} />
      <button disabled={pending} className="h-11 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Saving" : submit}</button>
    </form>
  );
}
