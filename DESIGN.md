# DooDuang Design System

This is the shared visual and interaction contract for the single-page DooDuang app. It preserves the atmospheric, cinematic observatory direction while making the landing, chat, profile, and source surfaces behave as one product.

## Register

- Surface: product-app with a public landing entry and an AI-chat task flow.
- Visual language: midnight celestial canvas, warm paper reading surface, amber action signal, coral policy/error signal.
- Signature: the project-authored, directly manipulable Three.js celestial instrument.
- Structure: asymmetric hero, visible calculation protocol, question composer, evidence ledger, then method explanation.

## Typography

- English display: Gilda Display, upright, weight 400.
- English body/UI: Manrope, weights 400/500/600/700.
- Thai display: Noto Serif Thai, weights 400/500/600.
- Thai body/UI: Noto Sans Thai, weights 400/500/600/700.
- Mono: IBM Plex Mono for source IDs and process metadata only.
- Thai text receives `lang="th"` and `.thai-content` at runtime; the English UI remains `lang="en"`.
- Body text targets at least 1rem with 1.7 line-height. Thai reading text uses 1.85 line-height and normal tracking.

## Layout and interaction

- Use the existing 4-point spacing tokens and named widths in `static/css/tokens.css`.
- Keep content measures between 65 and 75ch for reading surfaces.
- Keep the primary action visible and keyboard reachable. Preserve loading, stop, error, disabled, reduced-motion, and recovery states.
- The composer accepts Enter to send and Shift+Enter for a new line. High-confidence birth details typed in chat update the browser profile; incomplete dates always get a concrete recovery message.
- Do not use decorative scroll reveals, gradient text, glass surfaces, uniform feature-card grids, or pill-shaped prompt controls.
- Mobile targets are 320, 375, 414, and 768px with no horizontal overflow or overlapping text.

## Boundaries

Preserve the existing calculation engines, local storage keys, Three.js controls, and English-only static product copy. The chat API remains backward-compatible; the streaming contract may add a `profile` event. Hard safety routes stay deterministic, while safe general questions may reach the interpreter for a natural answer or redirect. New font sources must be recorded in `SOURCES.md` and `THIRD_PARTY_NOTICES.md`.
