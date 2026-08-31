# Windows PowerShell Local Handoff

These commands do not require Administrator access or virtual-environment activation.

## 1. Apply the overlay patch

Place `DooDuang-immersive-v2-patch.zip` beside the existing `DooDuang` directory, then open PowerShell in that parent directory:

```powershell
$PatchZip = Join-Path $PWD "DooDuang-immersive-v2-patch.zip"
$PatchTemp = Join-Path $PWD "DooDuang-immersive-v2-patch"
$TargetRepo = Join-Path $PWD "DooDuang"

Expand-Archive -LiteralPath $PatchZip -DestinationPath $PatchTemp -Force
Copy-Item -Path (Join-Path $PatchTemp "DooDuang\*") -Destination $TargetRepo -Recurse -Force
Set-Location $TargetRepo
```

The archive overwrites matching paths and does not remove unrelated files.

## 2. Create the environment

```powershell
py -3.12 -m venv .venv
& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
```

If Python 3.12 is unavailable but Python 3.10 or newer is installed, use `py -m venv .venv`.

## 3. Create `.env`

```powershell
Copy-Item -LiteralPath ".env.example" -Destination ".env"
notepad .env
```

Set `LLM_API_KEY` to an OpenRouter key only on the local machine. Never commit `.env`. Health checks, profile calculation, source inspection, and deterministic guided routes work without the key; a supported model-backed question returns `llm_not_configured` until the key is set.

## 4. Run locally

```powershell
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`.

## 5. Run tests

Open another PowerShell window in the repository:

```powershell
& ".\.venv\Scripts\python.exe" -m unittest discover -s tests -v
node --check static/js/chat.js
node --check static/js/celestial.js
node --test tests/frontend_smoke.test.mjs
```

Verify the bundled ephemeris:

```powershell
(Get-FileHash -Algorithm SHA256 ".\data\ephemeris\de421.bsp").Hash.ToLower()
```

Expected value:

```text
a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc
```

## 6. Prepare Git after the Terra High audit

Review the remote before pushing. Do not force-push over existing history.

```powershell
git init
git add .
git status
git commit -m "feat: build deterministic-first DooDuang P0"
git branch -M main
git remote add origin https://github.com/siriponsri/DooDuang.git
git ls-remote origin
git push -u origin main
```

If `git ls-remote origin` returns an existing branch or commit, stop and reconcile that history before pushing.
