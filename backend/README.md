# RiskVision AI — Backend (FastAPI + Quantitative Engine + Supabase + OpenAI)

Standalone API server deployed on **Render** (`rootDir: backend`).

## Commands

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
pytest -v
```

## Health & Docs
- Health Check: `GET /health`
- Interactive OpenAPI Docs: `GET /docs`
