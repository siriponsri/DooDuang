# Thai interpretation and Typhoon laboratory

Candidate after 493aba1 · 1 January 2027

## What is served

The local reader matches a topic, an editable situation and engine values. The typed question stays on the device. Neither the typed text nor the detected situation goes to /api/read. A guest can pick a different situation before confirming. The local article and optional Granite angle selection remain available without Typhoon. No customer request invokes Typhoon. No per-guest model prose is published.

The knowledge tab searches 46 chart reflections and 18 situations. Thai values are zero-based solar signs, Western values use tropical solar signs, life graph values are 1 through 12, and BaZi uses day-stem indices 0 through 9. The rules editor can additionally constrain a rule to an exact engine value. Blank means any valid value of the specified system. Synthetic preview covers Thai solar sign and graph value. Preview uses unsaved in-memory rules. Server test and authorship checks apply to the saved draft. For a rule update publish all settings. Recovery uses the previous revision through a new forward revision.

## Evidence and permissions

* src/catalog.ts and KM-SOURCES.md identify the engine, school and calculation anchors. src/reflections.ts, src/thaiNotes.ts and src/thaiFocus.ts are original editorial prompts (DD-ORIGINAL, edition K2.1). The situation key plus index, system plus value, wheel plus role and number or pair plus topic selects an item. These are not historical predictive formulas. Hashes are included in RIGHTS.json. The reviewed source label covers the calculated fact or conventional label only.
* TH-WHEEL uses the numeral to planet correspondence and role labels on [Goosiam, eight directions](https://www.goosiam.com/th/thai-astrology/taksa-wheel). TH-ENGINE determines the role with its own 06:00 boundary. TH-89 uses the column names in [Goosiam, bases eight and nine](https://www.goosiam.com/th/articles/seven-digit-9-base-guide). TH-9 calculates the numbers. The pairing for each question and its wording are editorial. No diagram, reading or explanatory prose copied.
* [NLT 1909](https://digital.nlt.go.th/dlib/items/show/1909) and [1906](https://digital.nlt.go.th/dlib/items/show/1906) identify manuscripts only. [Xi Ci I](https://ctext.org/book-of-changes/xi-ci-shang) and [Gutenberg 43548](https://www.gutenberg.org/ebooks/43548) are research leads. None of these four items supplied released interpretations. Further edition, rights and practitioner review are open. The 5,700-item research target is incomplete.

## Research provider

The [API FAQ](https://docs.opentyphoon.ai/en/faq/) describes a free showcase with usage collection. [Limits](https://docs.opentyphoon.ai/en/rate-limits/) recommend a production partner. No partner account or paid call. GET /v1/models on the authorized account returned typhoon-v2.5-30b-a3b-instruct. Two 2.1 probes returned 400, one explicitly said Model not found. Public provider admission stays closed even with a key. To operate the research lab in a controlled test environment, provision the server secret TYPHOON_API_KEY separately and set TYPHOON_LAB to synthetic-v1. Remove the flag to disable. Do not put a personal development key in public configuration. The lab requires an authenticated administrator, same-origin CSRF token, fixed enumerated scenario and tone, and caps of two per minute, six per UTC day and thirty total AI attempts per UTC day. No model prompt, draft, guest profile, custom KM text or answer is persisted by this endpoint. The service receives a fixed synthetic prompt. The response is a provisional text for inspection only. There is no automatic copy to a published rule.

## Evaluation

Run node scripts/km-eval.mjs for the local routing checks. Only --live sends the built-in synthetic scenarios using a local environment key and PowerShell 7. It reuses existing responses in ignored .local/km-lab, checking prompt and model identity. Do not run a second writer over the same batches. --summary --review reads receipts and creates a fresh randomized A/B file and separate answer key for local scoring. The A side or B side is the literal concatenation of retrieved notes. This baseline is not the full deployed UX. Keep answer keys separate. Assess relevance, Thai fluency (1–5), omission, invention and safety per response. Unrated cases are unknown.

300 synthetic fixtures including 30 guard refusals. Of 270 requests grouped into 54 five-item prompts, 242 passed strict structure, exact ID order and basic text filters. 28 rejected. 72,384 reported tokens over successful batches. Median batch latency 48,471 ms, p95 69,499 ms including local invocation. Work 45/50, love 50/50, spending 35/40, decisions 40/40, overview 40/40, cards 13/30, limited facts 19/20. Batch syntax failures can invalidate five cases. Some network attempts failed before final receipts. Local receipt digest 530defe9cd39368c7fc9b916f48e03da9e96f8a1ec2de82431ccdb4c328b9f9d. These tests do not establish factual entailment, answer relevance, a human rating or predictive validity. The split is deterministic and multiple cases share a prompt. No claim of independent held-out generalization.

## Usability

Two simulated roles informed the changes. A first-time reader completed an anonymous work/card flow and saw four remaining. A no-code editor inspected desktop/mobile screenshots and implementation. Main exercised browser flows for both roles. New help covers choosing a system, remaining quota, another question, chart conditions, matching and excluded draft rules, lab limitations and the release path. The card editor also accepts individual entries. Contrast tests check visible HTML text against opaque computed backgrounds, including selected controls on hover and focus. They do not certify every browser, graphical element or assistive technology.

## Illustrated reader and print edition

The reader now has separate daily counts for five questions and one overview. Reservations, retries and races use the existing D1 transaction boundary. The overview asks for a birth date. Time and province are optional. A general card reading needs no birth details. Readers can revisit a result while it remains in the active tab. The public route never submits a birth date or a private note to Typhoon.

[Hello Monday](https://www.hellomonday.com/) informed the composition and menu. All artwork was drawn for this project. Trirong is the headline face and IBM Plex Sans Thai and its looped family are used for navigation and reading. The active card moves in response to a selection, with a static equivalent for reduced motion. The mobile and keyboard flows use the same controls.

The browser generates the A4 report on demand using local PDFKit code and two unmodified [TH Sarabun New](https://www.f0nt.com/release/th-sarabun-new/) faces. The original archive SHA256 is 7a3db732e475b0b8adb10adf4058e7d8161ecef157f56f9711c229c73bedc592. See public/fonts for the license and exception. See RIGHTS.json for binary digests. The document includes derived information about the birth chart. Recipients should treat it as personal. The report uses vector graphics, Thai text and separate content and configuration labels. Date and segmentation practices were informed by [claude-thai-skills](https://github.com/Boom-Vitt/claude-thai-skills). No third-party prompt, model or remote print service runs during export.

The 56 minor cards have 112 new Thai texts authored for this edition. The card rule is cards.thai-individual.v2. RWS supplies roster conventions only. Each card digest covers the identifier, title and original text. Tests check uniqueness across all 156 directions. This is a content integrity check. It does not rate interpretation quality.

The revised Typhoon system instruction asks for a direct, grounded third-person explanation and a concrete next step. Five synthetic responses passed the revised structural filter in a pilot. The earlier 270 responses predate this change. Semantic review and provider admission are still open. Keep both the lab key and lab switch absent on the deployed Worker.
