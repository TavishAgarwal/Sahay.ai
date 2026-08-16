# Shared types

This package mirrors the wire-level shapes used by the TypeScript frontend and the Python FastAPI server. The TypeScript declarations live in `src/index.ts`; equivalent Pydantic models live in `src/models.py` so both applications can validate the same payload contract without introducing conversational logic.
