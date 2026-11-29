# Security policy

## Reporting a vulnerability

Please open a private security advisory on the GitHub repository
(Security tab → Report a vulnerability) instead of a public issue.

## Design notes

- The Gemini key and all third-party calls (Open-Meteo, Gemini) stay on the server.
- Every API route validates input with zod, caps the body at 2 KB, rate-limits per IP and times out upstream calls.
- AI output is validated and guard-checked before display; the rule-based plan works without it.
- Strict CSP (no inline scripts or styles), HSTS, COOP/CORP, same-origin CORS and `no-store` on API responses are set in `vercel.json`.
- CI runs lint, type check, tests with coverage thresholds and `npm audit`.
