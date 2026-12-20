// Demo data. Replace with Supabase queries (RLS applies via user JWT).
export type Priority = "P1" | "P2" | "P3" | "P4";
export type Source = "scraper" | "recruiter" | "gmail";
export type Job = { id: string; company: string; slug: string; priority: Priority; title: string; level: string; mode: string; location: string; match: number; source: Source; verified?: boolean; ago: string; description: string };
const base = [
  ["Systems Ltd","systems","P1","Backend Engineer (Python)","Mid","Hybrid",92,"scraper","2h"],
  ["Arbisoft","arbisoft","P1","Junior React Developer","Junior","Onsite",88,"scraper","5h"],
  ["Folio3","folio3","P2","Machine Learning Engineer","Mid","Hybrid",81,"recruiter","1d"],
  ["NetSol","netsol","P2","QA Automation Engineer","Junior","Onsite",74,"gmail","1d"],
  ["10Pearls","10pearls","P3","DevOps Engineer","Senior","Remote",69,"scraper","2d"],
] as const;
export const jobs: Job[] = Array.from({ length: 45 }, (_, i) => {
  const b = base[i % base.length];
  return { id: String(i + 1), company: b[0], slug: b[1], priority: b[2], title: b[3], level: b[4], mode: b[5], location: "Lahore", match: Math.max(40, b[6] - Math.floor(i / 5)), source: b[7], verified: b[7] === "recruiter", ago: b[8], description: "We are hiring for this role in our Lahore office. Responsibilities, requirements and benefits load from the jobs table once connected." };
});
export type Company = { slug: string; name: string; priority: Priority; industry: string; size: string; stack: string[]; value: number; scores: Record<string, number>; open: number };
export const companies: Company[] = [
  { slug: "systems", name: "Systems Ltd", priority: "P1", industry: "Software", size: "1000+", stack: ["Python","Django","AWS"], value: 84, scores: { Tech: 88, Pay: 80, Learning: 82, Culture: 86 }, open: 12 },
  { slug: "arbisoft", name: "Arbisoft", priority: "P1", industry: "Software", size: "500-1000", stack: ["React","Node","Python"], value: 90, scores: { Tech: 92, Pay: 85, Learning: 94, Culture: 88 }, open: 8 },
  { slug: "folio3", name: "Folio3", priority: "P2", industry: "Software", size: "500-1000", stack: ["ML","Java","GCP"], value: 76, scores: { Tech: 78, Pay: 74, Learning: 75, Culture: 77 }, open: 5 },
];
