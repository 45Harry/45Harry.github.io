# Batcave Studio CMS

The CMS edits the existing portfolio. It does not import projects from GitHub or GitLab. Supabase stores the published page content and authenticates the site owner; on this computer, Save also syncs the full page into `index.html`.

## Connect Supabase

1. Create a Supabase project.
2. In the Supabase SQL editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. In Supabase Auth, create the owner user with email and password. Disable public signups after creating it.
4. Copy that user's UUID from the Auth users page. In the SQL editor, grant that account CMS access:

   ```sql
   insert into public.cms_admins (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE');
   ```

5. Add the project's URL and **publishable** key to `supabase-config.js`. The key begins with `sb_publishable_`.
6. Start the local editor with `npm run cms`, then open [http://127.0.0.1:4174/admin](http://127.0.0.1:4174/admin) and sign in.
7. Click **Save to site** once to seed the database with the current portfolio and publish it.

The publishable key is designed for browser use. Never put a Supabase secret or service role key in `supabase-config.js`. The SQL uses row level security: anyone can read published content, while only the UUID listed in `cms_admins` can write. See [Supabase's API key guidance](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) and [row level security guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Publishing

The public portfolio loads its published content from Supabase and falls back to its bundled `index.html` if Supabase is not configured or has no saved content yet. Save writes to Supabase. When the CMS is running locally, it also syncs the full page to `index.html`; commit and push that file to update the static fallback and repository copy.

The Supabase database is the live content source, so CMS changes are visible on the public site as soon as they are saved. Images should use an existing local file or a public image URL.
