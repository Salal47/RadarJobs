import { BadgeCheck, Globe, Mail, ShieldCheck } from "lucide-react";
import type { Priority, Source } from "@/lib/mock";
const P: Record<Priority, string> = {
  P1: "bg-[#3A1E22] text-[#FF9A9A]", P2: "bg-[#3A2E17] text-[#FFC46B]",
  P3: "bg-info-bg text-info", P4: "bg-surface text-muted",
};
export const PriorityBadge = ({ p }: { p: Priority }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${P[p]}`}>{p}</span>;
const grey = "inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted";
export function SourceBadge({ source, verified }: { source: Source | "admin"; verified?: boolean }) {
  if (source === "recruiter" && verified) return <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-xs text-ok"><BadgeCheck size={12} />Verified recruiter</span>;
  if (source === "gmail") return <span className={grey}><Mail size={12} />Alert email</span>;
  if (source === "admin") return <span className={grey}><ShieldCheck size={12} />Added by JobRadar</span>;
  return <span className={grey}><Globe size={12} />Careers page</span>;
}
