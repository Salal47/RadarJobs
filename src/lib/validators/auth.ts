import { z } from "zod";
export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
export const signupSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
});
export const recruiterSchema = signupSchema.extend({
  linkedinUrl: z.string().trim().url("Enter a full LinkedIn URL.").refine((u) => u.includes("linkedin.com/"), "Use your linkedin.com profile link."),
  companyName: z.string().trim().min(2, "Enter your company name."),
});
