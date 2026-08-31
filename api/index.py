"""Vercel serverless entrypoint for the shared FastAPI application."""

import sys
from pathlib import Path

# Make the repository root importable when Vercel executes this file from api/.
sys.path.append(str(Path(__file__).resolve().parent.parent))

from main import app  # noqa: E402

__all__ = ["app"]
