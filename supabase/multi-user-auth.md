# Local multi-user authentication

The local database migration adds per-user ownership, catalog read access for signed-in users, and administrator-only catalog writes. Keep testing against the local Supabase stack; do not run `supabase db push` against production as part of this setup.

The local catalog seed contains only the shared collections, topics, and hymn records copied from production. It is loaded when the local database is seeded; it does not copy agendas, assignments, speakers, leaders, or account data.

## Relieve a unit or stake leader

In Settings, active leader names are read-only and have a **Relevar** action. Enter the successor and the effective date to complete the change. The local database marks the former leader inactive and creates the successor in one transaction. Historical agendas keep their original leader reference and name; inactive leaders no longer appear in new agenda selectors. The app does not show a separate former-leaders list in Settings.

## Email sign-in

Start the local Supabase stack and the Next.js app. Open the app at `http://localhost:3000`, request a magic link, and open the email captured by local Mailpit at `http://127.0.0.1:54324`.

The first successful sign-in creates a private settings row for that account. Existing unowned rows are intentionally not reassigned.

## Make your account a catalog administrator

After signing in once, open the local Supabase Studio at `http://127.0.0.1:54323`, then use its SQL Editor. Find your account ID:

```sql
select id, email
from auth.users
order by created_at desc;
```

Insert only the ID belonging to your account:

```sql
insert into public.app_admins (user_id)
values ('YOUR-ACCOUNT-UUID');
```

Refresh the app after inserting the row. The catalog add/delete controls are shown only to administrators; database policies also enforce administrator-only catalog changes.

## Optional Google sign-in

Google sign-in requires OAuth credentials and is disabled in local Supabase until you provide them. Create a Google OAuth client for a web application and add this authorized redirect URI in Google Cloud:

```text
http://127.0.0.1:54321/auth/v1/callback
```

Put the client ID and client secret in `.env.local` as non-public variables (do not use a `NEXT_PUBLIC_` prefix):

```text
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=your-client-id
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-client-secret
```

Then set `auth.external.google.enabled` to `true` in `config.jsonc` and restart the local Supabase stack. Keep the credentials out of Git and do not paste them into chat. The app allows local redirects to both `http://localhost:3000` and `http://127.0.0.1:3000`.

This config and migration are for local development. Production requires a separate migration path. A restorable backup is strongly recommended before production schema changes.

## Production rollout

The legacy production database has a separate migration history and already contains the catalog, agendas, speakers, leaders, and settings. Do not run `supabase db push` from the local development migration directory against production: its baseline creates tables that already exist.

The one-time production cutover SQL is kept under `supabase/production-rollout/` so it is not picked up by local resets or the ordinary CLI migration path. It assigns legacy rows to the designated administrator, normalizes leader roles, adds the owner-scoped policies, and preserves the administrator's local leader history and unit names. Future production migrations must reconcile the remote migration ledger with the repository before using `supabase db push`.
