# Project Structure — CYF AVMCC

All frontend code lives inside `frontend/`, all Python/Django backend code lives inside `backend/`, and shared documentation lives inside `documentation/`.

```text
CYF-AVMCC/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # MotionPrimitives, ImageWithFallback
│   │   │   ├── games/           # PuzzleBoard, WordSearchBoard
│   │   │   ├── layout/          # Footer
│   │   │   ├── navigation/      # Navbar
│   │   │   └── ui/              # Modal, StateViews (LoadingSkeleton, EmptyState, ErrorState)
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── layouts/             # PublicLayout, DashboardLayout
│   │   ├── pages/
│   │   │   ├── admin/           # AdminDashboardPage
│   │   │   ├── auth/            # LoginPage, RegisterPage
│   │   │   ├── events/          # EventsPage, EventDetailPage
│   │   │   ├── families/        # FamiliesPage, FamilyDetailPage
│   │   │   ├── games/           # GamesHubPage
│   │   │   ├── leadership/      # LeadershipArchivePage
│   │   │   ├── member/          # MemberDashboardPage, ProfilePage, DirectoryPage, AttendancePage,
│   │   │   │                    # SpiritualGrowthPage, PrayersTestimoniesPage, CelebrationsPage,
│   │   │   │                    # NotificationsPage, PastoralFollowUpPage
│   │   │   ├── public/          # HomePage, AboutPage, ChaplainPage, MemoriesPage,
│   │   │   │                    # AnnouncementsPage, ContactPage
│   │   │   └── resources/       # ResourcesPage, SermonsPage
│   │   ├── routes/              # ProtectedRoute
│   │   ├── services/            # api.ts (Axios), auth, member, family, attendance, event, game, content
│   │   ├── styles/              # index.css (Tailwind v4 theme & fonts)
│   │   ├── types/               # TypeScript domain interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/
│   ├── config/
│   │   ├── settings/            # base.py, development.py, production.py
│   │   ├── asgi.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── apps/
│   │   ├── accounts/            # Custom User, RBAC roles, approval, AuditLog, permissions, services
│   │   ├── announcements/       # Fellowship & family-targeted announcements
│   │   ├── attendance/          # ServiceType, AttendanceSession (expiring QR), AttendanceRecord
│   │   ├── daily_manna/         # DailyManna, BibleReadingPlan, BibleReadingDay, MemberReadingProgress
│   │   ├── dashboard/           # Member overview, Admin overview, Celebrations
│   │   ├── events/              # Event & EventRegistration
│   │   ├── families/            # Agape, God's Favor, Faith, Jesus family spaces & leaderboards
│   │   ├── games/               # PuzzleGame, PuzzleQuestion, WordSearchGame, WordSearchWord, GameResult
│   │   ├── leadership/          # CurrentChaplain (isolated) & HistoricalLeadershipRecord
│   │   ├── media_gallery/       # MediaAlbum & MediaItem
│   │   ├── members/             # MemberProfile, privacy-enforced directory serializer
│   │   ├── notifications/       # In-app notifications & NotificationPreference
│   │   ├── pastoral_followup/   # Private PastoralFollowUpRecord & PastoralActivityLog
│   │   ├── prayer_requests/     # PrayerRequest with private toggle & pastoral status
│   │   ├── resources/           # Bulletins, study materials & download counter
│   │   ├── sermons/             # Sermon archive with audio/video/scripture metadata
│   │   └── testimonies/         # Pending-by-default Testimonies & moderation workflow
│   ├── media/
│   ├── static/
│   ├── .env.example
│   ├── manage.py
│   └── requirements.txt
├── documentation/               # Architecture, schema, API, setup, user & admin guides
└── server.ts                    # AI Studio sandbox Vite + relational SQLite preview runtime bridge
```
