# Architecture — Rhythm Donor Management

## Approved architecture

- The app is a private Vite + React + TypeScript frontend connected directly to the user's Supabase project (`oddypojquhkloaiakbqa`) through Supabase Auth and PostgREST.
- Browser code uses only the publishable key. The service-role key is isolated to the one-time importer and is never referenced by application code or bundled assets.
- Supabase Postgres RLS is the authorization boundary. Authenticated donor queries and updates are allowed only when the JWT email matches `rhythm.donorcaredpt@gmail.com` or `jisan.ahmed.official.2002@gmail.com`.
- No Manus-managed database, API server, or app-side signup route is used. Auth accounts must be provisioned in Supabase; public signups should be disabled in Supabase Auth settings.

## Data and query shape

- `public.donors` retains all nine source CSV fields. `source_payload` and raw text fields preserve source values; typed nullable date/count columns support filters. `source_row` preserves CSV ordering and is unique; phone numbers are not unique.
- Import completed from the approved CSV: exactly 13,472 rows verified, source ordering retained, and duplicate phone rows retained.
- Search is a digit-normalized partial phone match against `phone_digits`. Blood group and category are equality filters; donation count is a lower bound; donation date and call date support range filters; the four-month eligibility filter uses a calendar-month cutoff.
- Query ordering is deterministic by `source_row`, then `id`. The browser requests an exact match count and a single inclusive range of ten records; the full dataset is never fetched into the browser.
- Existing indexes cover ordering, equality and date/count range filters. A `pg_trgm` GIN index covers substring phone lookup.
- Editable fields are donation count, last donation date, address, category and note. A full save records today's call date; a note-only save updates only the note and leaves the call date unchanged.

## Authentication and access

- The login screen permits only the two approved email identities and uses Supabase email/password authentication. There is no signup call in the app.
- The SQL grants authenticated users only table SELECT and column-limited UPDATE; RLS policies enforce the email allowlist. Anonymous access is denied.
- The browser contains no privileged key. The service-role key can bypass RLS and is not intended for runtime use.

## Design system

- **Direction:** quiet civic-service console, inspired by a carefully maintained donor-care fieldbook rather than a generic analytics dashboard.
- **Core principles:** fast scanning, minimal clicks, transparent feedback, high contrast and compact but legible data density.
- **Color philosophy:** calm teal signals verified care and action; cool paper-white surfaces keep records readable; muted slate supports hierarchy; restrained amber/red are reserved for source-value hints and errors.
- **Layout paradigm:** an operations desk with a persistent identity bar, a single prominent search/filter card, then a wide paginated records table and inline editor. Mobile layouts compress controls and preserve the table's horizontal-scroll behavior.
- **Signature elements:** a water-drop mark, subtle blood-group chips, and a restrained four-month eligibility control with a small calendar motif.
- **Interaction philosophy:** server-side search/filter/pagination respond quickly; edits occur in context; full-save and note-only behavior is stated explicitly; loading, empty, error and success states are visible.
- **Animation:** short restrained hover/focus transitions and a lightweight loading spinner; honor reduced-motion preferences.
- **Typography:** locally available Manrope for headings and the wordmark, DM Sans for controls and body, with system fallbacks including Noto Sans Bengali. No third-party font CDN is loaded.
- **Brand essence:** a dependable, private workspace for the people coordinating donor care; precise, calm, humane.
- **Brand voice:** concise operational language. Examples: “Search and manage donor records securely.” and “Last donation was at least four calendar months ago.”
- **Wordmark and mark:** the name “Rhythm Donor Care” pairs with a white water-drop silhouette inside a teal rounded square.
- **Signature brand color:** deep care teal `#087F78`.

## Runtime and verification

- The managed Preview uses Vite on port 3000 and serves a route manifest at `/manus-routes.json`.
- Targeted tests cover Bangladesh phone links, digit-normalized search, calendar-month subtraction and pagination bounds. TypeScript checking and production build run through pnpm scripts.
- Authenticated user flows require the owner to provision/confirm both Supabase Auth accounts. Anonymous API access was checked and denied; privileged service-role credentials were not present in the production bundle.
