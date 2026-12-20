"use client";
import { useActionState } from "react";
import { upsertSource, type FormState } from "@/app/actions/admin";
import { Notice } from "./CompanyForm";
const kinds = ["lever", "greenhouse", "ashby", "workable", "bamboohr", "schema_org", "html", "playwright", "llm"];
export function SourceForm({ companyId, kind, url }: { companyId: string; kind?: string; url?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(upsertSource.bind(null, companyId), undefined);
  return (
    <form action={action} className="flex max-w-xl flex-col gap-3">
      <select name="kind" defaultValue={kind ?? "html"} className="h-12 rounded-input border border-line bg-surface px-4">{kinds.map((k) => <option key={k}>{k}</option>)}</select>
      <input name="url" type="url" required placeholder="https://" defaultValue={url} className="h-12 rounded-input border border-line bg-surface px-4" />
      <Notice s={state} />
      <button disabled={pending} className="h-12 rounded-full border border-line disabled:opacity-60">{pending ? "Saving" : "Save source"}</button>
    </form>
  );
}
