# Project memory

## Product intent & audience

- Admin panel (Telegram-bot admin backend) with a login-gated dashboard, built with Vite + React.
- Data source: Supabase Postgres. All mock/localStorage data removed; every section reads/writes the real database.
- Schema in use:
  - `settings` (row `id = 1`): `card_number`, `card_holder`, `support_username` — upserted on save, read on page load.
  - `users`: subscriber list; admin coin-granting and blocking update rows here. Has `user_email`, `credits`, block flag.
  - `payments`: payment receipts, sorted by `created_at` (newest first). Confirming a payment sets status `'tasdiqlangan'` and adds `credits_amount` to the matching user's `credits` (matched by `user_email`).
  - `notifications`: admin-sent messages are stored here.
- Supabase project configured via URL + publishable anon key in client code (safe to be public-facing; secrets/keys are never stored in this memory).

## Brand personality & voice

- Assistant communicates with the user in Uzbek; keep responding in Uzbek when the user writes Uzbek.

## Visual design & UX direction

- Dark background theme throughout.
- Auth screen: compact 4-digit PIN entry panel with 4 dot indicators, on-screen keypad plus physical-keyboard input, shake animation + red error message on wrong PIN. Auto-submit (no button press) once the 4th digit is entered.
- Biometric option (WebAuthn / fingerprint / Face ID) surfaced on the same screen: after a successful PIN login, a "Barmoq izini ulash" button appears; once enrolled, a direct "Barmoq izi bilan kirish" button enables instant sign-in on that device. Enrollment is per-device.
- Built with Tailwind CSS, React hooks, lucide-react icons (per stack conventions in `.bolt/prompt`); use `@/` path alias for imports.

## Decisions, constraints & rationale

- PIN auth replaces the old username/password form entirely; correct PIN auto-enters the admin panel without a button press.
- WebAuthn credentials are device-bound; a new device requires one PIN login before re-enrolling biometrics.
- Real-time connection was previously replaced with a 30-second polling/auto-refresh loop for reliability; data now lives in Supabase.
- Storage/auth session state kept in memory with safe fallbacks because `sessionStorage` can be blocked in some environments (private mode, restricted iframes).
- Keep code build-clean and avoid unused imports; no extra UI/icon/theme packages unless explicitly requested.

## Open questions & assumptions

- PIN code is hardcoded on the client for now (auth is client-side; no Supabase Auth/RLS yet) — a security hardening pass may be worth proposing later.
- Whether real-time updates (Supabase Realtime) should replace the 30s polling loop is unresolved.
- Payment confirmation logic assumes every `payments` row has a `user_email` matching an existing `users` row; orphaned rows' handling is unconfirmed.