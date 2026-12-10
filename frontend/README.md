# CYF AVMCC Frontend (`frontend/`)

React 19 + TypeScript + Vite + Tailwind CSS v4 frontend application for **Christian Youth Fellowship — AVMCC**.

## Connecting to Django Backend

Copy `.env.example` to `.env`:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

Install dependencies and run locally:

```bash
npm install
npm run dev
```

*(Note: When running inside the AI Studio preview container on port 3000, the root `vite.config.ts` and `server.ts` serve `/frontend/src/main.tsx` directly alongside the `/api/v1/*` preview runtime bridge.)*
