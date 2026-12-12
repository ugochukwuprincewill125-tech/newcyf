# Setup & Deployment Guide — CYF AVMCC

## 1. Production Stack (Django + DRF + Supabase PostgreSQL + React/Vite)

The backend owns all business logic and talks to **Supabase (hosted PostgreSQL)**.
The frontend must never connect to Supabase directly with client keys; it calls
only Django under `/api/v1/*` so member contact privacy, testimony moderation,
pastoral follow-up RBAC, QR attendance validation, and server-side game scoring
stay enforced on the server.

### 1.1 Create the Supabase database

1. Sign in at <https://supabase.com> and create a new project.
2. Open **Project Settings -> Database -> Connection string** and select
   **Transaction Pooler** (port `6543`).
3. Copy the URI, which looks like:
   ```env
   postgresql://postgres.<PROJECT_REF>:<DB_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres?sslmode=require
   ```
4. (Optional) Create a Storage bucket and S3 access keys under
   **Storage -> S3 access** if you want media uploads hosted by Supabase.

### 1.2 Backend Setup (`backend/`)

**Windows PowerShell**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
# Edit .env and paste your Supabase DATABASE_URL (Transaction Pooler URI)
python manage.py makemigrations
python manage.py migrate
python manage.py seed_cyf
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

**macOS / Linux**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
# Edit .env and paste your Supabase DATABASE_URL (Transaction Pooler URI)
python manage.py makemigrations
python manage.py migrate
python manage.py seed_cyf
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

Key environment variables in `backend/.env`:
```env
DJANGO_SECRET_KEY=replace-with-strong-random-key
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com
# On Render, RENDER_EXTERNAL_HOSTNAME is added automatically.
DATABASE_URL=postgresql://postgres.<PROJECT_REF>:<DB_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres?sslmode=require
USE_SUPABASE_POOLER=True
DB_SSLMODE=require
CORS_ALLOWED_ORIGINS=http://localhost:5173,https://your-domain.com

# Optional Supabase Storage (leave blank for local MEDIA_ROOT)
SUPABASE_S3_ENDPOINT_URL=
SUPABASE_STORAGE_BUCKET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_REGION_NAME=us-east-1
```

Notes:
- The Transaction Pooler (port `6543`) requires `CONN_MAX_AGE=0` and
  `DISABLE_SERVER_SIDE_CURSORS=True`; the backend sets these automatically when
  `USE_SUPABASE_POOLER=True` or the URL port is `6543`.
- SSL is enforced for Supabase/non-local hosts via `DB_SSLMODE` (`require`).
- `seed_cyf` is idempotent: it seeds the four official families, default service
  types, and a `CurrentChaplain` placeholder. It never creates admin passwords.
- `python manage.py makemigrations` / `migrate` / `seed_cyf` / `createsuperuser`
  are safe to run repeatedly.

### 1.3 Frontend Setup (`frontend/`)
1. Copy `frontend/.env.example` to `frontend/.env` with `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`.
2. Install dependencies and start Vite:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. For production build: `npm run build`.

---

## 2. AI Studio Sandbox Preview Mode
Inside the AI Studio container, `pip`, `django`, and `postgresql` are not installed in the OS image, and port `3000` runs Node.js. Therefore:
- The complete Django + DRF + PostgreSQL source lives in `backend/`.
- Root `server.ts` provides a relational `node:sqlite` preview bridge serving `/api/v1/*` alongside Vite middleware on port `3000` so every form, permission check, QR check-in, and Bible game operates live in preview.
- On first startup, open `/login` and use **First-Run Admin Setup** (optionally protected by `ADMIN_PASSCODE` environment secret) to claim the initial `super_admin` account.
