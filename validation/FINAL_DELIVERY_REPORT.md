# DooDuang Immersive Redesign — Final Delivery Report

Audit date: 2026-08-30 UTC  
Delivery type: overlay patch for an existing local DooDuang repository  
Deployment and Git push: intentionally not performed

## Implemented

- Replaced the rejected interface with an English-only, cinematic split-to-chat experience while preserving FastAPI, plain HTML/CSS/JS, OpenRouter compatibility, and the Vercel entrypoint.
- Added a local Three.js r180 scene with a procedural celestial body, three evidence paths, pointer/touch/keyboard rotation, a finite six-second introduction, viewport pausing, capped pixel ratio, reduced-motion behavior, and a CSS fallback.
- Added an original SVG brand mark and a locked OKLCH token system using Gilda Display and Manrope.
- Rewrote product copy against the `petergyang/no-ai-slop` criteria. Visible copy now names engines, computed values, data handling, and model-call boundaries instead of using generic AI language.
- Applied the `Nutlope/hallmark` review to structure, typography, colour, motion, interaction states, responsive behavior, and copy. The page avoids equal feature cards, nested cards, gradient text, glass panels, italic display type, fake metrics, and decorative section numbering.
- Added `app/services/guardrail.py`, an auditable deterministic router that runs before profile computation and before any LLM call. It routes supported astrology/reflection questions, greetings, unrelated topics, high-stakes requests, crisis language, and instruction/credential extraction.
- Unrelated questions return guided prompts. Medical, legal, investment, gambling, mortality, crisis, and system-extraction requests do not reach the astrology interpreter.
- Preserved deterministic evidence generation with `pythaidate`, `lunar_python`, and Skyfield/JPL DE421. The LLM remains an interpreter of precomputed evidence.
- Converted knowledge labels, engine-facing messages, source UI, profile flow, streaming states, and Reading evidence to English.
- Added guardrail and frontend tests, including proof that guided and high-stakes routes do not call the model.

## Test result

| Suite | Passed | Failed |
|---|---:|---:|
| Python unit/API tests | 43 | 0 |
| Node frontend smoke tests | 9 | 0 |
| Total | **52** | **0** |

Additional checks passed: JavaScript syntax, Python static analysis, CSS brace/variable validation, JSON parsing, SVG XML parsing, secret scan, Vercel entrypoint identity, static asset serving, and deterministic repeatability.

## Important dependencies and licenses

| Dependency | Use | Version | License |
|---|---|---:|---|
| `pythaidate` | Thai calendar facts | 0.2.0 | MIT |
| `lunar_python` | BaZi/Four Pillars engine | 1.4.8 | MIT |
| Skyfield | Western astronomical positions | 1.55 | MIT |
| JPL DE421 | Bundled ephemeris | bundled file | JPL/NAIF public-use terms documented in notices |
| Three.js | Interactive celestial scene | r180 | MIT |
| Gilda Display | Display type | Google Fonts | SIL Open Font License 1.1 |
| Manrope | Interface type | Google Fonts | SIL Open Font License 1.1 |

The Chinese engine selected for P0 is `lunar_python 1.4.8`. License and source details are recorded in `SOURCES.md` and `THIRD_PARTY_NOTICES.md`.

The project extends `chacharin/chatbot-it-kmitl` at commit `b5dc31dff48293aec5ae76cc90292cba9ad50f1e`. The inspected starter tree did not expose a license file, so this work does not claim a starter license or apply a blanket project-wide license to copied starter portions.

## Intentionally deferred

- Full Thai natal astrology
- BaZi true solar time, hidden stems, Ten Gods, luck pillars, and Zi Wei Dou Shu
- Western ascendant, houses, transits, synastry, and chart wheel
- I Ching, accounts, cloud profiles, database, analytics, payments, RAG, and agent frameworks
- Production deployment, production security headers, cold-start measurement, and live OpenRouter model availability checks

## Known limitations

- Thai P0 output is deterministic calendar data, not a complete Thai natal chart.
- BaZi uses local civil time and does not apply true solar time.
- Western P0 uses tropical geocentric Sun and Moon positions and a limited major-aspect layer.
- Unknown birth time deliberately removes the Chinese Hour Pillar and Western Moon fact.
- The rule router is deterministic and inspectable but keyword-based; production expansion should begin with a versioned intent evaluation set.
- Free-model availability and rate limits depend on OpenRouter.
- The bundled ephemeris adds about 16.8 MB to the repository and serverless bundle.
- Automated viewport contracts were checked, but this workspace had no compatible browser executable for rendered visual QA. Desktop and mobile screenshots must be reviewed on local hardware before deployment.

## Local run

```powershell
py -3.12 -m venv .venv
& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
Copy-Item .env.example .env
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`. Full overlay, test, and Git commands are in `docs/LOCAL_HANDOFF_POWERSHELL.md`.

## Environment variables

| Variable | Required | Default or purpose |
|---|---:|---|
| `LLM_BASE_URL` | Yes | `https://openrouter.ai/api/v1` |
| `LLM_API_KEY` | For model interpretation | Blank in the repository; server-side only |
| `LLM_MODEL` | Yes | `openrouter/free` |
| `APP_ENV` | Yes | `development` locally, `production` on Vercel |
| `SYSTEM_PROMPT` | No | Additional operator style guidance |
| `LLM_HTTP_REFERER` | No | Production URL for OpenRouter attribution |
| `LLM_APP_TITLE` | No | `DooDuang` |

## Next actions for Codex Terra High

1. Apply the patch in a clean worktree and review `git diff` before committing.
2. Install dependencies from `requirements.txt` and rerun all 52 tests.
3. Perform rendered QA at 1280×800, 1440 px, 320, 375, 390, 414, and 768 px; verify WebGL and CSS fallback, reduced motion, focus states, and contrast.
4. Exercise profile known/unknown-time flows, guided redirect, high-stakes route, supported streaming, Stop, provider error, new conversation, Sources, and Reading evidence.
5. Review CSP/security headers, log redaction, serverless bundle size, cold start, OpenRouter timeout/rate-limit behavior, and the current free-model route.
6. Follow `VERCEL_DEPLOYMENT_CHECKLIST.md`, deploy to Vercel, and run production smoke tests.
7. Reconcile the target remote, then commit and push to `https://github.com/siriponsri/DooDuang` without force.
