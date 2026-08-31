# Repository Guidelines

## Project Structure

DooDuang is a FastAPI application with a static web client. `main.py` creates the local app; `api/index.py` exposes the same app for Vercel. Put request and response contracts in `app/models/`, HTTP endpoints in `app/routers/`, and calculation, policy, knowledge, synthesis, and LLM integration in `app/services/`. Keep versioned interpretation rules in `knowledge/` and the bundled JPL ephemeris at `data/ephemeris/de421.bsp`. The UI lives in `templates/index.html` and `static/` (`css/`, `js/`, `brand/`, and `vendor/`). Python tests are in `tests/`; delivery notes and audits belong in `docs/` and `validation/`.

## Build, Test, and Development Commands

On Windows PowerShell, create and install the environment with:

```powershell
py -m venv .venv
& ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
Copy-Item .env.example .env
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`. There is no separate build step; `vercel.json` packages `api/index.py` and the listed runtime assets. Run the full checks with `& ".\.venv\Scripts\python.exe" -m unittest discover -s tests -v`, `node --check static/js/chat.js`, `node --check static/js/celestial.js`, and `node --test tests/frontend_smoke.test.mjs`.

## Coding Style & Naming

Use four-space Python indentation, type-aware Pydantic models, `snake_case` functions/modules, and `PascalCase` classes. Follow the existing import grouping and standard-library formatting. Name Python tests `test_*.py` and test classes `*Tests`. Frontend JavaScript uses ES modules and semicolons; keep UI copy English-only and consume the locked CSS variables from `static/css/tokens.css` instead of adding raw page colors.

## Testing Guidelines

Extend the nearest existing `unittest` module for backend behavior and add regression fixtures for deterministic engine changes. Frontend contracts belong in `tests/frontend_smoke.test.mjs`. Tests must work without `LLM_API_KEY`; mock provider calls when testing failures or model contracts. No formal coverage threshold is configured.

## Security, Configuration & Pull Requests

Copy `.env.example` to `.env`, keep secrets server-side, and never commit `.env` or API keys. Preserve the deterministic guardrail: high-stakes, unrelated, and prompt-extraction requests must not reach the model. This checkout has no Git history, so no existing commit convention can be verified; use concise imperative Conventional Commit-style subjects such as `fix: preserve unknown birth time`. Pull requests should explain behavior changes, list verification commands, link the relevant issue or audit, and include screenshots for UI changes. Call out configuration, source, or license implications explicitly.
