# Project memory

## Product intent & audience

- Vite + React web app behind a login screen; appears to be an admin panel with a dark UI.
- Authentication gates all content: users see only a Login/Password prompt until signed in.
- Intended audience includes an admin user; access is credentials-based (see `.bolt/prompt` and conversation for user-supplied credentials; do not store secrets here).

## Brand personality & voice

- Assistant communicates with the user in Uzbek; keep responding in Uzbek when the user writes Uzbek.

## Visual design & UX direction

- Dark background theme; login screen renders on a dark canvas with a compact auth panel.
- Built with Tailwind CSS classes, React hooks, and lucide-react icons (per project stack conventions in `.bolt/prompt`).
- Use `@/` path alias for module imports.

## Decisions, constraints & rationale

- Storage hardened: auth/session state is kept in memory with safe fallbacks because `sessionStorage` can be blocked in some environments (e.g. private mode, restricted iframes).
- Real-time connection replaced with a 30-second polling/auto-refresh loop for data updates — chosen for reliability after real-time connection issues.
- Avoid unused imports; keep code build-clean (build verified passing).
- No extra UI/icon/theme packages unless explicitly requested.

## Open questions & assumptions

- Exact app domain/features beyond the login-gated admin panel are not yet confirmed.
- Root cause of the user's "not working" report not fully confirmed; hypothesis was blocked storage / auth gate confusion. Awaiting user's description of what they see (blank/black screen vs. error text).
- Whether real-time updates must be restored later (vs. 30s polling) is unresolved.