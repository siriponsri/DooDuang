# Release evidence

## Tested runtime

The implementation was inspected at the local candidate e2f4505. The public release is a normal forward replacement based on 6d8f2a37b29e710e6822a10f18bc1c526c0fa106. Internal instructions, initial design briefs, machine paths and account details are kept separately. Runtime identity can be compared using the Git tree IDs for src, public and migrations. See /api/health for the deployed revision.

| Area | Evidence and boundaries |
|---|---|
| Thai chart | TH-ENGINE 0.4.0, suriyayatra. Tests for 77 provinces, Chiang Mai, Julian day and intercalation. Ten points, whole-sign houses when known, Taksa with a 06:00 boundary, daily transit, interactive rasi chart. Missing or approximate time omits precise angles, Moon and ascendant. Day samples are approximate. |
| Graph, seven digits and age cycles | TH-9, TH-12, TH-108, TH-SUB. Lunar month five convention. UTD example and alternate GooSiam rows, 12 values, 4/9 bases, 108-year and proportional subperiod tests. Unverified manuscripts remain unavailable. |
| Chinese | CN-BAZI civil clock sect 2. Four pillars with exact time, otherwise suppress hour and unstable terms. Element, hidden stems and ten gods. Luck direction requires a choice. No true solar correction. |
| Western | WEST-EPH 2.1.19. Sun/Moon longitude regression fixtures, apparent tropical positions, whole-sign houses where possible and three-degree aspect convention. Missing location or time omits houses. |
| Cards | RWS 78, Petit Lenormand 36, original Oracle and Chinese symbols 12 each. Thai text, draw without replacement, reversals for tarot, 1/3/5 positions. No copied decks, historic pairing or I Ching claims. |
| Symbols | TH-WEEK weekday and birthday names. Reproducible editorial digit and optional versioned offset. No efficacy or lottery claim. |
| Public and safety | Synthetic browser and local API flows. Mode choice, evidence, neutral gambling redirect, date validation, replay, concurrency, feedback path, blocked inputs. Shared devices and cookie removal limit unique-person enforcement. |
| Studio | Same-origin login, add/reorder, reload, test, publish, guest-visible change and rollback, logout verified. Server checks for CSRF and authorship changes. Recipes use immutable snapshots, workflow-scoped promotion and one shared settings version. |
| Providers and lab | Live synthetic Granite and template verified separately. Full side-by-side reviewer study not performed. AI selects one of three curated responses. No free-form LLM generation. Other vendors disabled. |
| Operations | D1 0001 and 0002. Ten-minute cleanup. Admin logs and anonymous aggregate counters. No paid plan, KV dependency or custom domain. |

## Checks on 31 December 2026, Bangkok

- npm run build including TypeScript, npm test (89 tests), npm run lint and npm audit --omit=dev exited 0. Lint had 24 warnings and 53 informational diagnostics. Vite warns about the lazy chart bundle above 500 kB. CycloneDX SBOM generated locally. Source inventory counted 12 runtime packages, 138 item receipts and 23 core rule IDs plus editorial rules. Local static scan checked 19 build files for test secrets, owner information, private keys and disallowed assets.
- The first long-lived local fixture eventually hit its 80-request IP ceiling. On a separate empty local D1 with identical migrations and isolated port, scripts/check, rights-check and states exited 0. Two Chromium E2E flows passed in 8.5 seconds. Duplicate/replay, last-slot contention, mode exclusion, origin, CSRF, revocation, missing secret, provider 429 and invalid output, expiry and simulated Thai midnight were covered across integration and unit suites.
- Responsive QA used Chromium at 320, 390, 1366 and 1920 px. Measured scroll width equaled viewport width in both themes, form and result. Inspected captured layouts including the 320 reduced-motion flow, 390 mobile, desktop, loading, recovery and rejected questions. Five admin tabs fit at 320 and 390. Simulated first-time guest and no-code editor review led to Thai card labels, optional birth time, scope instructions, a guided template edit and a visible test requirement. No external human UX or predictive validation was conducted.
- Staging first exposed a 503 on password derivation. The replacement uses browser Web Crypto and server verification. There were zero prior accounts. A scheduled expiry sentinel disappeared between 23:30:09 and 23:30:49. The first two model drafts failed closed because the binding used a chat envelope. The strict enum adapter passed the next live test.
- Candidate Worker 08eecb8d-24ad-4b87-af89-10cc104118bc on isolated staging, health SHA e2f45058257d8a34f716d251782dd146c1d4e8e1, verified schedule and HTTPS. Both Playwright paths passed in 26.3 seconds. One synthetic Granite draft returned a valid choice, 86 tokens, 1398 ms, and was restored. Temporary accounts removed. Database readings 14, expired sentinel 0, admins 0.
- Candidate tail sample 0–8 ms CPU. GraphQL window starting 16:41:36 UTC reported 34 successes, one client disconnect and zero Worker errors, successful p50 2601 µs and p99 8493 µs. Earlier measurements included p99 11787 µs. No sustained-load guarantee. Account aggregate 475 dynamic requests and zero errors at a later snapshot. Free platform limits remain shared.
- Native Terra Medium read-only recheck passed the changed safety boundaries. Live results are Main's measurements. Rights receipts document provenance without promising legal title. No production penetration test or destructive database restore.
