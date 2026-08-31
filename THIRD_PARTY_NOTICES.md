# Third-Party Notices

This project is a derived coursework implementation. This notice is informational and is not a substitute for legal advice.

## Coursework starter

Portions of the original FastAPI/OpenAI-compatible/SSE structure derive from:

- Project: `chacharin/chatbot-it-kmitl`
- Repository: https://github.com/chacharin/chatbot-it-kmitl
- Baseline commit: `b5dc31dff48293aec5ae76cc90292cba9ad50f1e`
- Copyright/license status: the inspected repository tree did not expose a `LICENSE` file

No MIT or other open-source license is asserted for the starter code. Obtain permission from the owner/instructor before reuse outside the intended coursework context.

## Runtime dependencies

Dependencies are installed from their official Python distributions; their source code is not copied into this repository.

| Package | Version constraint | License identified from upstream |
|---|---:|---|
| FastAPI | 0.141.1 | MIT |
| HTTPX | 0.28.1 | BSD-3-Clause |
| Jinja2 | 3.1.6 | BSD-3-Clause |
| pydantic-settings | 2.15.0 | MIT |
| python-dotenv | 1.2.2 | BSD-3-Clause |
| Uvicorn | 0.52.1 | BSD-3-Clause |
| pythaidate | 0.2.0 | MIT |
| lunar_python | 1.4.8 | MIT |
| Skyfield | 1.55 | MIT |
| jplephem | 2.24 | MIT |
| sgp4 | 2.27 | MIT |
| NumPy | `>=2.0,<3` | BSD-3-Clause |
| tzdata | `>=2025.2` | Apache-2.0 package; includes IANA time-zone data |

Transitive dependencies retain their own notices and licenses in their distributions. Re-run an SBOM/license scan before a commercial release or dependency upgrade.

## Bundled ephemeris data

`data/ephemeris/de421.bsp` is a JPL DE421 ephemeris data file included to make calculation and tests independent of runtime downloads.

- SHA-256: `a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc`
- Provenance: Skyfield upstream test asset at commit `a1e6e300be58dba98a11e63d8ed9c075ed44e655`
- Additional note: `data/ephemeris/README.md`

## Bundled Three.js modules

`static/vendor/three.module.min.js` and `static/vendor/three.core.min.js` contain the split Three.js r180 browser build from https://github.com/mrdoob/three.js.

- Copyright: 2010-2025 three.js authors
- License: MIT
- Upstream license: https://github.com/mrdoob/three.js/blob/r180/LICENSE

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Web fonts

The interface requests Gilda Display, Manrope, Noto Serif Thai, and Noto Sans Thai from Google Fonts at runtime. All four font families are published under the SIL Open Font License 1.1. Font files are not bundled in this repository; the CSS includes local fallback families for offline use.

- Gilda Display: https://fonts.google.com/specimen/Gilda+Display
- Manrope: https://fonts.google.com/specimen/Manrope
- Noto Serif Thai: https://fonts.google.com/specimen/Noto+Serif+Thai
- Noto Sans Thai: https://fonts.google.com/specimen/Noto+Sans+Thai
- SIL Open Font License 1.1: https://openfontlicense.org/

## References not redistributed

The user-provided astrology PDFs, `zhiji-bazi`, `stem-branch`, `tianji`, Swiss Ephemeris, Astro-Databank, Project Gutenberg texts, Chinese Text Project materials, `no-ai-slop`, and Hallmark are not copied into this repository. Their mention in `SOURCES.md` does not imply a license grant or endorsement.

## DooDuang original work

Original DooDuang application code, UI, SVG brand assets, structured rules, tests, and documentation were created for this handoff. No repository-wide `LICENSE` is added because doing so could incorrectly relicense portions derived from the unlicensed coursework starter.
