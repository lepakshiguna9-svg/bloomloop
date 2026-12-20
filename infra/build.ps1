<#
.SYNOPSIS
  Assemble the Lambda bundle in infra/.build (no Docker needed).

  Contents: backend/api/app + the optimization engine + Linux (manylinux x86_64, CPython 3.12)
  wheels for runtime dependencies. boto3 is provided by the Lambda runtime and is skipped.

  Engine source, first match wins:
    1. <repo>/optimization        (after Member 1's branch is merged)
    2. backend/api/.engine/optimization  (local read-only copy, see backend/api/README.md)
#>
$ErrorActionPreference = "Stop"
$Infra = $PSScriptRoot
$Repo = Split-Path $Infra -Parent
$Api = Join-Path $Repo "backend\api"
$Out = Join-Path $Infra ".build"

if (Test-Path $Out) { Remove-Item -Recurse -Force $Out }
New-Item -ItemType Directory -Path $Out | Out-Null

# 1. Application code (no caches)
Copy-Item -Recurse (Join-Path $Api "app") (Join-Path $Out "app")
Get-ChildItem -Path $Out -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force

# 2. Optimization engine (Member 1) - copied, never modified
$EngineCandidates = @((Join-Path $Repo "optimization"), (Join-Path $Api ".engine\optimization"))
$Engine = $EngineCandidates | Where-Object { Test-Path (Join-Path $_ "solver.py") } | Select-Object -First 1
if (-not $Engine) { throw "Optimization engine not found. Merge feature/optimization-engine or create backend/api/.engine (see README)." }
Write-Host "Engine source: $Engine"
Copy-Item -Recurse $Engine (Join-Path $Out "optimization")
Get-ChildItem -Path (Join-Path $Out "optimization") -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force

# 3. Linux wheels for runtime deps (boto3/botocore come with the Lambda runtime)
$Req = Join-Path $Out "requirements.lambda.txt"
Get-Content (Join-Path $Api "requirements.txt") | Where-Object { $_ -notmatch "^\s*boto3" } | Set-Content $Req
$Python = Join-Path $Api ".venv\Scripts\python.exe"
if (-not (Test-Path $Python)) { $Python = "python" }
& $Python -m pip install --disable-pip-version-check --quiet `
    --platform manylinux2014_x86_64 --implementation cp --python-version 3.12 `
    --only-binary=:all: --target $Out -r $Req
if ($LASTEXITCODE -ne 0) { throw "pip install failed" }
Remove-Item $Req

$SizeMb = [math]::Round(((Get-ChildItem $Out -Recurse -File | Measure-Object Length -Sum).Sum / 1MB), 1)
Write-Host "Bundle ready: $Out ($SizeMb MB unzipped)"
