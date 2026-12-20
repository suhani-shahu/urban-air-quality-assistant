# Urban Air Quality Assistant

A web assistant that turns **live air-quality data for your city** into a practical plan for your household: when to go out, how to keep indoor air cleaner, which lower-emission habits are worth it, and **what each choice changes**, shown with real numbers where the data supports it.

## Chosen vertical

Public health and sustainability for families and communities in Indian cities during winter smog. It covers the brief's three parts: low-emission daily routines, indoor air-quality hacks, and sustainable alternatives tailored to location and lifestyle, with the direct impact explained.

## How it works

1. Search a city (Open-Meteo geocoding), choose the match.
2. Answer a few checkbox and dropdown questions: children, older adults, heart or lung condition, purifier, commute, usual outdoor time, cooking fuel. Nothing is stored.
3. The server fetches current and hourly forecast air data from Open-Meteo, computes facts, and builds a plan with a **deterministic rule engine**.
4. The page shows the AQI band, pollutants against WHO guidelines, a 24-hour PM2.5 chart (with a table alternative), and the plan.
5. A separate optional request looks up the **nearest sensor reading** (World Air Quality Index project) and shows it next to the model value, only if a station within 25 km has a current AQI. If it is missing or fails, the card says so and nothing else changes.
6. A second, optional request asks Gemini for a short personal note. It is validated and checked before display. If anything fails, the rule plan is unaffected.

```
Browser ──/api/places──▶ Open-Meteo geocoding
        ──/api/advice──▶ Open-Meteo air quality (cached 10 min) ─▶ facts ─▶ rule engine ─▶ plan
        ──/api/note────▶ same facts ─▶ Gemini ─▶ zod schema ─▶ guard checks ─▶ note (or nothing)
```

## Approach and logic

| Part           | Decision                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guidance       | Rule engine in `src/air/rules.js`. Every sentence is either general guidance or a number taken from the data. It works without AI.                                                                                                                                                                                                                                    |
| Direct impact  | Each action has an "Impact" line. Timing advice compares the cleanest two-hour daytime window (06:00 to 21:00) with the person's usual slot, using the forecast values shown on screen. A percentage is stated **only if the reduction is at least 10%**; otherwise the plain forecast value is shown. Other impact lines are qualitative and make no numeric claims. |
| WHO comparison | Current PM2.5, PM10 and NO₂ against WHO 2021 24-hour guideline values (15, 45, 25 µg/m³). These are hourly model values compared to a 24-hour guideline, so treat the ratio as a rough indicator.                                                                                                                                                                     |
| AI role        | Personal note and extra tips only. Model output must match a zod schema, contain no number that is not in the data, no medical claim wording, and no links or markup. Otherwise it is discarded.                                                                                                                                                                      |
| Fallback       | Without a key, on error, timeout or rejected output, the page shows the rule plan and says the note is unavailable.                                                                                                                                                                                                                                                   |

## Assumptions and limits

- Air data is a **modelled estimate** (Copernicus CAMS via Open-Meteo), not a nearby sensor reading. The headline number uses the **US AQI scale**. An **approximate India CPCB AQI** (from current PM2.5 and PM10, not the official 24-hour average) is shown beside it, so numbers can still differ from local apps. US AQI uses 24-hour averages for particles, so the AQI can look high next to the current PM2.5.
- The sensor card needs a `WAQI_TOKEN` environment variable on the server. Without it the card is skipped. The sensor's AQI is the value its network reports, not the CPCB index.
- Open-Meteo's free API is for non-commercial use and needs attribution (shown in the footer).
- Guidance is general, not medical advice. The AI note is told not to give medical advice and is filtered, but filtering is not a guarantee.
- The rate limiter is per server instance (best effort).
- Wording on exposure effects (for example, children breathing more air per kilogram) is general public-health guidance, not computed from the data.

## Security

- `GEMINI_API_KEY` only as a server environment variable (see `.env.example`; HSTS, COOP/CORP, a same-origin CORS header and `no-store` on API responses are set in `vercel.json`); never in the browser bundle or repository (`.env*` is git-ignored).
- All inputs validated server-side (zod, strict objects, coordinate ranges, 2 KB body cap); place names reduced to plain characters before use in the prompt, which labels all fields as data.
- Requests are sent with `store: false`; error responses never include model output or upstream messages.
- Rate limits per endpoint, 8 s upstream and 20 s model timeouts.
- CSP with `default-src 'self'` and no `unsafe-inline` for scripts or styles (the chart is SVG, so no inline styles are needed), `connect-src 'self'`, `nosniff`, referrer, permissions and frame headers in `vercel.json`. The browser never calls third-party APIs directly.

## Accessibility

Skip link, landmarks, labelled fields with hints, error messages announced with `role="alert"`, live regions for search and loading, keyboard-only use, visible focus, no colour-only meaning (AQI band is named in words; the chart has a text summary and a table), light and dark themes, reduced-motion support, an accessibility-focused typeface (Atkinson Hyperlegible Next, self-hosted).

## Testing

`npm run test:coverage` runs 92 tests (Vitest, Testing Library, vitest-axe) covering air logic, rule engine, guard checks, Open-Meteo client (with fake fetch), API handlers, Gemini request shape (mocked), and UI flows. Last measured coverage: statements 98.4%, branches 92.6%, functions 97.0%, lines 99.6% (thresholds enforced in `vite.config.js`). Tests use synthetic fixtures shaped like Open-Meteo responses; they do not call the live API or Gemini.

Also checked in a real Chromium against the production build with stubbed API responses: axe (WCAG 2.x A/AA and best-practice rules) reported no violations in light and dark at desktop and phone widths, no horizontal overflow, and no CSP violations.

CI (`.github/workflows/ci.yml`): install, lint, format check, type check, coverage, build, `npm audit --omit=dev --audit-level=high`.

## Code structure

| Path                      | Role                                                                           |
| ------------------------- | ------------------------------------------------------------------------------ |
| `src/air/`                | Pure logic: AQI bands, time windows, facts, AI output guard, profile           |
| `src/air/rules/`          | Rule engine split by plan section (today, indoor, move, protect)               |
| `src/hooks/useAirPlan.js` | Request flow: plan first, then the optional AI note; ignores stale responses   |
| `src/components/`         | Presentational components                                                      |
| `server/`                 | Open-Meteo client with cache, Gemini call, validation, rate limiting, handlers |
| `api/`                    | Thin Vercel Function entry points                                              |

Types are JSDoc typedefs checked by `npm run typecheck` (`tsc --checkJs`, strict except implicit `any`) over `src/air`, `server` and `api`.

## Run locally

```bash
npm ci
npm test
npm run build
npx vercel dev   # runs the app and the /api functions; set GEMINI_API_KEY in .env.local for the AI note
```

## Deploy

Import the repository in Vercel (framework: Vite). Add `GEMINI_API_KEY` as an environment variable (optional `GEMINI_MODEL`, default `gemini-3.5-flash-lite`). Without the key the app still works; only the AI note is skipped.

## Data credits

Air quality: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), CAMS ENSEMBLE / Copernicus Atmosphere Monitoring Service model data. Places: GeoNames via Open-Meteo geocoding.

## License

MIT
