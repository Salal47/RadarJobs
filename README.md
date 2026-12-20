# community-plans-patch

## Apply
1. Copy `src/` into `jobradar-web/src` (files with the same name are replaced).
2. Copy `supabase/` into your repo's `supabase/` folder.
3. In the Supabase SQL Editor run, in this order: `0005_plans_quota.sql`, `0006_community.sql`, `0007_tech_stack.sql`.
4. (Optional) Run `supabase/tests/rls.test.sql`. Empty result from `finish()` = all tests pass.
5. (Optional, to start the scraper from the Refresh button) add `GITHUB_REPO` (owner/name) and `GITHUB_DISPATCH_TOKEN`
   (fine-grained token, Actions: read and write on that repo) to `.env.local` and Vercel. Without them the request is still saved.
6. `git add . && git commit -m "Plans, quotas, community tables, tech stack" && git push`

## Where things are
- Plans: Admin > Plans (limits per plan, add new plans). Set a user's plan: Admin > Users.
- Users see their plan and usage on Me. Jobs page has the Refresh jobs button.
- Daily limits reset at midnight Pakistan time.
