import { z } from "zod";
export const preferencesSchema = z.object({
  roles: z.array(z.string().trim().min(1).max(40)).max(12),
  levels: z.array(z.enum(["intern", "fresher", "junior", "mid", "senior"])),
  workModes: z.array(z.enum(["onsite", "hybrid", "remote"])),
  minMatch: z.coerce.number().int().min(40).max(100),
  telegramEnabled: z.boolean(),
  emailEnabled: z.boolean(),
});
