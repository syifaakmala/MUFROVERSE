MUFROVERSE — MASTER REVISION DRAFT
Base: MUFROVERSE-Final(4).zip

WHAT CHANGED
- Mufro License identity setup and four approved role options.
- Supabase account connection UI (Google + email/password), password visibility toggle, account creation, and logout.
- Account-specific player progress storage and Supabase sync integration scaffold.
- Achievement collection shell with 54 primary achievement slots and separate Galactic Master status.
- Game scoring, tier/XP awards, Planet Master and Galactic Master unlock logic.
- Sequential drag-and-trace Word Explorer without connector lines and with isolated Arabic letters.
- Original synthesized achievement sounds.
- Back to Orbit button beside Enter Planet.
- Existing rocket cursor retained.

IMPORTANT ITEMS NOT YET FINAL
1. The supplied ZIP does not contain the 45 Game Badge images or 9 Planet Master Emblem images. No replacement artwork has been fabricated. The collection shows artwork-pending slots.
2. The supplied Galactic Master reference is saved under assets/achievements/reference/. It is a content reference only. The final art restyle is waiting for the original 54 badge artwork pack so its style can be matched accurately.
3. Four new Time & Days images (morning, noon, afternoon, night) have not yet been generated. The current four images are preserved. Higgsfield generation estimate: approximately 5 credits for four 1K high-quality square images; no credits have been spent.
4. Supabase Project URL and frontend publishable key are configured in assets/academy/auth-config.js. Configure the production Site URL and Redirect URLs after Vercel deployment; configure Google OAuth separately if Google sign-in is needed. See dokumen/SUPABASE_SETUP.md. Never add a service_role key to the browser project.
5. Share/download badge-art actions remain disabled until the original artwork files are available.

LOCAL PREVIEW
- Extract the entire ZIP.
- Open index.html through a local static server or a deployed Vercel preview.
- Do not open the HTML from inside the ZIP archive.

VERCEL
- Import the complete project folder/repository.
- Framework preset: Other.
- Build command: leave empty.
- Output directory: .
- Configure Supabase first; add the Vercel URL to the Supabase redirect allow-list.

See docs/REVISION_STATUS.md, docs/ASSET_AUDIT.md, and docs/SUPABASE_SETUP.md for details.
