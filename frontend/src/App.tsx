import React from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ProtectedRoute, AdminRoute, AdminOnlyRoute } from './routes/ProtectedRoute';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ChaplainPage } from './pages/public/ChaplainPage';
import { MemoriesPage } from './pages/public/MemoriesPage';
import { AnnouncementsPage } from './pages/public/AnnouncementsPage';
import { ContactPage } from './pages/public/ContactPage';
import { FamiliesPage } from './pages/families/FamiliesPage';
import { FamilyDetailPage } from './pages/families/FamilyDetailPage';
import { EventsPage } from './pages/events/EventsPage';
import { EventDetailPage } from './pages/events/EventDetailPage';
import { LeadershipArchivePage } from './pages/leadership/LeadershipArchivePage';
import { ResourcesPage } from './pages/resources/ResourcesPage';
import { SermonsPage } from './pages/resources/SermonsPage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

// Member Portal Pages
import { MemberDashboardPage } from './pages/member/MemberDashboardPage';
import { ProfilePage } from './pages/member/ProfilePage';
import { DirectoryPage } from './pages/member/DirectoryPage';
import { AttendancePage } from './pages/member/AttendancePage';
import { SpiritualGrowthPage } from './pages/member/SpiritualGrowthPage';
import { PrayersTestimoniesPage } from './pages/member/PrayersTestimoniesPage';
import { CelebrationsPage } from './pages/member/CelebrationsPage';
import { NotificationsPage } from './pages/member/NotificationsPage';
import { GamesHubPage } from './pages/games/GamesHubPage';

// Admin Console
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { AdminMembersPage } from './pages/admin/AdminMembersPage';
import { AdminFamiliesPage } from './pages/admin/AdminFamiliesPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminPrayersPage } from './pages/admin/AdminPrayersPage';
import { AdminTestimoniesPage } from './pages/admin/AdminTestimoniesPage';
import { AdminPastoralFollowUpPage } from './pages/admin/AdminPastoralFollowUpPage';
import { AdminImagesPage } from './pages/admin/AdminImagesPage';
import { AdminEventsPage } from './pages/admin/AdminEventsPage';
import { AdminAnnouncementsPage } from './pages/admin/AdminAnnouncementsPage';
import { AdminSermonsPage } from './pages/admin/AdminSermonsPage';
import { AdminResourcesPage } from './pages/admin/AdminResourcesPage';
import { AdminDailyMannaPage } from './pages/admin/AdminDailyMannaPage';
import { AdminBiblePlansPage } from './pages/admin/AdminBiblePlansPage';
import { AdminLeadershipPage } from './pages/admin/AdminLeadershipPage';
import { AdminGalleryPage } from './pages/admin/AdminGalleryPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { AdminContactMessagesPage } from './pages/admin/AdminContactMessagesPage';
import { AdminGamesPage } from './pages/admin/AdminGamesPage';
import { AdminSiteSettingsPage } from './pages/admin/AdminSiteSettingsPage';
import { AdminPrayerPointsPage } from './pages/admin/AdminPrayerPointsPage';
import { AdminAchievementsPage } from './pages/admin/AdminAchievementsPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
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
      </ErrorBoundary>
    </MotionConfig>
  );
}