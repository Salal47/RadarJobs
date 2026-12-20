"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions/admin";
import { Notice } from "./CompanyForm";
const input = "h-12 rounded-input border border-line bg-surface px-4 text-base text-fg";
const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="flex flex-col gap-1.5 text-sm text-muted">{t}{children}</label>;
export function RecruiterForm({ action, companies = [], d = {}, submit, edit = false }: { action: (s: FormState, fd: FormData) => Promise<FormState>; companies?: { id: string; name: string }[]; d?: { name?: string; linkedin?: string; email?: string }; submit: string; edit?: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <L t="Name"><input name="displayName" required defaultValue={d.name} className={input} /></L>
      {edit ? <L t="Work email (display only)"><input name="workEmail" type="email" defaultValue={d.email ?? ""} className={input} /></L>
        : <L t="Work email (used to log in)"><input name="email" type="email" required className={input} /></L>}
      <L t="LinkedIn profile"><input name="linkedinUrl" type="url" placeholder="https://www.linkedin.com/in/..." defaultValue={d.linkedin ?? ""} className={input} /></L>
      {!edit && <>
        <L t="Temporary password (share it with the recruiter)"><input name="password" type="text" required minLength={8} autoComplete="off" className={input} /></L>
        <L t="Company (optional)"><select name="companyId" defaultValue="" className={input}><option value="">No company yet</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></L>
        <L t="Trust level"><select name="trust" defaultValue="verified" className={input}>
          <option value="none">None: cannot post yet</option><option value="verified">Verified: posts are reviewed</option><option value="trusted">Trusted: posts go live</option></select></L>
      </>}
      <Notice s={state} />
      <button disabled={pending} className="h-12 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Saving" : submit}</button>
    </form>
  );
}
