# Vercel Deployment Checklist

Owner for this phase: Codex Terra High on local. GPT Work intentionally did **not** deploy production.

## 1. Preflight

- [ ] Extract the handoff ZIP to a clean directory
- [ ] Confirm Python 3.10+ (3.12 recommended) and Node.js 20+
- [ ] Run `python -m unittest discover -s tests -v`
- [ ] Run `node --check static/js/chat.js`
- [ ] Run `node --test tests/frontend_smoke.test.mjs`
- [ ] Confirm `data/ephemeris/de421.bsp` SHA-256 equals `a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc`
- [ ] Confirm `api/index.py` imports `main.app`
- [ ] Confirm `vercel.json` includes `templates/**`, `static/**`, `knowledge/**`, and `data/**`

## 2. Repository audit

- [ ] Review `git diff` before first commit
- [ ] Confirm no `.env`, API key, `.venv`, cache, `node_modules`, or generated build output is tracked
- [ ] Confirm target remains `https://github.com/siriponsri/DooDuang`
- [ ] Preserve coursework attribution and baseline commit in README/notices
- [ ] Do not add a blanket license without resolving starter permissions

## 3. Vercel environment variables

Required:

```text
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=<secret>
LLM_MODEL=openrouter/free
APP_ENV=production
```

Recommended after the first production URL is known:

```text
LLM_HTTP_REFERER=https://<production-domain>
LLM_APP_TITLE=DooDuang
SYSTEM_PROMPT=
```

- [ ] Store `LLM_API_KEY` as a secret in Vercel; never commit it
- [ ] Do not expose any `LLM_*KEY*` value to frontend build/runtime variables
- [ ] Confirm the configured OpenRouter model is currently available; keep `openrouter/free` as the portable default unless a tested free model is deliberately selected

## 4. Deploy

CLI option:

```powershell
npm install -g vercel
vercel login
vercel link
vercel --prod
```

Dashboard option: import `siriponsri/DooDuang`, keep project root at repository root, add environment variables, then deploy.

## 5. Production smoke test

- [ ] `GET /health` returns `status: ok` without contacting OpenRouter
- [ ] `/` loads HTML; CSS, JS and all three SVG brand assets return 200
- [ ] Create a known-time profile and confirm all three traditions return facts
- [ ] Create an unknown-time profile; Chinese Hour Pillar and Western Moon remain unavailable
- [ ] Test the English interface on desktop and 390px mobile
- [ ] Ask a chat question and confirm SSE response streams
- [ ] Press Stop during streaming
- [ ] Start a new chat and confirm local history clears but profile remains
- [ ] Clear profile and confirm local profile disappears
- [ ] Expand **Reading evidence** and compare displayed facts with `/api/v1/profile/compute`
- [ ] Open **Sources** and confirm the source register loads
- [ ] Temporarily test invalid key / 429 behavior; page must retain deterministic reading metadata
- [ ] Inspect browser source/network: no API key appears client-side

## 6. Production hardening (within current architecture)

- [ ] Set a strict production log level and verify no birth profile payload is logged
- [ ] Review CSP/security headers compatible with same-origin static assets
- [ ] Confirm Vercel function bundle includes the 16.8 MB ephemeris and remains inside limits
- [ ] Measure cold start and `/api/v1/profile/compute` latency
- [ ] Confirm OpenRouter timeout/rate-limit messages on the deployed runtime
- [ ] Add a production screenshot to README only after the final visual QA
- [ ] Do not add database, accounts, analytics, payments, agent frameworks, Zi Wei, I Ching, houses or transits during deployment hardening

## 7. Git handoff

- [ ] Commit only audited source/docs/tests/assets
- [ ] Push to `main` without force
- [ ] Record deployed URL and final commit SHA in the deployment PR/commit message
- [ ] Update README status from “P0 working handoff” only after production smoke tests pass
