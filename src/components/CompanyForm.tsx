"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions/admin";
type D = { name?: string; website?: string; careers_url?: string; linkedin_url?: string; industry?: string; size_range?: string; priority?: string; tech_stack?: string[]; scrape_enabled?: boolean; admin_notes?: string };
const input = "h-12 rounded-input border border-line bg-surface px-4 text-base text-fg";
const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="flex flex-col gap-1.5 text-sm text-muted">{t}{children}</label>;
export function Notice({ s }: { s: FormState }) {
  return <>
    {s?.error && <p role="alert" className="rounded-input bg-[#3A1E22] px-4 py-3 text-sm text-[#FF9A9A]">{s.error}</p>}
    {s?.ok && <p role="status" className="rounded-input bg-ok-bg px-4 py-3 text-sm text-ok">{s.ok}</p>}
  </>;
}
export function CompanyForm({ action, d = {}, submit, edit = false }: { action: (s: FormState, fd: FormData) => Promise<FormState>; d?: D; submit: string; edit?: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <L t="Company name"><input name="name" required defaultValue={d.name} className={input} /></L>
      <L t="Website"><input name="website" type="url" placeholder="https://" defaultValue={d.website ?? ""} className={input} /></L>
      <L t="Careers page link"><input name="careersUrl" type="url" placeholder="https://" defaultValue={d.careers_url ?? ""} className={input} /></L>
      <L t="LinkedIn page"><input name="linkedinUrl" type="url" placeholder="https://" defaultValue={d.linkedin_url ?? ""} className={input} /></L>
      <div className="grid grid-cols-2 gap-3">
        <L t="Industry"><input name="industry" defaultValue={d.industry ?? ""} className={input} /></L>
        <L t="Size"><select name="sizeRange" defaultValue={d.size_range ?? ""} className={input}>{["", "1-50", "50-200", "200-500", "500-1000", "1000+"].map((x) => <option key={x} value={x}>{x || "Not set"}</option>)}</select></L>
      </div>
      <L t="Priority"><select name="priority" defaultValue={d.priority ?? "P3"} className={input}>
        <option value="P1">P1: alert me instantly</option><option value="P2">P2: batched alerts</option><option value="P3">P3: daily digest</option><option value="P4">P4: digest, low</option></select></L>
      <L t="Tech stack (comma separated, as many as you like)"><textarea name="techStack" rows={3} placeholder="React, Node.js, PostgreSQL, AWS" defaultValue={(d.tech_stack ?? []).join(", ")} className="rounded-input border border-line bg-surface p-4 text-base text-fg" /></L>
      {edit && <>
        <label className="flex min-h-12 items-center justify-between"><span>Scrape this company</span><input type="checkbox" name="scrapeEnabled" defaultChecked={d.scrape_enabled} className="size-5 accent-[#B6F24A]" /></label>
        <L t="Admin notes (never shown to users)"><textarea name="adminNotes" rows={3} defaultValue={d.admin_notes ?? ""} className="rounded-input border border-line bg-surface p-4 text-base text-fg" /></L>
      </>}
      <Notice s={state} />
      <button disabled={pending} className="h-12 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Saving" : submit}</button>
    </form>
  );
}
