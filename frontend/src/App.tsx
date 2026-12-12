import React from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ProtectedRoute, AdminRoute } from './routes/ProtectedRoute';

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
import { PastoralFollowUpPage } from './pages/member/PastoralFollowUpPage';
import { GamesHubPage } from './pages/games/GamesHubPage';

// Admin Console
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { AdminMembersPage } from './pages/admin/AdminMembersPage';
import { AdminFamiliesPage } from './pages/admin/AdminFamiliesPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminPrayersPage } from './pages/admin/AdminPrayersPage';
import { AdminTestimoniesPage } from './pages/admin/AdminTestimoniesPage';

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

        {/* Pastoral Follow-Up (Pastoral Leaders & Admins Only) */}
        <Route element={<ProtectedRoute allowedRoles={['pastoral_leader', 'admin', 'super_admin']} />}>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route path="pastoral" element={<PastoralFollowUpPage />} />
          </Route>
        </Route>

        {/* Admin Console */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
            <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
            <Route path="/dashboard/admin/members" element={<AdminMembersPage />} />
            <Route path="/dashboard/admin/families" element={<AdminFamiliesPage />} />
            <Route path="/dashboard/admin/audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="/dashboard/admin/attendance" element={<AdminAttendancePage />} />
            <Route path="/dashboard/admin/prayers" element={<AdminPrayersPage />} />
            <Route path="/dashboard/admin/testimonies" element={<AdminTestimoniesPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </ErrorBoundary>
    </MotionConfig>
  );
}