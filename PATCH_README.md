# DooDuang Immersive Redesign Patch

This ZIP contains only files changed by the English interface, interactive Three.js scene, deterministic guardrail, knowledge-copy migration, tests, and audit documentation. Extract it over the existing DooDuang repository. Files that are not present in the patch are not removed.

## Apply on Windows PowerShell

Place `DooDuang-immersive-v2-patch.zip` beside the existing `DooDuang` directory, then run:

```powershell
$PatchZip = Join-Path $PWD "DooDuang-immersive-v2-patch.zip"
$PatchTemp = Join-Path $PWD "DooDuang-immersive-v2-patch"
$TargetRepo = Join-Path $PWD "DooDuang"

Expand-Archive -LiteralPath $PatchZip -DestinationPath $PatchTemp -Force
Copy-Item -Path (Join-Path $PatchTemp "DooDuang\*") -Destination $TargetRepo -Recurse -Force
Set-Location $TargetRepo
```

This procedure overwrites matching files. It does not delete unrelated files in the target repository.

## Inspect the patch

```powershell
git status --short
git diff -- templates/index.html static/css static/js app knowledge tests validation
```

## Install and test

Use an existing virtual environment if it already contains the project dependencies. For a new environment:

```powershell
py -3.12 -m venv .venv
& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
& ".\.venv\Scripts\python.exe" -m unittest discover -s tests -v
node --check static/js/chat.js
node --check static/js/celestial.js
node --test tests/frontend_smoke.test.mjs
```

## Run locally

```powershell
Copy-Item .env.example .env
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload
```

Open `http://127.0.0.1:8000` and verify:

1. Desktop at about 1440 px.
2. Mobile at 320, 375, 390, 414, and 768 px.
3. Drag, click, and arrow-key rotation of the celestial model.
4. Reduced-motion mode and the CSS fallback with WebGL disabled.
5. Profile creation with known and unknown birth time.
6. Relationship, career, money, and birth-chart prompts.
7. An unrelated question returning guided prompts without an LLM call.
8. A supported question with and without an OpenRouter key.
9. Streaming stop, provider error, new conversation, source register, and Reading evidence.

The automated audit record is [validation/UI_REDESIGN_AUDIT_V2.md](validation/UI_REDESIGN_AUDIT_V2.md). The final handoff record is [validation/FINAL_DELIVERY_REPORT.md](validation/FINAL_DELIVERY_REPORT.md).
