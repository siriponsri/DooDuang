# DooDuang feature and acceptance audit

The baseline is commit 44e9506, checked on 1 January 2027 in Bangkok. Production and staging both served this revision over HTTPS with a configured schedule. The independent source inspection covered the guest and administration paths. All acceptance claims below have a limited scope. The baseline predates the K5.6 deployment.

| Area | Baseline evidence | Gap and next acceptance test |
| --- | --- | --- |
| Guest | Panel builds a local chart and submits derived facts, topic and a request binding. Today and read use separate 1 and 5 counters. | Check concurrency, a real or controlled day change, interrupted requests and retention. A cookie has no guarantee of human uniqueness. |
| History | Main keeps up to six reports in the current tab. Remembering a profile separately stores it locally. | Offer explicit report persistence and deletion. Verify reload, privacy and no extra reservation. |
| Thai calculation | Thai engine 0.4.0, two base examples, intercalation, graph, natal positions, age periods. | The graph day setting changed the initial Maha Taksa ruler. Reproduced in boundary tests. Cover independent source cases and separate schools. |
| Chinese and Western | Five pillar examples and two Li Chun dates. Five Sun and Moon pairs checked against DE421 fixtures. | Test more transitions, time zones, ascendant, house and aspect conventions. Retain uncertainty for sampled dates. |
| Cards and symbols | 78 tarot, 36 Lenormand and two original sets of 12. Seven weekday hues and a symbolic digit calculation. | Original editorial readings have limited combination logic. Verify identity, order, orientation, custom credit and safe wording. |
| Text and sources | 5,700 compositions derived from 1,830 passages. Seven registered historical passages. Source checks cover IDs, size and uniqueness. | Check semantics, assumptions, rules used per conclusion and conflicting signals. The first available fact currently sets the suggested perspective. |
| Providers | Templates and optional bounded Granite choice. Owner-only Typhoon synthetic drafts. | Template instructions do not change the text. Check provider admission, failures and manual review. Never send personal material. |
| Admin | Saved draft, conditional rules, authorization, approval, testing, reauthentication, revision history and rollback. | A full draft pass allowed a different scoped candidate. Test the exact combination, stale changes and scope switches. Bundled library still read-only. |
| Web and PDF | Illustrated reader, keyboard and reduced-motion paths, interactive graph and card controls, local PDFKit with Thai fonts. | Review all states, zoom and physical devices separately. Inspect PDF pages, metadata and content after each report change. |
| Operations | D1 requests, limits, sessions, metrics and revisions, scheduled cleanup. | Verify actual deletion and restoration with isolated data. Record denominator, duration and error causes separately for live and synthetic checks. |

## Baseline receipts

Unit suite 116/116. Build succeeded with a large chunk warning. Lint succeeded with 52 warnings and 136 informational diagnostics. The canonical K5 composition digest matches the release register. A SHA and a declared cron schedule alone cannot prove authenticated operation, successful deletion or availability over time.

## Closed editorial use

The owner controls the review circle. Only the authorized API account owner can request a draft. An initial live call using the local workshop and synthetic notes returned a draft with both input sentences unchanged. No quality rating is inferred. The [provider terms](https://www.opentyphoon.ai/tac) require human review and restrict third-party access, training, dataset creation and competitive benchmarking. Keep raw drafts private. Internal application fixtures must be independently authored. Do not use API output to build those fixtures.

### K5.1 application checks

The workshop now uses 18 selected subjects with five general articles available to the editor. No personal question, editor draft, birth record or calculated chart enters a request to Typhoon. The editor sees whether a draft simply repeats the notes. Before using any draft, compare actors, conditions, units, timing, actions and negation against the two notes. The public workflow remains separate.

The offline regression in tests/draft-boundaries.test.ts applies 60 deliberately unsupported additions to 18 internal note pairs, producing 1,080 invalid inputs. It also checks each unchanged pair and three broken versions per pair. Thirteen subjects are in the main partition and five in a separate regression partition. The transformations are shared, and both partitions are visible to developers. These tests measure application filters only. They do not constitute a blind test, 1,080 different user scenarios, provider output or a human language rating.

Two further local live smoke requests with synthetic topics, one concerning a job change and one a reversible trial, preserved the two sentences verbatim. Combined with the earlier shared-goal check this shows connectivity to the selected model and no demonstrated improvement from rewriting. The calls did not use the deployed login path or test production latency.

## Optional reader copies

G08 adds an explicit save action. The notebook stores only a text selection and citations in this browser, including topic and derived interpretation. It excludes the question, birth profile, interactive chart, credentials and reading request. Text can still be personal. Other people using that browser profile can read it. Use individual or bulk deletion on the home page, or clear site data. These copies have no server backup or synchronization. Clearing the browser may remove them permanently. The interactive report remains in memory.

For local browser tests use a fresh qa-prefixed D1 directory with Wrangler migrations and scripts/admin.mjs local, then set DD_TEST_STORE to its basename for Playwright. Never combine this with deployment URL overrides. The dedicated fixture keeps previous rate limits and workflow edits out of the next run.

## Historical reading register

K5.2 retains seven K4 locators and adds sixteen distinct placements. The source is [จักรทีปนี, 2469 edition](https://th.wikisource.org/wiki/ไฟล์:จักรทีปนี_-_ปรมานุชิต_-_๒๔๖๙.pdf), catalogued with author and public domain basis. The [43-page scan](https://upload.wikimedia.org/wikipedia/commons/0/00/จักรทีปนี_-_ปรมานุชิต_-_๒๔๖๙.pdf#page=26) has SHA256 a24b29f00e6fece0dfc996afc52d8317c0f6564a4aeb1298f5b59400feca35aa. Reviewed directly from scans 26 through 31. Printed pages 18 through 23 contribute 4, 1, 5, 5, 7 and 1 items. Count paragraphs for each sign from the first one visible on that printed page. The older Scorpio identifiers are retained for compatibility. See historical in RIGHTS.json for each locator.

Scope is 23 of 96 possible single placements across these twelve signs and eight planets. A missing cell means no approved reading, including joint statements that cannot be applied to a single planet. This count excludes the modern advice. The historical section is a selective summary, not a transcription. For Moon in Aquarius only the education theme is used. Exclude medical, physical, prejudicial and ambiguous material. No scan, OCR text or external commentary ships. Only exact-time charts qualify. Modern calculation is an index, with no asserted historical equivalence or prediction. Advice is original work and carries a separate rule.

## Paired readings

K5.3 adds 28 original comparison rules in src/synthesis.ts. Each rule depends on two specific existing editorial entries from distinct methods. A comparison requires matching text and IDs and exact birth time. Tradeoffs precede agreement, then use source order and consume each system at most once. The remaining notes stay visible separately. These are editorial choices, with no implied statistical independence or historical authority. Card draws are not evidence for these pairs. A case without a rule receives no paired conclusion.

The report file keeps the selected entry in Keywords and the citation list in DooDuangEvidence in its information dictionary. It links to the original scan by page, without embedding external images or transmitting a report to a PDF service. Readers who follow a link open Wikimedia. Citations and the downloaded file can contain personal derived information.

Legacy local previews with a single citation remain readable and deletable. The reader preserves the old string, labels its origin and leaves storage unmodified. Only the structured format can be newly saved. No legacy preview was on the previous public release.

## Editorial imports and conflict checks

In the knowledge tab, search the book by placement, page or phrase and inspect both dependencies of a comparison. Bundled historical content and comparison rules are read-only. The transfer format DooDuang.rules.1 covers administrator-written rules, preserving the content edition and active revision at export. It excludes model settings, prompts, authentication and reader data. It can include author names and unpublished writing. Keep it private.

The editor validates the file locally, checks edition and schema, skips identical IDs with unchanged text and conditions, rejects conflicting IDs, and clears verification on newly imported rules. The preview is additive. The author must explicitly apply it to the draft, review rights and overlapping conditions, save, attest, test the entire configuration and reauthenticate to publish. The server enforces schema, authorization, rights receipt and release checks. IDs from an external file are untrusted. Condition overlap and exact duplicate text are flagged for review. Meaning and actual authorship still need a person. This tool cannot resolve contradictory meanings on its own. Restore a published configuration from its version history using the full scope.

## Reading voice

K5.4 replaces the 156 upright and reversed Tarot readings, 36 Lenormand readings and 24 original Oracle and Chinese symbolic readings. These are revisions of 216 existing texts. They add no cards or new historical sources. Rosters and draw logic are unchanged. Each interpretation is editorial. A card cannot establish what the reader has done, their workplace, family circumstances or feelings. The new texts use a condition where the subject is not known. Specific named examples, uniqueness and language filters are regression checks. These checks cannot measure comprehension or certify every meaning.

K5.5 adds an explicit symbolic interpretation before the action for each Tarot orientation and original symbolic card. Ship refers to expanded scope without assuming travel. Anchor conditions the advice on a change occurring. The deck names, ID order, illustration and selection probabilities did not change.

## Resilience checks

Run node scripts/restore-test.mjs on a Node runtime with node:sqlite. It uses synthetic data and the actual migrations to create a separate local snapshot, check expiry and cleanup, compare revision data and check relational integrity. A local restore does not prove a Cloudflare restore. Do not restore a live database merely to test this path. Run node scripts/release-race.mjs on a newly created local DD_TEST_STORE fixture at port 18763 with the initial active revision. Each pair of simultaneous saves, publishes and rollbacks must produce one success and one conflict. This test writes only to the disposable local fixture.

K5.6 leads with a direct conclusion, followed by advice. Breath and Transition leave the circumstances conditional. The rule importer accepts the unchanged DooDuang.rules.1 schema from K5.3 through K5.6, identifies the originating edition, rejects conflicts and drops approvals on imported items. Older and unknown formats are rejected. These changes replace existing readings and do not increase the number of items.

## K5.7 comparison coverage

K5.6 reached 318 out of 1,512 synthetic profiles. K5.7 adds 19 original readings that compare exactly identified Thai and Western Sun notes. There are 47 registered comparisons in total. Both Sun interpretations use the same birth information. The expanded web passage and PDF identify this common input. No vote or confidence score is inferred. Existing selection still prioritizes tradeoffs, uses each system at most once and suppresses comparisons for unknown or approximate birth times. A pair with unsupported indices has no default text. The new edition also accepts K5.6 editorial transfers as unverified drafts.

For reproducibility, number the months January 1901 to December 2026 from k=0. Use day 1 + (11k mod 28), hour (5k + year) mod 24, minute (31k + month) mod 60. For the interpretation audit, take each as exact local civil time, Chiang Mai, Asia/Bangkok, no dawn shift, no Yun, as of 2027-01-01. Retrieve the four system notes using the ordinary solar, day stem and life values for the general today topic. Compare by ID and text. This is a development sample used to find gaps and to recheck them.

1,496 profiles produced one pair and 16 produced two. All 23 historical placements appeared. 42 of 47 comparison rules appeared. The five unobserved rule suffixes were trial-keep, compare-sources, invite-new, boundaries and rest. The unit suite exercises each rule in isolation. A rule covered by a constructed pair may be rare, shadowed or unreachable in a real chart. This sample cannot establish reading quality, real user coverage or predictive validity. Each added passage is a new comparison, never a new historical teaching.

## Independent coordinate checks

The same calendar grid was used as Universal Time for a separate coordinate test. [Skyfield 1.55](https://rhodesmill.org/skyfield/planets.html) with bundled timescale data and [DE421](https://pypi.org/project/skyfield-data/) from skyfield-data 7.0.0, BSP SHA256 a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc. No ephemeris file is distributed here. The test values are numerical calculations. Geocentric apparent longitude in the [ecliptic frame of date](https://rhodesmill.org/skyfield/api-framelib.html), Sun, Moon, Mercury, Venus, Mars, then barycenters for Jupiter through Pluto. The ascendant uses the intersection of the WGS84 local horizon and ecliptic. Cross the geodetic zenith with the ecliptic normal, choose the vector pointing east and measure its longitude. Rotate by k mod 4 through latitude and longitude pairs (13.75, 100.50), (18.79, 98.98), (7.88, 98.39), (16.44, 102.84).

Two comparisons are retained. Treating the calendar inputs as Skyfield UTC gave no planetary sign differences, but 798 ascendants differed by more than 0.02 degrees. Two crossed sign boundaries on 1904-08-26 and 1917-07-23. This test does not establish historical civil-time accuracy. Matching the engine's Earth-rotation convention with [UT1](https://rhodesmill.org/skyfield/time.html) for the reference instead gave a maximum longitude difference of 0.005511 degrees rounded upwards and a maximum ascendant difference of 0.001465 degrees rounded upwards. All 16,632 comparisons in the latter test agreed on sign. No production calculation changed. tests/coordinates.test.ts includes 13 UT1 regression examples drawn from the largest residuals, both boundary cases and the final sample. The original UTC differences remain a limitation near sign boundaries. This test does not validate Thai calculations, astrology, houses or every possible time zone.

### K5.8 candidate selection and limits

When the birth time is exact, the reader checks the identifiers and wording of both notes in each registered comparison. It first looks for the most comparisons that bring out a tradeoff. Among tied sets, it chooses the one that covers the most systems without repeating any. If there is still a tie, it prefers comparisons that do not pair the two readings of the Sun. Remaining ties follow registration order. Every choice is a comparison of prompts. There is no vote or measure of predictive certainty.

The four supported systems allow at most two disjoint comparisons. An additional system would require revisiting this search and the test oracle. The existing guards still suppress these comparisons for approximate and unknown birth times.

In the same 1,512 synthetic date sample described above, 17 leading pair IDs changed. K5.8 reached 45 of 47 registered comparisons, up from 42. The two readings of the Sun appeared together in 1,379 cases, down from 1,396. Sixteen cases still showed two comparisons. The sampled positions never qualified for trial-keep. In four cases boundaries was eligible but a competing tradeoff took precedence. Every one of the 23 historical placements appeared. These results measure selection on a development sample. They do not establish language quality or predictive accuracy.

The exhaustive test in tests/synthesis.test.ts crosses 24 sampled solar tuples with all twelve life values and ten day stems. Some of the resulting 2,880 combinations may never occur in a chart. The test checks selection logic. The exact, approximate and missing-time date checks address a different question, whether evidence is withheld or attached to the right system.

The transfer reader accepts K5.3 through K5.8. Local checks used a synthetic rule and the actual export implementations from 973041a, ff3c0a2, efe78ad, 57994e8 and 3ca04b2. In each case the current importer preserved the edition, cleared approval on the new entry and rejected an ID collision with changed text. No private editor files were used.
