# JobRadar web
1. `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`.
2. Deploy: import the repo in Vercel, set Root Directory to `apps/web` (or this folder), add the env vars.
3. Screens use demo data from `src/lib/mock.ts`; swap for Supabase queries (see `src/lib/supabase`).
