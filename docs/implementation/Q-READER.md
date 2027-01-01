# Two ways to read

Both paths accept one optional question. It stays in the browser. Changing the subject, shuffling, picking and browsing the result do not request more readings. The final submit reserves the daily slot. The server receives the topic, minimal chart codes or four numeric positions and a request binding. A successful retry replays the stored draw.

## Reading experience

- Cards use one position per deck in Tarot, Lenormand, Oracle and Chinese symbolic order. The chooser shuffles all 78, 36, 12 and 12 positions independently. The Worker deals a secret permutation per guest, day, request and deck. Only Tarot can reverse. Keyboard arrows, Home, End, the range input, the full grid and automatic picks are alternatives to swiping. A selected card moves into the tray. Reduced motion skips that travel. Emblems are original illustrative motifs shared across related cards. They have no predictive role.
- A subject recommendation comes from the selected editorial item. Each card has its own role, meaning and sources. Choosing another card on the result changes the explanation in place. This is a four-position reading, with no model-generated claim that the cards independently agree.
- The birth report uses one profile for all available systems. Unknown time remains unknown. Tap a graph position, change the age or return to the current year. The PDF uses the current year. Its DooDuangEvidence metadata carries the graph comparison. The site uses bundled Sarabun. The PDF embeds TH Sarabun New.
- [GOV.UK date input](https://design-system.service.gov.uk/components/date-input/) and [WAI form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/) informed separate date fields and optional hints. [Nightarot](https://nightarot.com/en/draw-cards) informed the hand and landing slots. [Web animation guidance](https://web.dev/articles/animations-guide) informed transform-based movement.

## Observations from synthetic browser walkthroughs

These are design observations only. No third-party reading, art or calculation was imported.

| Site | Observed outcome | Design decision |
| --- | --- | --- |
| [Horasarts](https://horasarts.com/tarot) | Emperor after a shuffle and fan selection, divided into topics | Keep shuffling separate from spending a slot |
| [PickJa](https://www.pickja.com/fortune/tarot) | Upright Knight of Cups, short invitation theme and attribution | Give the reading first and make sources available |
| [Hoshitokoyomi](https://hoshitokoyomi.com/kantei) | Two possible Moon signs with time unknown | Explain missing input near the result |
| [Kazoeru](https://kazoeru.net/tarot/) | Reversed Page of Wands via automatic draw | Offer automatic completion |
| [BaziZiwei](https://baziziwei.com/) | Place required. Beijing and unknown time gave three pillars | Never invent a birth hour |
| [Versana](https://versana.shop/fr/tarot/tirage-gratuit) | Three positions without a question at 390 px | Let people skip the question |
| [EtheReal](https://www.ether-real.com/free.html) | Sun selected on the wheel. More text behind a switch | Put a plain-language explanation beside the chart |
| [Boonchuay](https://boonchuayhora.com/tools/lifegraph/) | Age bands shown. Recalculation uncertain | Label the selected age explicitly |
| [OpenDuang](https://openduang.com/lifegraph) and [Zodiacally](https://www.zodiacally.com/birth-chart/) | Graph or example interaction unconfirmed | Excluded from observed interaction claims |

## Local retrieval experiment

Run `node scripts/q-library.mjs` then `node scripts/q-eval.mjs`. The JSON contains 1,830 distinct units with provenance linked into 5,700 combinations across 95 subjects. The 190 questions include a direct and conversational version per subject. A 300-case primary subset uses 140 of those plus 160 boundary examples, including templated cases. The remaining 50 are supplementary. Ranking and aliases were tuned on these examples. This is development evidence.

| Retrieval on 190 cases | First | First five |
| --- | ---: | ---: |
| Browser after tuning | 184 | 189 |
| GTE multilingual base INT8 | 163 | 182 |
| BGE M3 INT8 | 154 | 182 |
| Qwen3 Embedding 0.6B INT8 | 113 | 143 |
| Qwen3 Embedding 4B Q4_K_M | 162 | 185 |
| Browser scores plus Qwen3 4B | 185 | 190 |

The exact single-topic decision passed 133 of 140 primary cases. Ambiguous 40/40, negated 40/40, multiple 30/30, outside 30/30 and sensitive 20/20 passed their programmed checks. These checks cannot establish exhaustive safety or Thai reading quality. The modest hybrid gain did not justify a model download for guests. Only the local browser index ships. Typhoon is restricted to a pinned editor using fixed synthetic questions and two notes with mandatory manual comparison. No visitor text or birth profile is sent to Typhoon.

For optional CPU replication, place tokenizer.json and onnx/model_int8.onnx as .local/{name}.json and .local/{name}.onnx. Use Python 3.12 with NumPy, ONNX Runtime and tokenizers 0.22.2. The q4 option uses .local/q4.gguf and the Windows CPU build of llama.cpp b13880 under .local/cpu. Run `python scripts/q-embed.py gte bge q06 q4` between the two Node commands. The SQLite file stores normalized subject vectors only. No model weights are distributed.

| Name | Hugging Face repository | Revision |
| --- | --- | --- |
| gte | onnx-community/gte-multilingual-base | 2edbf5e672aab465f9ed4c154a8b61791c082c69 |
| bge | Xenova/bge-m3 | 4de13258303883538bd53b696b452bf8099f0858 |
| q06 | onnx-community/Qwen3-Embedding-0.6B-ONNX | c25a394dd583836952667c12f008335071b3f43d |
| q4 | Qwen/Qwen3-Embedding-4B-GGUF | f4602530db1d980e16da9d7d3a70294cf5c190be |
