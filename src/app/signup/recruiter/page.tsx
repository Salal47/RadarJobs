import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { signUpRecruiter } from "@/app/actions/auth";
export default function RecruiterSignup() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="font-display text-3xl font-bold">Recruiter signup</h1>
      <p className="text-muted">Use your work email. An admin verifies you before you can post jobs.</p>
      <AuthForm action={signUpRecruiter} submit="Request recruiter access" fields={[
        { name: "displayName", label: "Name", autoComplete: "name" },
        { name: "email", label: "Work email", type: "email", autoComplete: "email" },
        { name: "linkedinUrl", label: "LinkedIn profile link", type: "url", placeholder: "https://www.linkedin.com/in/..." },
        { name: "companyName", label: "Company" },
        { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password" }]} />
      <p className="text-sm text-muted">Looking for jobs instead? <Link href="/signup" className="text-accent">Job seeker signup</Link>.</p>
    </main>
  );
}
