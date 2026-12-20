import { z } from "zod";
const isUrl = (v: string) => { try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; } };
const optUrl = z.string().trim().refine((v) => v === "" || isUrl(v), "Enter full links, starting with https://").transform((v) => v || null);
// "React, Node.js, AWS" -> ["React","Node.js","AWS"]. Splits on commas and new lines, drops empties and duplicates.
export const parseTech = (s: string) => {
  const seen = new Set<string>(), out: string[] = [];
  for (const x of s.split(/[,\n]/)) { const t = x.trim().slice(0, 60), k = t.toLowerCase(); if (t && !seen.has(k)) { seen.add(k); out.push(t); } }
  return out;
};
export const companySchema = z.object({
  name: z.string().trim().min(2, "Enter the company name.").max(80),
  website: optUrl, careersUrl: optUrl, linkedinUrl: optUrl,
  industry: z.string().trim().max(60), sizeRange: z.string().trim().max(20),
  priority: z.enum(["P1", "P2", "P3", "P4"]),
  techStack: z.string().transform(parseTech), // any length, any number of items
  scrapeEnabled: z.boolean(), adminNotes: z.string().max(2000),
});
export const sourceSchema = z.object({
  kind: z.enum(["lever", "greenhouse", "workable", "ashby", "bamboohr", "schema_org", "html", "playwright", "llm"]),
  url: z.string().trim().refine(isUrl, "Enter a full careers or API link, starting with https://"),
});
export const jobSchema = z.object({
  companyId: z.string().uuid("Choose a company."),
  title: z.string().trim().min(3, "Enter the job title.").max(120),
  description: z.string().trim().max(8000),
  location: z.string().trim().max(80),
  workMode: z.enum(["", "onsite", "hybrid", "remote"]).transform((v) => v || null),
  level: z.enum(["", "intern", "fresher", "junior", "mid", "senior"]).transform((v) => v || null),
  jobType: z.enum(["intern", "full_time", "part_time", "contract"]),
  salaryText: z.string().trim().max(80),
  applyUrl: optUrl,
  status: z.enum(["open", "closed", "hidden"]),
  reviewStatus: z.enum(["pending", "approved", "rejected", "needs_edit"]),
});
export const recruiterCreateSchema = z.object({
  displayName: z.string().trim().min(2, "Enter the recruiter's name."),
  email: z.string().trim().email("Enter a valid work email."),
  password: z.string().min(8, "The temporary password needs 8+ characters."),
  linkedinUrl: optUrl,
  companyId: z.string().refine((v) => v === "" || /^[0-9a-f-]{36}$/i.test(v), "Choose a company.").transform((v) => v || null),
  trust: z.enum(["none", "verified", "trusted"]),
});
export const recruiterEditSchema = z.object({
  displayName: z.string().trim().min(2, "Enter the recruiter's name."),
  linkedinUrl: optUrl,
  workEmail: z.string().trim().refine((v) => v === "" || z.string().email().safeParse(v).success, "Enter a valid email.").transform((v) => v || null),
});
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
