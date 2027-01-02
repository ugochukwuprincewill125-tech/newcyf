import React, { Suspense, lazy } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { PublicLayout } from './layouts/PublicLayout';
import { ProtectedRoute, AdminRoute, AdminOnlyRoute } from './routes/ProtectedRoute';

// Eager landing page for fastest initial paint on `/`
import { HomePage } from './pages/public/HomePage';

// Lazy-loaded layouts (only fetched when navigating to member/admin portals)
const DashboardLayout = lazy(() =>
  import('./layouts/DashboardLayout').then((m) => ({ default: m.DashboardLayout }))
);
const AdminLayout = lazy(() =>
  import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

// Public Pages
const AboutPage = lazy(() => import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })));
const ChaplainPage = lazy(() => import('./pages/public/ChaplainPage').then((m) => ({ default: m.ChaplainPage })));
const MemoriesPage = lazy(() => import('./pages/public/MemoriesPage').then((m) => ({ default: m.MemoriesPage })));
const AnnouncementsPage = lazy(() =>
  import('./pages/public/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage }))
);
const ContactPage = lazy(() => import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage })));
const FamiliesPage = lazy(() => import('./pages/families/FamiliesPage').then((m) => ({ default: m.FamiliesPage })));
const FamilyDetailPage = lazy(() =>
  import('./pages/families/FamilyDetailPage').then((m) => ({ default: m.FamilyDetailPage }))
);
const EventsPage = lazy(() => import('./pages/events/EventsPage').then((m) => ({ default: m.EventsPage })));
const EventDetailPage = lazy(() =>
  import('./pages/events/EventDetailPage').then((m) => ({ default: m.EventDetailPage }))
);
const LeadershipArchivePage = lazy(() =>
  import('./pages/leadership/LeadershipArchivePage').then((m) => ({ default: m.LeadershipArchivePage }))
);
const ResourcesPage = lazy(() => import('./pages/resources/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
const SermonsPage = lazy(() => import('./pages/resources/SermonsPage').then((m) => ({ default: m.SermonsPage })));

// Auth Pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

// Member Portal Pages
const MemberDashboardPage = lazy(() =>
  import('./pages/member/MemberDashboardPage').then((m) => ({ default: m.MemberDashboardPage }))
);
const ProfilePage = lazy(() => import('./pages/member/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const DirectoryPage = lazy(() => import('./pages/member/DirectoryPage').then((m) => ({ default: m.DirectoryPage })));
const AttendancePage = lazy(() => import('./pages/member/AttendancePage').then((m) => ({ default: m.AttendancePage })));
const SpiritualGrowthPage = lazy(() =>
  import('./pages/member/SpiritualGrowthPage').then((m) => ({ default: m.SpiritualGrowthPage }))
);
const PrayersTestimoniesPage = lazy(() =>
  import('./pages/member/PrayersTestimoniesPage').then((m) => ({ default: m.PrayersTestimoniesPage }))
);
const CelebrationsPage = lazy(() =>
  import('./pages/member/CelebrationsPage').then((m) => ({ default: m.CelebrationsPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/member/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const GamesHubPage = lazy(() => import('./pages/games/GamesHubPage').then((m) => ({ default: m.GamesHubPage })));

// Admin Console
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminAttendancePage = lazy(() =>
  import('./pages/admin/AdminAttendancePage').then((m) => ({ default: m.AdminAttendancePage }))
);
const AdminMembersPage = lazy(() =>
  import('./pages/admin/AdminMembersPage').then((m) => ({ default: m.AdminMembersPage }))
);
const AdminFamiliesPage = lazy(() =>
  import('./pages/admin/AdminFamiliesPage').then((m) => ({ default: m.AdminFamiliesPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminPrayersPage = lazy(() =>
  import('./pages/admin/AdminPrayersPage').then((m) => ({ default: m.AdminPrayersPage }))
);
const AdminTestimoniesPage = lazy(() =>
  import('./pages/admin/AdminTestimoniesPage').then((m) => ({ default: m.AdminTestimoniesPage }))
);
const AdminPastoralFollowUpPage = lazy(() =>
  import('./pages/admin/AdminPastoralFollowUpPage').then((m) => ({ default: m.AdminPastoralFollowUpPage }))
);
const AdminImagesPage = lazy(() =>
  import('./pages/admin/AdminImagesPage').then((m) => ({ default: m.AdminImagesPage }))
);
const AdminEventsPage = lazy(() =>
  import('./pages/admin/AdminEventsPage').then((m) => ({ default: m.AdminEventsPage }))
);
const AdminAnnouncementsPage = lazy(() =>
  import('./pages/admin/AdminAnnouncementsPage').then((m) => ({ default: m.AdminAnnouncementsPage }))
);
const AdminSermonsPage = lazy(() =>
  import('./pages/admin/AdminSermonsPage').then((m) => ({ default: m.AdminSermonsPage }))
);
const AdminResourcesPage = lazy(() =>
  import('./pages/admin/AdminResourcesPage').then((m) => ({ default: m.AdminResourcesPage }))
);
const AdminDailyMannaPage = lazy(() =>
  import('./pages/admin/AdminDailyMannaPage').then((m) => ({ default: m.AdminDailyMannaPage }))
);
const AdminBiblePlansPage = lazy(() =>
  import('./pages/admin/AdminBiblePlansPage').then((m) => ({ default: m.AdminBiblePlansPage }))
);
const AdminLeadershipPage = lazy(() =>
  import('./pages/admin/AdminLeadershipPage').then((m) => ({ default: m.AdminLeadershipPage }))
);
const AdminGalleryPage = lazy(() =>
  import('./pages/admin/AdminGalleryPage').then((m) => ({ default: m.AdminGalleryPage }))
);
const AdminNotificationsPage = lazy(() =>
  import('./pages/admin/AdminNotificationsPage').then((m) => ({ default: m.AdminNotificationsPage }))
);
const AdminContactMessagesPage = lazy(() =>
  import('./pages/admin/AdminContactMessagesPage').then((m) => ({ default: m.AdminContactMessagesPage }))
);
const AdminGamesPage = lazy(() => import('./pages/admin/AdminGamesPage').then((m) => ({ default: m.AdminGamesPage })));
const AdminSiteSettingsPage = lazy(() =>
  import('./pages/admin/AdminSiteSettingsPage').then((m) => ({ default: m.AdminSiteSettingsPage }))
);
const AdminPrayerPointsPage = lazy(() =>
  import('./pages/admin/AdminPrayerPointsPage').then((m) => ({ default: m.AdminPrayerPointsPage }))
);
const AdminAchievementsPage = lazy(() =>
  import('./pages/admin/AdminAchievementsPage').then((m) => ({ default: m.AdminAchievementsPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      className="min-h-[50vh] w-full flex items-center justify-center bg-white"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="h-9 w-9 rounded-full border-3 border-[var(--color-line-blue)] border-t-[var(--color-primary)] animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/chaplain" element={<ChaplainPage />} />
              <Route path="/families" element={<FamiliesPage />} />
              <Route path="/families/:slug" element={<FamilyDetailPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:slug" element={<EventDetailPage />} />
              <Route path="/leadership" element={<LeadershipArchivePage />} />
              <Route path="/memories" element={<MemoriesPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/sermons" element={<SermonsPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Route>

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Authenticated Member Portal */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<MemberDashboardPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="directory" element={<DirectoryPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="spiritual" element={<SpiritualGrowthPage />} />
                <Route path="games" element={<GamesHubPage />} />
                <Route path="prayers-testimonies" element={<PrayersTestimoniesPage />} />
                <Route path="celebrations" element={<CelebrationsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>
            </Route>

            {/* Admin Console */}
            <Route element={<AdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/dashboard/admin/events" element={<AdminEventsPage />} />
                <Route path="/dashboard/admin/announcements" element={<AdminAnnouncementsPage />} />
                <Route path="/dashboard/admin/sermons" element={<AdminSermonsPage />} />
                <Route path="/dashboard/admin/resources" element={<AdminResourcesPage />} />
                <Route path="/dashboard/admin/daily-manna" element={<AdminDailyMannaPage />} />
                <Route path="/dashboard/admin/bible-plans" element={<AdminBiblePlansPage />} />
                <Route path="/dashboard/admin/leadership" element={<AdminLeadershipPage />} />
                <Route path="/dashboard/admin/gallery" element={<AdminGalleryPage />} />
                <Route path="/dashboard/admin/games" element={<AdminGamesPage />} />
                <Route path="/dashboard/admin/prayer-points" element={<AdminPrayerPointsPage />} />
                <Route path="/dashboard/admin/achievements" element={<AdminAchievementsPage />} />
                <Route element={<AdminOnlyRoute />}>
                  <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
                  <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
                  <Route path="/dashboard/admin/members" element={<AdminMembersPage />} />
                  <Route path="/dashboard/admin/families" element={<AdminFamiliesPage />} />
                  <Route path="/dashboard/admin/audit-logs" element={<AdminAuditLogsPage />} />
                  <Route path="/dashboard/admin/notifications" element={<AdminNotificationsPage />} />
                  <Route path="/dashboard/admin/contact-messages" element={<AdminContactMessagesPage />} />
                  <Route path="/dashboard/admin/site-settings" element={<AdminSiteSettingsPage />} />
                  <Route path="/dashboard/admin/attendance" element={<AdminAttendancePage />} />
                  <Route path="/dashboard/admin/prayers" element={<AdminPrayersPage />} />
                  <Route path="/dashboard/admin/testimonies" element={<AdminTestimoniesPage />} />
                  <Route path="/dashboard/admin/pastoral-follow-up" element={<AdminPastoralFollowUpPage />} />
                  <Route path="/dashboard/admin/images" element={<AdminImagesPage />} />
                </Route>
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </MotionConfig>
  );
}