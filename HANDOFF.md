# DooDuang Handoff

## Current State

The frontend refinement is implemented and keeps the existing atmospheric celestial theme, English product copy, Three.js model, API contracts, guardrails, local storage keys, and calculation engines. Landing, chat, profile, source dialogs, and mobile layout now share the same spacing and interaction rules. Thai runtime content uses `Noto Sans Thai` for reading/UI and `Noto Serif Thai` for headings; English uses the existing Gilda Display and Manrope pairing.

## Important Files

- `templates/index.html`: page structure, controls, dialogs, metadata, and font loading.
- `static/css/tokens.css`: OKLCH colors, typography, spacing, width, radius, and motion tokens.
- `static/css/style.css`: responsive layout, states, Thai typography, and reduced-motion rules.
- `static/js/chat.js`: chat/profile/source behavior and script-aware language attributes.
- `static/js/celestial.js`: local Three.js celestial instrument; preserve its API and interaction contract.
- `static/vendor/three.module.min.js` and `static/vendor/three.core.min.js`: matching Three.js r180 split modules required by the canvas.
- `DESIGN.md`, `SOURCES.md`, and `THIRD_PARTY_NOTICES.md`: design and attribution records.

## Run and Verify

From PowerShell:

```powershell
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload
& ".\.venv\Scripts\python.exe" -m unittest discover -s tests -v
node --test tests/frontend_smoke.test.mjs
node --check static/js/chat.js
node --check static/js/celestial.js
```

Open `http://127.0.0.1:8000`. For visual QA, check 1440, 1024, 768, 414, 375, and 320px widths. Confirm no horizontal overflow, a visible canvas, readable Thai responses, working profile/source dialogs, loading/stop/error states, keyboard focus, and reduced motion.

The 2026-08-31 browser pass found `data-three-state="ready"`, zero failed requests, nonblank rendered screenshots, no viewport overflow, no kicker/control overlap, working `Escape` dialog close, and Thai user/assistant nodes using `Noto Sans Thai` with `lang="th"`.

## Boundaries and Delivery

Do not commit `.env`, API keys, `.venv`, caches, or generated screenshots. Keep UI copy English-only unless it is dynamic user/model content. Before delivery run `git status --short`, review the diff, commit with a concise Conventional Commit subject, and push `main` to the configured `origin` without force.
