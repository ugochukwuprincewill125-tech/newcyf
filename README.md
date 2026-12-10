# CYF AVMCC — Digital Fellowship Platform

**Official Slogan:** *"GOD IS WORKING. IN US, WITH US AND THROUGH US."*

A full-stack community platform for **Christian Youth Fellowship — AVMCC (CYF AVMCC)** featuring a public editorial website, family spaces (Agape, God's Favor, Faith, Jesus), QR-validated service attendance, spiritual growth tools (Daily Manna & Bible Reading Plans), server-scored interactive Bible games (Scripture Puzzle & Word Search), private pastoral care, and a comprehensive administration console.

## Architecture & Environment Note

- **`frontend/`**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Framer Motion (`motion`), GSAP, and Lucide React.
- **`backend/`**: Complete Python, Django 5, Django REST Framework, PostgreSQL, and SimpleJWT architecture organized across 17 domain applications under `backend/apps/`.
- **`documentation/`**: Architecture, database schema, REST API reference, setup guide, member guide, and administrator guide.

### Sandbox Preview Environment Limitation
`pip`, `django`, and `postgresql` are not pre-installed in the AI Studio Linux preview container, and the container manages a Node.js preview server on port `3000`. Rather than replacing Django or PostgreSQL, the full Django + DRF + PostgreSQL codebase resides cleanly inside `backend/`, while `server.ts` serves the Vite application alongside a relational `node:sqlite` preview runtime API adapter at `/api/v1/*` so every feature, permission check, QR check-in, and game works live in preview. For full production deployment using Django + PostgreSQL, follow `documentation/SETUP_GUIDE.md`.

## First-Run Administrator Claim
No hardcoded administrator passwords are seeded. On first launch, open `/login` and expand **First-Run Admin Setup** (or set `ADMIN_PASSCODE` in environment secrets) to claim the initial `super_admin` account.
