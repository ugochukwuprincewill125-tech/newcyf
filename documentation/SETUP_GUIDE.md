# Setup & Deployment Guide — CYF AVMCC

## 1. Production Stack (Django + DRF + PostgreSQL + React/Vite)

### Backend Setup (`backend/`)
1. Create a Python 3.11+ virtual environment and install dependencies:
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Configure environment variables (`backend/.env` copied from `backend/.env.example`):
   ```env
   DJANGO_SECRET_KEY=replace-with-strong-random-key
   DJANGO_DEBUG=False
   DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com
   DATABASE_URL=postgres://cyf_user:strong_password@127.0.0.1:5432/cyf_avmcc
   CORS_ALLOWED_ORIGINS=http://localhost:5173,https://your-domain.com
   ```
3. Run PostgreSQL migrations, seed initial families/service types, and run tests:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py test
   python manage.py runserver 0.0.0.0:8000
   ```

### Frontend Setup (`frontend/`)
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
