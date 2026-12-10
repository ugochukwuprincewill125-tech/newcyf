# REST API Documentation — CYF AVMCC (`/api/v1/`)

All authenticated endpoints accept either a JWT/session `Authorization: Bearer <token>` header or an `HttpOnly` session cookie.

## Authentication (`/api/v1/auth/`)
- `GET /auth/bootstrap-status/` — Returns `{ has_admin, passcode_configured }`.
- `POST /auth/bootstrap-admin/` — Claims initial `super_admin` account (locked once an admin exists unless `ADMIN_PASSCODE` matches).
- `POST /auth/register/` — Registers a new member and creates `MemberProfile`.
- `POST /auth/login/` — Authenticates user and returns `{ access, user }`.
- `POST /auth/logout/` — Clears session cookie.
- `GET /auth/me/` — Returns current authenticated user profile summary.
- `POST /auth/password-reset/` — Initiates password reset workflow.
- `GET /auth/users/` *(Admin)* — Lists users with roles, families, and approval states.
- `POST /auth/users/:id/assign-role/` *(Admin)* — Assigns RBAC role (`member`, `family_leader`, `pastoral_leader`, `admin`, `super_admin`).
- `POST /auth/users/:id/set-approval/` *(Admin)* — Approves or suspends a member account.
- `GET /auth/audit-logs/` *(Admin)* — Returns chronological administrative audit logs.

## Families & Members
- `GET /families/`, `GET /families/leaderboard/`, `GET /families/:slug/` — Public family spaces and standings; member rosters require authentication.
- `PATCH /families/:slug/` *(Admin)* — Update motto, description, or assigned leader.
- `POST /families/:slug/transfer-member/` *(Admin)* — Reassign a member's family.
- `GET /members/` *(Auth)* — Paginated, searchable directory. **Backend redacts `email` and `phone` (`null`) unless viewer is self, admin, or leader of that member's family.**
- `GET/PATCH /members/me/` *(Auth)* — View and update personal profile and celebration privacy flags.

## Leadership, Events, Announcements & Content
- `GET/PUT /leadership/current-chaplain/` — Public read, Admin write (isolated from historical archive).
- `GET/POST /leadership/archive/` & `DELETE /leadership/archive/:id/` — Historical leadership records.
- `GET/POST /events/`, `GET/DELETE /events/:slug/`, `POST /events/:slug/register/`
- `GET/POST /announcements/`, `DELETE /announcements/:id/`
- `GET /gallery/albums/`, `POST /gallery/items/`
- `GET/POST /resources/`, `POST /resources/:id/download/`, `GET /resources/:id/download-text`
- `GET/POST /sermons/`

## Attendance & QR System (`/api/v1/attendance/`)
- `GET /attendance/service-types/` *(Auth)*
- `GET/POST /attendance/sessions/` *(Leader/Admin to create)*
- `POST /attendance/sessions/:id/regenerate-qr/` *(Leader/Admin)*
- `POST /attendance/check-in/` *(Auth)* — Validates QR token existence, active status, expiration timestamp, and duplicate check-in (`409 Conflict`).
- `POST /attendance/sessions/:id/manual-mark/` *(Leader/Admin)*
- `GET /attendance/my-history/` *(Auth)*
- `GET /attendance/sessions/:id/records/` *(Leader/Admin)*

## Spiritual Growth, Prayers, Testimonies & Pastoral Care
- `GET/POST /spiritual/daily-manna/`
- `GET /spiritual/reading-plans/` & `POST /spiritual/reading-plans/toggle-day/` *(Auth)*
- `GET/POST /prayers/`, `PATCH /prayers/:id/` *(Pastoral/Admin)*
- `GET/POST /testimonies/`, `POST /testimonies/:id/moderate/` *(Admin)* — New submissions always start as `pending`.
- `GET/POST /pastoral/`, `PATCH /pastoral/:id/` *(Strictly `pastoral_leader`, `admin`, `super_admin`)*

## Games & Dashboards (`/api/v1/games/`, `/api/v1/dashboard/`)
- `GET/POST /games/puzzles/`, `POST /games/puzzles/:id/submit/` — Backend validates answers and computes score + speed bonus - hint penalty.
- `GET/POST /games/word-searches/`, `POST /games/word-searches/:id/submit/` — Backend verifies found words and awards verified points.
- `GET /games/leaderboard/` *(Auth)*
- `GET /dashboard/member/` *(Auth)*
- `GET /dashboard/admin-overview/` *(Admin)*
- `GET /dashboard/celebrations/` *(Auth, respects member opt-in privacy toggles)*
- `POST /contact/` — Public fellowship contact submission.
