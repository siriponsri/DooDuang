# Source Register

Last reviewed: 2026-08-30 UTC

This register separates runtime calculation engines, local interpretation rules, interface dependencies, and reference-only material. A listed reference is not automatically part of the runtime or the knowledge base.

## P0 runtime calculations

| Source | Role | Version or evidence | License or rights | Implementation note |
|---|---|---|---|---|
| [pythaidate](https://github.com/hmmbug/pythaidate) | Thai calendar engine | `0.2.0`; inspected commit `f526c4d9d9ee2a854bf790aaf6d6ee6db90f3f25` | MIT (`LICENSE.txt`) | Gregorian to CsDate/PakDate, lunar phase, Chulasakarat, intercalation. It is not treated as a prediction engine. |
| [lunar_python](https://github.com/6tail/lunar-python) | Four Pillars engine | `1.4.8`; inspected commit `448f397c1695cadab3899bf460e0042cab7f0e66` | MIT | Pure Python EightChar API with repeatable upstream fixtures. |
| [Skyfield](https://github.com/skyfielders/python-skyfield) | Astronomical calculation | `1.55`; inspected commit `a1e6e300be58dba98a11e63d8ed9c075ed44e655` | MIT | Geocentric apparent ecliptic longitude of date for the Sun and Moon. |
| JPL DE421 BSP | Ephemeris data | SHA-256 `a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc` | JPL/US government data product | Bundled so requests and tests do not download ephemeris data. |
| DooDuang local JSON rules | Interpretation | `knowledge/schema/rule.schema.json` | Project-authored text | Conditions bind only to computed fields. Facts and traditional interpretation remain separate. |
| *Western Astrology*, Dr. Anil Kumar Porwal | Vocabulary reference | User-provided PDF, 22 pages | Rights not verified | Reference only. The PDF is not redistributed or copied verbatim. |

## Interface runtime

| Source | Role | Version | License | Implementation note |
|---|---|---:|---|---|
| [Three.js](https://github.com/mrdoob/three.js) | WebGL renderer | r180 | MIT, Copyright 2010-2025 three.js authors | `static/vendor/three.module.min.js` and its local `three.core.min.js` dependency are vendored locally. The scene geometry, texture, interaction, and fallback are project-authored. |
| [Gilda Display](https://fonts.google.com/specimen/Gilda+Display) | Display font | Google Fonts current web build | SIL Open Font License 1.1 | Loaded from Google Fonts at runtime with a serif fallback. |
| [Manrope](https://fonts.google.com/specimen/Manrope) | Body and UI font | Google Fonts current web build | SIL Open Font License 1.1 | Loaded from Google Fonts at runtime with local sans-serif fallbacks. |
| [Noto Serif Thai](https://fonts.google.com/specimen/Noto+Serif+Thai) | Thai display font | Google Fonts current web build | SIL Open Font License 1.1 | Applied to Thai headings and display text when the client marks content with `lang="th"`. |
| [Noto Sans Thai](https://fonts.google.com/specimen/Noto+Sans+Thai) | Thai body and UI font | Google Fonts current web build | SIL Open Font License 1.1 | Applied to Thai messages, inputs, labels, and supporting text for readable script rendering. |

## Chinese engine decision

P0 uses `lunar_python 1.4.8` because it has a stable pure-Python Four Pillars API and repeatable fixtures. This is an implementation decision, not a claim that one astrological system or library is more accurate.

Representative fixtures in `tests/test_chinese_engine.py`:

- 2005-12-23 08:37: `乙酉 戊子 辛巳 壬辰`
- 2022-08-28 01:50: `壬寅 戊申 癸丑 癸丑`
- 1988-02-15 23:30: `戊辰 甲寅 庚子 戊子`
- 1999-07-21 16:00: `己卯 辛未 甲戌 壬申`
- 1960-12-17 12:00: `庚子 戊子 己卯 庚午`

## Reference and cross-check only

| Source | Runtime use | License or rights finding | Decision |
|---|---:|---|---|
| [zhiji-bazi](https://github.com/AmsonntagChow/zhiji-bazi) | No | Apache-2.0 | TypeScript reference; no Node bridge added. |
| [stem-branch](https://github.com/h4x0r/stem-branch) | No | Apache-2.0 | TypeScript reference and cross-check; not bundled. |
| [tianji](https://github.com/Zijian-Ni/tianji) | Evaluated, not selected | MIT | Broader than the Four Pillars layer needed for P0. |
| [Swiss Ephemeris](https://www.astro.com/swisseph/swisseph.htm) | No | Dual-license and commercial conditions | Excluded to avoid license and convention ambiguity. |
| [Project Gutenberg I Ching #25501](https://www.gutenberg.org/ebooks/25501) | No | Edition and territory require review | I Ching is outside P0. |
| [Chinese Text Project Zi Wei reference](https://ctext.org/wiki.pl?if=en&res=979714) | No | Terms require review | Not scraped or shown as a product feature. |
| [Astro-Databank copyright](https://www.astro.com/astro-databank/Astro-Databank:Copyright) | No | Restrictive or conditional | Not scraped, copied, packaged, or used as a hidden corpus. |

## Design and copy audits

| Source | Use | Code copied? |
|---|---|---:|
| [petergyang/no-ai-slop](https://github.com/petergyang/no-ai-slop/tree/main/skills/no-ai-slop) | Copy audit: portability, direct verbs, filler, rhythm, formatting | No |
| [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | UI audit: structural variety, typography, tokens, interaction, responsive and slop gates | No |
| User-provided astrology landing screenshot | Visual reference: cinematic scale and clear entry point | No pixels, assets, or source copied |

The page does not claim endorsement by these projects. Their instructions were used as evaluation criteria only.

## User-provided PDFs

The supplied Western, Vedic, esoteric, medical, and Thai astrology PDFs were reviewed for scope. They are not bundled, OCR-ingested, quoted as hidden sources, or redistributed. Houses, Vedic astrology, medical astrology, and full Thai natal charts remain outside P0.

## Coursework source

| Source | Baseline | License finding |
|---|---|---|
| [chacharin/chatbot-it-kmitl](https://github.com/chacharin/chatbot-it-kmitl) | `b5dc31dff48293aec5ae76cc90292cba9ad50f1e` | No `LICENSE` file was exposed in the inspected tree. Attribution remains; no MIT claim is made. |

## Interpretation integrity

- Computed labels originate only from the three runtime engines.
- Local rules are labeled as traditional interpretation, not scientific evidence.
- `synthesis.agreements` requires the same structured theme from at least two engine-linked rules.
- Missing engines or inputs remain `unavailable` or `partial`.
- The policy router does not invent a chart and does not call the model for guided redirects.
