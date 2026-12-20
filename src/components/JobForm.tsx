"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions/admin";
import { Notice } from "./CompanyForm";
type D = { company_id?: string; title?: string; description?: string; location?: string; work_mode?: string; level?: string; job_type?: string; salary_text?: string; apply_url?: string; status?: string; review_status?: string };
const input = "h-12 rounded-input border border-line bg-surface px-4 text-base text-fg";
const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="flex flex-col gap-1.5 text-sm text-muted">{t}{children}</label>;
const Sel = ({ name, v, opts }: { name: string; v?: string; opts: string[][] }) => <select name={name} defaultValue={v ?? opts[0][0]} className={input}>{opts.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</select>;
export function JobForm({ action, companies, d = {}, submit, edit = false }: { action: (s: FormState, fd: FormData) => Promise<FormState>; companies: { id: string; name: string }[]; d?: D; submit: string; edit?: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <L t="Company"><select name="companyId" required defaultValue={d.company_id ?? ""} className={input}><option value="" disabled>Choose a company</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></L>
      <L t="Job title"><input name="title" required defaultValue={d.title} className={input} /></L>
      <L t="Description"><textarea name="description" rows={6} defaultValue={d.description ?? ""} className="rounded-input border border-line bg-surface p-4 text-base text-fg" /></L>
      <div className="grid grid-cols-2 gap-3">
        <L t="Location"><input name="location" defaultValue={d.location ?? "Lahore"} className={input} /></L>
        <L t="Salary (optional)"><input name="salaryText" defaultValue={d.salary_text ?? ""} placeholder="PKR 150k to 200k" className={input} /></L>
        <L t="Work mode"><Sel name="workMode" v={d.work_mode ?? ""} opts={[["", "Not set"], ["onsite", "Onsite"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} /></L>
        <L t="Level"><Sel name="level" v={d.level ?? ""} opts={[["", "Not set"], ["intern", "Intern"], ["fresher", "Fresher"], ["junior", "Junior"], ["mid", "Mid"], ["senior", "Senior"]]} /></L>
        <L t="Job type"><Sel name="jobType" v={d.job_type ?? "full_time"} opts={[["full_time", "Full time"], ["part_time", "Part time"], ["contract", "Contract"], ["intern", "Internship"]]} /></L>
      </div>
      <L t="Apply link"><input name="applyUrl" type="url" placeholder="https://" defaultValue={d.apply_url ?? ""} className={input} /></L>
      {edit && <div className="grid grid-cols-2 gap-3">
        <L t="Status"><Sel name="status" v={d.status} opts={[["open", "Open"], ["closed", "Closed"], ["hidden", "Hidden"]]} /></L>
        <L t="Review"><Sel name="reviewStatus" v={d.review_status} opts={[["approved", "Approved"], ["pending", "Pending"], ["needs_edit", "Needs edit"], ["rejected", "Rejected"]]} /></L>
      </div>}
      <Notice s={state} />
      <button disabled={pending} className="h-12 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Saving" : submit}</button>
    </form>
  );
}
