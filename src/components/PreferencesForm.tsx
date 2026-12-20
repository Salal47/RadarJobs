"use client";
import { useActionState } from "react";
import { savePreferences } from "@/app/actions/user";
import { ChipSelect } from "./ChipSelect";
type D = { roles: string[]; levels: string[]; workModes: string[]; minMatch: number; telegram: boolean; email: boolean };
const S = ({ t, children }: { t: string; children: React.ReactNode }) => <section className="mt-6"><h2 className="mb-2 text-sm text-muted">{t}</h2>{children}</section>;
export function PreferencesForm({ d }: { d: D }) {
  const [state, action, pending] = useActionState(savePreferences, undefined);
  return (
    <form action={action}>
      <S t="Roles"><ChipSelect multi name="roles" options={["Backend", "Frontend", "Full stack", "Data / ML", "QA", "DevOps", "Mobile"]} defaultValue={d.roles} /></S>
      <S t="Level"><ChipSelect multi name="levels" options={["intern", "fresher", "junior", "mid", "senior"]} defaultValue={d.levels} /></S>
      <S t="Work mode"><ChipSelect multi name="workModes" options={["onsite", "hybrid", "remote"]} defaultValue={d.workModes} /></S>
      <S t="Minimum match"><input name="minMatch" type="range" min={40} max={100} defaultValue={d.minMatch} className="w-full accent-[#B6F24A]" /></S>
      <S t="Alerts">
        <label className="flex min-h-12 items-center justify-between border-b border-line"><span>Telegram alerts</span><input type="checkbox" name="telegramEnabled" defaultChecked={d.telegram} className="size-5 accent-[#B6F24A]" /></label>
        <label className="flex min-h-12 items-center justify-between border-b border-line"><span>Email alerts</span><input type="checkbox" name="emailEnabled" defaultChecked={d.email} className="size-5 accent-[#B6F24A]" /></label>
      </S>
      {state?.error && <p role="alert" className="mt-4 rounded-input bg-[#3A1E22] px-4 py-3 text-sm text-[#FF9A9A]">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-4 rounded-input bg-ok-bg px-4 py-3 text-sm text-ok">{state.ok}</p>}
      <button disabled={pending} className="mt-6 h-12 w-full rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Saving" : "Save preferences"}</button>
    </form>
  );
}
