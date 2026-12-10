# Database Schema — CYF AVMCC

Designed for PostgreSQL via Django ORM (`backend/apps/*/models.py`) and mirrored cleanly for local preview verification in `server.ts`.

## Core Entities & Relationships

1. **`accounts.User` & `accounts.AuditLog`**
   - Custom `AbstractUser` keyed by `email` with `role` (`visitor`, `member`, `family_leader`, `pastoral_leader`, `admin`, `super_admin`), `is_approved`, and `is_email_verified`.
   - `AuditLog` stores `actor` FK, `action`, `target_model`, `target_id`, `metadata` JSON, and `created_at`.

2. **`families.Family`**
   - Seeded 4 official families: Agape (`#D97706`), God's Favor (`#DC2626`), Faith (`#15803D`), Jesus (`#1D4ED8`).
   - `leader` FK to `User`; `motto`, `description`, `banner_image`.

3. **`members.MemberProfile`**
   - `OneToOneField` to `User`; `family` FK to `Family`; `phone`, `bio`, `avatar_url`, `membership_status`, `department`, `points`.
   - Celebration privacy flags: `birthday`, `show_birthday_publicly`, `wedding_anniversary`, `show_anniversary_publicly`.

4. **`leadership.CurrentChaplain` & `leadership.HistoricalLeadershipRecord`**
   - Strictly separate tables so updating `CurrentChaplain` **never** overwrites or deletes historical records.

5. **`attendance.ServiceType`, `AttendanceSession`, `AttendanceRecord`**
   - `AttendanceSession` stores `qr_token`, `qr_expires_at`, and `is_active`.
   - `AttendanceRecord` enforces a `UNIQUE(session_id, member_id)` constraint preventing duplicate check-ins.

6. **`events.Event` & `EventRegistration`**
   - Optional `family` FK for family-specific events; `is_featured`, `start_at`, `end_at`, `venue`.
   - `EventRegistration` links `event` + `user` (or guest name/email).

7. **`announcements.Announcement`**
   - Optional `target_family` FK (`null` = all members); `publish_at`, `is_published`.

8. **`media_gallery.MediaAlbum` & `MediaItem`**
   - Organises Memories across Events, Retreats, Conferences, Worship, and Fellowship.

9. **`resources.Resource` & `sermons.Sermon`**
   - Resources support category filtering, inline preview text, and atomic `download_count`.
   - Sermons index speaker, date, scripture references, series, audio/video URLs, and duration.

10. **`daily_manna.DailyManna`, `BibleReadingPlan`, `BibleReadingDay`, `MemberReadingProgress`**
    - Unique `(user_id, reading_day_id)` tracking personal reading completion.

11. **`prayer_requests.PrayerRequest` & `testimonies.Testimony`**
    - `PrayerRequest` keeps `is_private=True` requests restricted to the author + pastoral/admin roles.
    - `Testimony.moderation_status` defaults strictly to `'pending'`; never published without admin approval.

12. **`pastoral_followup.PastoralFollowUpRecord` & `PastoralActivityLog`**
    - Strictly accessible only to `pastoral_leader`, `admin`, and `super_admin`.

13. **`games.PuzzleGame`, `PuzzleQuestion`, `WordSearchGame`, `WordSearchWord`, `GameResult`**
    - Answers (`PuzzleQuestion.answer`) and valid word lists are stored server-side. `GameResult.calculated_score` is computed strictly on the backend and added to `MemberProfile.points`.

14. **`notifications.Notification` & `NotificationPreference`**
    - Per-user notifications with `is_read` status and email opt-in flags.
