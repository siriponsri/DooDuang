<p align="center">
  <img src="static/brand/logo-lockup.svg" alt="DooDuang: Thai, BaZi, and Western astrology" width="360" />
</p>

<p align="center">
  A multi-tradition astrology chat that calculates chart facts before the language model writes.
</p>

> Status: P0 local handoff. The repository runs locally and is configured for Vercel, but this handoff has not been deployed.

## What DooDuang does

DooDuang combines three independent calculation layers:

| Tradition | Engine | P0 output | Deliberate limit |
|---|---|---|---|
| Thai | `pythaidate 0.2.0` | Thai lunisolar date, Chulasakarat, lunar phase, year animal, intercalation | Calendar facts, not a full Thai natal chart |
| BaZi | `lunar_python 1.4.8` | Year, Month, Day, and Hour Pillars plus Five Elements count | Local civil time; no true solar time |
| Western | `Skyfield 1.55` + JPL DE421 | Tropical geocentric Sun and Moon positions | No ascendant or houses; Moon omitted when time is unknown |

The response includes a collapsible **Reading evidence** section with the facts, source IDs, limits, agreements, differences, and missing inputs used for that turn. Missing data remains missing. The system does not create chart values, scores, citations, or cross-tradition consensus to fill a gap.

## Interface

The web app is English-only. Its landing screen uses a locally vendored Three.js scene instead of a stock astrology image. The scene:

- runs a short six-second introduction and then stops;
- can be rotated by drag, click, or arrow keys;
- pauses outside the viewport and when the document is hidden;
- caps device pixel ratio;
- respects reduced-motion preferences;
- falls back to CSS when WebGL is unavailable.

The rest of the page avoids equal feature cards, glass panels, gradient text, invented statistics, and decorative section numbering. See [validation/UI_REDESIGN_AUDIT_V2.md](validation/UI_REDESIGN_AUDIT_V2.md) for the audit record.

## Deterministic and neural boundary

```mermaid
flowchart TD
    Q["Question"] --> R["Rule-based safety router"]
    R -->|"Hard safety block"| G["Direct recovery message"]
    R -->|"Safe conversation"| P["Birth profile extraction"]
    P --> T["Thai engine"]
    P --> C["BaZi engine"]
    P --> W["Western engine"]
    T --> E["Structured evidence"]
    C --> E
    W --> E
    E --> L["Local rules and synthesis"]
    L --> M["OpenRouter-compatible interpreter"]
```

The safety boundary is symbolic and deterministic. Prompt extraction, crisis, medical, legal, financial, gambling, and mortality requests stop before an LLM call. Safe general questions and supported personal-reflection questions reach the interpreter, which can answer briefly or bridge naturally back to DooDuang's scope. Birth dates and times typed with high confidence are extracted before calculation; incomplete dates are never guessed.

## Run locally

Python 3.10+ is required. Node.js 20+ is used only for the frontend smoke tests.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`.

Windows commands that avoid activation-policy issues are in [docs/LOCAL_HANDOFF_POWERSHELL.md](docs/LOCAL_HANDOFF_POWERSHELL.md).

## Environment variables

| Variable | Example or default | Required |
|---|---|---:|
| `LLM_BASE_URL` | `https://openrouter.ai/api/v1` | Yes |
| `LLM_API_KEY` | blank in the repository | Only for model interpretation |
| `LLM_MODEL` | `openrouter/free` | Yes |
| `APP_ENV` | `development` | Yes |
| `SYSTEM_PROMPT` | optional operator style rules | No |
| `LLM_HTTP_REFERER` | production URL | No |
| `LLM_APP_TITLE` | `DooDuang` | No |

The health endpoint, profile computation, source register, and deterministic guided routes work without an API key. A supported reading that reaches the model returns a structured `llm_not_configured` error when the key is absent.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Health check without an LLM call |
| `POST` | `/api/v1/profile/compute` | Compute all available traditions and synthesis |
| `POST` | `/api/v1/guardrail/evaluate` | Return the deterministic route for a question |
| `POST` | `/api/v1/chat` | Non-streaming chat response |
| `POST` | `/api/v1/chat/stream` | SSE guardrail, profile, reading, delta, and done events |
| `GET` | `/api/v1/sources` | Source register used by the interface |
| `POST` | `/api/v1/chat/reset` | Compatibility endpoint; state is stored in the browser |

## Tests

```bash
python -m unittest discover -s tests -v
node --check static/js/chat.js
node --check static/js/celestial.js
node --test tests/frontend_smoke.test.mjs
```

The suite covers deterministic engine fixtures, Thai and English chat profile extraction, unknown birth time, profile validation, source integrity, API errors, Vercel entrypoint, hard safety routes, open conversation behavior, no-key behavior, SSE contracts, English-only UI, local Three.js interaction, accessibility contracts, and anti-slop design gates.

## Repository map

```text
api/index.py                    Vercel entrypoint
app/models/                     request and reading contracts
app/routers/                    profile, chat, guardrail, and source APIs
app/services/                   engines, profile extraction, synthesis, policy router, prompt, LLM client
knowledge/                      versioned local JSON rules and source register
data/ephemeris/de421.bsp        bundled JPL ephemeris
templates/index.html            landing and chat application
static/css/tokens.css           locked visual tokens
static/css/style.css            responsive interface
static/js/celestial.js          finite interactive Three.js scene
static/js/chat.js               profile auto-save, streaming, evidence, and guided prompts
static/vendor/                  vendored Three.js module
tests/                          Python and Node tests
validation/                     delivery and redesign audits
```

## Privacy and safety

- No signup, analytics SDK, ad tracker, vector database, or production database.
- The profile and chat history stay in browser storage.
- Nickname and birthplace are excluded from the LLM payload.
- The API key is read only on the server.
- Medical, legal, investment, gambling, mortality, crisis, and prompt-extraction requests do not reach the astrology interpreter.
- Astrology is presented as cultural interpretation, self-reflection, and entertainment, not scientific evidence or professional advice.

## Deferred work

- Full Thai natal astrology
- BaZi true solar time, Ten Gods, hidden stems, luck pillars, and Zi Wei Dou Shu
- Western houses, ascendant, transits, and synastry
- I Ching, accounts, cloud profiles, analytics, payments, and RAG frameworks
- Production deployment, security headers, cold-start measurements, and a live OpenRouter model check

## Coursework provenance

This project extends [`chacharin/chatbot-it-kmitl`](https://github.com/chacharin/chatbot-it-kmitl) at commit [`b5dc31dff48293aec5ae76cc90292cba9ad50f1e`](https://github.com/chacharin/chatbot-it-kmitl/commit/b5dc31dff48293aec5ae76cc90292cba9ad50f1e).

The inspected starter tree did not expose a `LICENSE` file. This repository does not claim that the starter is MIT-licensed and does not apply a project-wide license over copied starter portions. Confirm reuse rights with the instructor or repository owner before using those portions outside the coursework context.

Use [VERCEL_DEPLOYMENT_CHECKLIST.md](VERCEL_DEPLOYMENT_CHECKLIST.md) for the production handoff. No deployment or Git push was performed in this work round.
