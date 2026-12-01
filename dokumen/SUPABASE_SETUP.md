# MUFROVERSE — Supabase Auth & Player Data Setup

The MUFROVERSE ZIP now includes the project's Supabase URL and frontend publishable key in `assets/academy/auth-config.js`. The authentication UI is wired to Supabase Auth. Email confirmation and Google OAuth still require the dashboard settings below.

## 1. Configure the public client values

The frontend configuration is already populated. If you rotate the key or move to another Supabase project, update the Project URL and publishable/anon key from **Supabase → Project Settings → API** in:

`assets/academy/auth-config.js`

```js
window.MUFROVERSE_SUPABASE_CONFIG = {
  url: 'https://YOUR-PROJECT.supabase.co',
  anonKey: 'YOUR_SUPABASE_ANON_PUBLIC_KEY'
};
```

Do not put a `service_role` key in browser code or commit one to GitHub.

## 2. Configure email confirmation and redirect URLs

After deploying to Vercel:

1. Open **Supabase → Authentication → URL Configuration**.
2. Set **Site URL** to the exact deployed Vercel origin, for example `https://your-project.vercel.app`.
3. Under **Redirect URLs**, add the deployed URL (for example `https://your-project.vercel.app/**`) and any local preview URL you actually use.
4. The Sign Up code sends `emailRedirectTo` to the same origin and path as the website currently running. Therefore a deployed sign-up returns to the deployed website, provided that URL is allow-listed.

Do not leave the production Site URL set to `http://localhost:3000`.

## 3. Enable Google authentication

In **Supabase → Authentication → Providers → Google**, enable Google and enter the OAuth Client ID and Client Secret created in Google Cloud. Copy the callback URL displayed by Supabase into the **Authorized redirect URIs** section of the Google OAuth client. Add the deployed Vercel origin to the OAuth client's authorized JavaScript origins if Google Cloud requests it.

The Google button can appear enabled once the frontend configuration is present, but Google sign-in will not complete until the Google provider and its OAuth credentials are configured in Supabase.

## 4. Create the account data table

Run this SQL in the Supabase SQL Editor:

```sql
create table if not exists public.mufroverse_player_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.mufroverse_player_data enable row level security;

drop policy if exists "Players can read their own MUFROVERSE data" on public.mufroverse_player_data;
create policy "Players can read their own MUFROVERSE data"
  on public.mufroverse_player_data for select
  using (auth.uid() = user_id);

drop policy if exists "Players can insert their own MUFROVERSE data" on public.mufroverse_player_data;
create policy "Players can insert their own MUFROVERSE data"
  on public.mufroverse_player_data for insert
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own MUFROVERSE data" on public.mufroverse_player_data;
create policy "Players can update their own MUFROVERSE data"
  on public.mufroverse_player_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

## 5. Notes

- The front end uses the Supabase anon/public key only.
- Player data is keyed by authenticated Supabase user ID; logout does not delete saved rows.
- Local browser data is also namespaced by account ID so switching accounts does not show another account's local progress.
- Google OAuth cannot be verified until the owner configures a Google provider and redirect URLs.
