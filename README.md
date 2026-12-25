# Katalo — MVP Catalogue vers WhatsApp / Instagram DM

Stack : **FastAPI (Python)** + **SQLite / SQLAlchemy** (prêt pour PostgreSQL via `DATABASE_URL`) + **React / Vite (TypeScript)**.

## Lancer en local

### 1. Backend (FastAPI sur le port 8000)
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```
Documentation interactive Swagger : `http://localhost:8000/docs`

### 2. Frontend (Vite sur le port 5173)
```bash
cd frontend
npm run dev
```

## Comptes démo pré-remplis
- **Parfums (`Atelier Sillage`)** : `parfums@katalo.demo` / `demo1234` → `/s/atelier-sillage`
- **Pâtisserie (`Maison Noisette`)** : `patisserie@katalo.demo` / `demo1234` → `/s/maison-noisette`

## Lancer les tests API
```bash
cd backend
.venv/bin/pytest -v
```
