# MUFROVERSE — Master Revision Status

Base project: `MUFROVERSE-Final(4).zip`

## Implemented in this revision

- Identity page heading changed to **MUFRO LICENSE**.
- Role selection consolidated to the four agreed options: General Scientist, Adventure Captain, Inventor, Navigator.
- Added Connect Your Account UI: Google sign-in, email/password sign-in, account creation, password show/hide, and logout.
- Added Supabase Auth client integration scaffold and account-keyed player data storage.
- Added SQL/RLS setup instructions in `docs/SUPABASE_SETUP.md`.
- Removed the obsolete identity confirmation/welcome panel; Continue now hands directly to Choose Your Planet after identity and account are ready.
- Added the Mufro License achievement collection screen, opened from the orbit profile panel.
- Added 45 Game Badge + 9 Planet Master Emblem state slots, with Galactic Master in a separate Ultimate Achievement section.
- Added tier thresholds (60/75/90), badge XP awards/upgrades, +500 XP Planet Master unlocks, +1,000 XP Galactic Master unlock, and duplicate-award protection.
- Added account-specific local progress storage and Supabase player-data sync hooks.
- Reworked Word Explorer to sequential drag-and-trace across adjacent cells, without connector lines; Arabic letters are displayed as isolated grapheme cells.
- Randomized vocabulary assignment across the game round pools so every vocabulary item is used.
- Added mistake-based task scoring and round/game averages for Memory Quest, Word Explorer, Letter Forge, and Sound Hunter.
- Added Guardian Quiz scoring, Catch Character miss scoring/retry penalty, and the agreed 70/30 final score formula.
- Added original Web Audio synthesized achievement cues for badge unlock, upgrade, Planet Master, and Galactic Master events.
- Added the previously requested **BACK TO ORBIT** button beside ENTER PLANET.
- Preserved the existing rocket cursor files and script references across index and all nine planet pages.
- Preserved existing planet/game page structure, 225 vocabulary illustrations, and 225 vocabulary audio files.

## Blocked by missing source assets or account configuration

1. The source ZIP does not contain the 45 Game Badge artwork files or the 9 Planet Master Emblem files. The collection therefore shows explicitly marked artwork-pending slots; no generic replacement badges were created.
2. The user's Galactic Master image is saved as a content reference. Its final style matching is on hold because the 54 badge style references are absent from the supplied ZIP. The 54 existing badge designs are not modified.
3. The four new Time & Days illustrations have not yet been generated. Higgsfield's estimated cost is 1.25 credits per 1K high-quality square image (approximately 5 credits for four). No generation credits have been spent pending approval.
4. `assets/academy/auth-config.js` intentionally contains blank public Supabase URL/anon-key values. Google OAuth and email authentication cannot be live-tested until the owner configures Supabase and its Google provider.
5. Share/download achievement artwork actions remain disabled until the actual badge files are supplied; the application does not generate or share false badge art.

## Verification performed

- All project JavaScript files pass `node --check`.
- Both inline JavaScript blocks in `index.html` pass `node --check`.
- HTML parser audit found no duplicate IDs.
- All four role choices, the collection screen, the profile button, and Back to Orbit button are present.
- No `confirmScreen` markup or `Coba Langsung` shortcut remains.
- All local script/style references in the nine planet pages and index resolve to files in the project.
- First stylesheet parses without CSS syntax errors.
- Progress logic test passed: 45 Gold Game Badges + 9 Planet Master Emblems + Galactic Master = 14,500 XP; replaying a completed Gold badge awards no duplicate XP.
- Mistake score mapping test passed: 0→100, 1→80, 2→60, 3+→40.

## Not verified

A full interactive browser run could not be completed in the execution environment. Supabase login/OAuth, live account sync, WebGL rendering, touch interaction, and final desktop/mobile visual QA still require browser testing after credentials and missing visual assets are supplied.
