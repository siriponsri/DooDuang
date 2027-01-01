# ดูดวง DooDuang

อ่านเพื่อความบันเทิงและทบทวนตัวเอง เลือก **ถามทีละเรื่อง** ได้วันละ 5 ครั้ง และ **ภาพรวม** วันละ 1 ครั้ง ใช้สลับกันได้ รีเซ็ตเที่ยงคืนไทย ไม่ต้องสมัครสมาชิก เปิดไพ่สามใบจากหน้าแรกได้โดยไม่กรอกวันเกิด ถ้าไม่ทราบเวลาให้เว้นไว้ ระบบจะอธิบายว่าคำนวณอะไรได้บ้าง เปิด “ที่มาและวิธีอ่าน” ใต้แต่ละส่วนเพื่อดูแหล่งอ้างอิง

วันเกิดและบันทึกคำถามอยู่ในเบราว์เซอร์ คำอ่านอิงหัวข้อที่เลือก หากเลือกบันทึกข้อมูลเกิดไว้ สามารถลบได้ในคู่มือ หลีกเลี่ยงการแชร์รายละเอียดผังส่วนตัว ตัวเลขและสีเป็นสัญลักษณ์ ไม่มีหลักฐานว่าทำนายผลสลาก สุขภาพ หรือการลงทุนได้

รายงานภาพรวมสร้าง PDF ในเบราว์เซอร์โดยใช้ TH Sarabun New มีกราฟชีวิตและตารางตามข้อมูลที่คำนวณได้ อ่านซ้ำในแท็บเดิมหรือดาวน์โหลดไฟล์โดยไม่ใช้สิทธิ์เพิ่ม โปรดเก็บไฟล์เป็นส่วนตัวเพราะมีข้อมูลที่อนุมานจากวันเกิด

คำอ่านรุ่น K3.0 ใช้เนื้อหาที่เรียบเรียงไว้ล่วงหน้า ประกอบกับผังและไพ่ที่คำนวณหรือเปิดได้จริง บททักษาแยกตามหัวข้อและดาวในแต่ละตำแหน่ง ดูเหตุผลได้ที่ “ทำไมจึงอ่านแบบนี้” ใช้ Typhoon เฉพาะการทดลองสำนวนกับข้อมูลสมมตินอกระบบใช้งานจริง

## Live service

[ดูดวง](https://dooduang-prod.srihangpiboon-siri.workers.dev/) · [Admin](https://dooduang-prod.srihangpiboon-siri.workers.dev/admin) · [Release health](https://dooduang-prod.srihangpiboon-siri.workers.dev/api/health)

The production links become available on promotion. Use the health response to confirm the active Git revision.

## Local development

Use Node 24 and npm on a private development machine. Run from the checkout root. Commands below initialize only local D1 and an ignored random synthetic fixture. Do not upload development files or pass real credentials to browser tests.

```sh
npm ci
npm run migrate
node scripts/admin.mjs local
npm run build
npm run dev -- --port 18763
```

Open http://127.0.0.1:18763/ and /admin. In another terminal run the following. Install the Playwright Chromium version if missing with PLAYWRIGHT_SKIP_BROWSER_GC=1. Rebuild static assets after UI edits. Integration runs exercise real rate limits, so use an isolated test store for repeated suites.

```sh
npm run lint
npm test
npm run e2e
node scripts/check.mjs
node scripts/rights-check.mjs
node scripts/states.mjs
node scripts/probe.mjs
npm audit --omit=dev
npm sbom --sbom-format=cyclonedx
```

## How it works

React/Vite computes charts in the browser. A same-origin Hono Worker checks daily eligibility, draws cards, pins revisions and runs typed steps. D1 stores minimal operational data and admin configuration. No KV dependency. Templates work without AI. Optional Workers AI can select one editorial angle. Facts, chart coordinates and citations never come from model prose.

See [operations and security](docs/implementation/OPERATIONS.md), [release checks](docs/implementation/RELEASE.md), [KM register](docs/implementation/KM-SOURCES.md), [item receipts](docs/implementation/RIGHTS.json) and [architecture](docs/implementation/DECISIONS.md). The public build includes /notices.txt. Original almanac, chart and card vectors are drawn in the source. No scanned card art, owner references or screenshot assets are served.

The old FastAPI/Vercel P0 is preserved in Git at 6d8f2a37b29e710e6822a10f18bc1c526c0fa106. Inspect with `git show 6d8f2a3:README.md`. No license was observed for the coursework starter [chacharin/chatbot-it-kmitl](https://github.com/chacharin/chatbot-it-kmitl/tree/b5dc31dff48293aec5ae76cc90292cba9ad50f1e). No grant for that material is implied. This independent implementation retains numerical regression cases, without reusing the legacy starter code, content or assets.
