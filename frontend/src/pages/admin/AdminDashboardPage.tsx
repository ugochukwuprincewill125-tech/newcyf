import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  LayoutDashboard,
  Users,
  Shield,
  QrCode,
  Award,
  Calendar,
  BookOpen,
  HeartHandshake,
  Gamepad2,
  Home,
  RefreshCw,
  Trash2,
  Download,
  Plus,
  Check,
  X,
  Menu,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { familyService } from '../../services/family.service';
import { attendanceService } from '../../services/attendance.service';
import { contentService } from '../../services/content.service';
import { eventService } from '../../services/event.service';
import { gameService } from '../../services/game.service';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { PageTransition } from '../../components/common/MotionPrimitives';
import type {
  AnnouncementItem,
  AttendanceSession,
  CurrentChaplain,
  DailyMannaItem,
  EventItem,
  Family,
  HistoricalLeader,
  MediaAlbum,
  PrayerRequestItem,
  PuzzleGame,
  ResourceItem,
  SermonItem,
  TestimonyItem,
  UserRole,
  WordSearchGame,
} from '../../types';

type AdminTab =
  | 'overview'
  | 'members'
  | 'families'
  | 'attendance'
  | 'leadership'
  | 'events'
  | 'content'
  | 'prayers'
  | 'games';

interface AdminUserRow {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_approved: number;
  created_at: string;
  family_name: string | null;
  family_slug: string | null;
  membership_status: string | null;
  points: number;
}

interface AdminOverviewData {
  total_members: number;
  total_attendance_records: number;
  upcoming_events: number;
  total_announcements: number;
  total_game_plays: number;
  pending_testimonies: number;
  open_followups: number;
  family_distribution: Array<{
    name: string;
    slug: string;
    color_hex: string;
    member_count: number;
    attendance_count: number;
  }>;
  attendance_trend: Array<{
    title: string;
    session_date: string;
    attendees: number;
  }>;
}

interface AuditLogRow {
  id: number;
  actor_email: string | null;
  action: string;
  target_model: string;
  target_id: string;
  created_at: string;
}

const ROLES: UserRole[] = ['member', 'family_leader', 'pastoral_leader', 'admin', 'super_admin'];

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Core datasets
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [serviceTypes, setServiceTypes] = useState<Array<{ id: number; name: string }>>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);
  const [sessionQrDataUrl, setSessionQrDataUrl] = useState<string>('');
  const [sessionRecords, setSessionRecords] = useState<
    Array<{ id: number; member_name: string; family_name: string | null; method: string; checked_in_at: string }>
  >([]);
  const [chaplain, setChaplain] = useState<CurrentChaplain | null>(null);
  const [archive, setArchive] = useState<HistoricalLeader[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [albums, setAlbums] = useState<MediaAlbum[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [sermons, setSermons] = useState<SermonItem[]>([]);
  const [mannas, setMannas] = useState<DailyMannaItem[]>([]);
  const [prayers, setPrayers] = useState<PrayerRequestItem[]>([]);
  const [testimonies, setTestimonies] = useState<TestimonyItem[]>([]);
  const [puzzles, setPuzzles] = useState<PuzzleGame[]>([]);
  const [wordSearches, setWordSearches] = useState<WordSearchGame[]>([]);
  const [leaderboard, setLeaderboard] = useState<{
    individuals: Array<{ user_id: number; full_name: string; family_name: string; points: number; games_played: number }>;
    history: Array<{ id: number; member_name: string; game_title: string; calculated_score: number; created_at: string }>;
  }>({ individuals: [], history: [] });

  // Filters & local forms
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => Promise<void> } | null>(null);

  // Forms state
  const [newSession, setNewSession] = useState({
    title: '',
    service_type_id: 1,
    session_date: new Date().toISOString().slice(0, 10),
    expires_in_minutes: 90,
  });
  const [manualMemberId, setManualMemberId] = useState<number>(0);

  const [chaplainForm, setChaplainForm] = useState({
    full_name: '',
    official_title: '',
    introduction: '',
    biography: '',
    tenure_start: '',
  });
  const [newLeader, setNewLeader] = useState({
    full_name: '',
    office_role: 'president',
    office_title: '',
    years_of_service: '',
    tenure_start_year: 2024,
    tenure_end_year: '',
    description: '',
  });

  const [newEvent, setNewEvent] = useState({
    title: '',
    category: 'Fellowship',
    venue: '',
    start_at: '',
    end_at: '',
    description: '',
    family_id: '',
    is_featured: false,
  });

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    category: 'General',
    summary: '',
    body: '',
    target_family_id: '',
  });

  const [newMedia, setNewMedia] = useState({ album_id: 1, media_type: 'image', url: '', caption: '' });
  const [newResource, setNewResource] = useState({ title: '', category: 'bulletin', description: '', preview_text: '', file_url: '' });
  const [newSermon, setNewSermon] = useState({
    title: '',
    speaker: '',
    sermon_date: new Date().toISOString().slice(0, 10),
    scripture_references: '',
    series: '',
    description: '',
    duration_minutes: 40,
  });
  const [newManna, setNewManna] = useState({
    devotional_date: new Date().toISOString().slice(0, 10),
    title: '',
    scripture_reference: '',
    scripture_text: '',
    reflection: '',
    prayer_points: '',
    author: 'CYF AVMCC Devotional Team',
  });

  const [newPuzzle, setNewPuzzle] = useState({
    title: '',
    category_name: 'Scripture',
    difficulty: 'easy',
    time_limit_seconds: 180,
    points_per_question: 25,
    questionsText: 'Who led Israel across the Jordan River? | JOSHUA | Succeeded Moses | Joshua 1:9',
  });

  const [newWordSearch, setNewWordSearch] = useState({
    title: '',
    category_name: 'Bible Stories',
    difficulty: 'easy',
    grid_size: 10,
    allow_backward: false,
    time_limit_seconds: 240,
    points_per_word: 20,
    wordsText: 'GRACE | Unmerited favor\nFAITH | Trust in God\nAGAPE | Selfless love',
  });

  const [editingFamily, setEditingFamily] = useState<{ slug: string; name: string; motto: string; description: string; leader_id: string } | null>(
    null
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        ov,
        logs,
        uList,
        fams,
        sTypes,
        sess,
        chap,
        arch,
        evs,
        anns,
        albs,
        res,
        sers,
        man,
        prs,
        tests,
        puz,
        ws,
        lb,
      ] = await Promise.all([
        contentService.getAdminOverview(),
        authService.getAuditLogs(),
        authService.listUsers(),
        familyService.list(),
        attendanceService.listServiceTypes(),
        attendanceService.listSessions(),
        contentService.getCurrentChaplain(),
        contentService.listLeadershipArchive(),
        eventService.list(),
        eventService.listAnnouncements(),
        contentService.listGalleryAlbums(),
        contentService.listResources(),
        contentService.listSermons(),
        contentService.listDailyManna(),
        contentService.listPrayers(),
        contentService.listTestimonies(),
        gameService.listPuzzles(),
        gameService.listWordSearches(),
        gameService.leaderboard(),
      ]);
      setOverview(ov);
      setAuditLogs(logs);
      setUsers(uList);
      setFamilies(fams);
      setServiceTypes(sTypes);
      if (sTypes.length > 0) {
        setNewSession((prev) => ({ ...prev, service_type_id: prev.service_type_id || sTypes[0].id }));
      }
      setSessions(sess);
      if (sess.length > 0) {
        setSelectedSession((prev) => prev || sess[0]);
      }
      setChaplain(chap);
      if (chap) {
        setChaplainForm({
          full_name: chap.full_name,
          official_title: chap.official_title,
          introduction: chap.introduction,
          biography: chap.biography,
          tenure_start: chap.tenure_start,
        });
      }
      setArchive(arch);
      setEvents(evs);
      setAnnouncements(anns);
      setAlbums(albs);
      if (albs.length > 0) {
        setNewMedia((prev) => ({ ...prev, album_id: prev.album_id || albs[0].id }));
      }
      setResources(res);
      setSermons(sers);
      setMannas(man);
      setPrayers(prs);
      setTestimonies(tests);
      setPuzzles(puz);
      setWordSearches(ws);
      setLeaderboard(lb);
    } catch {
      setError('Unable to load administrator console data. Verify your admin permissions and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedSession) return;
    QRCode.toDataURL(selectedSession.qr_token, {
      width: 240,
      margin: 2,
      color: { dark: '#081D3A', light: '#FFFFFF' },
    })
      .then(setSessionQrDataUrl)
      .catch(() => setSessionQrDataUrl(''));
    attendanceService
      .sessionRecords(selectedSession.id)
      .then(setSessionRecords)
      .catch(() => setSessionRecords([]));
  }, [selectedSession]);

  const handleAssignRole = async (userId: number, role: string) => {
    try {
      await authService.assignRole(userId, role);
      showToast('Member role updated.');
      loadAll();
    } catch {
      showToast('Unable to update role.', 'error');
    }
  };

  const handleToggleApproval = async (userId: number, approved: boolean) => {
    try {
      await authService.setApproval(userId, approved);
      showToast(approved ? 'Account approved.' : 'Account suspended.');
      loadAll();
    } catch {
      showToast('Unable to update approval status.', 'error');
    }
  };

  const handleTransferMember = async (userId: number, familySlug: string) => {
    if (!familySlug) return;
    try {
      await familyService.transferMember(familySlug, userId);
      showToast('Member assigned to family.');
      loadAll();
    } catch {
      showToast('Failed to transfer member.', 'error');
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await attendanceService.createSession(newSession);
      showToast('Attendance session and QR code created.');
      setNewSession((p) => ({ ...p, title: '' }));
      await loadAll();
      setSelectedSession(created);
    } catch {
      showToast('Could not create attendance session.', 'error');
    }
  };

  const handleRegenerateQr = async (sessionId: number) => {
    try {
      const updated = await attendanceService.regenerateQr(sessionId, 60);
      showToast('QR code regenerated with fresh 60-minute expiry.');
      await loadAll();
      setSelectedSession(updated);
    } catch {
      showToast('Unable to regenerate QR code.', 'error');
    }
  };

  const handleManualMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !manualMemberId) return;
    try {
      await attendanceService.manualMark(selectedSession.id, manualMemberId);
      showToast('Member marked present.');
      setManualMemberId(0);
      const recs = await attendanceService.sessionRecords(selectedSession.id);
      setSessionRecords(recs);
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Manual mark failed.';
      showToast(msg, 'error');
    }
  };

  const handleExportSessionCsv = () => {
    if (!selectedSession) return;
    const headers = ['Member Name', 'Family', 'Method', 'Checked In At'];
    const lines = [
      headers.join(','),
      ...sessionRecords.map((r) =>
        [r.member_name, r.family_name || 'Unassigned', r.method, r.checked_in_at]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cyf-attendance-${selectedSession.session_date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateChaplain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await contentService.updateCurrentChaplain(chaplainForm);
      showToast('Current Chaplain updated. Historical records preserved.');
      loadAll();
    } catch {
      showToast('Failed to update Current Chaplain.', 'error');
    }
  };

  const handleAddLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await contentService.addHistoricalLeader({
        ...newLeader,
        tenure_end_year: newLeader.tenure_end_year ? Number(newLeader.tenure_end_year) : null,
      });
      showToast('Historical leadership record added.');
      setNewLeader({
        full_name: '',
        office_role: 'president',
        office_title: '',
        years_of_service: '',
        tenure_start_year: 2024,
        tenure_end_year: '',
        description: '',
      });
      loadAll();
    } catch {
      showToast('Could not add leadership record.', 'error');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await eventService.create({
        ...newEvent,
        family_id: newEvent.family_id ? Number(newEvent.family_id) : null,
      });
      showToast('Event published.');
      setNewEvent({
        title: '',
        category: 'Fellowship',
        venue: '',
        start_at: '',
        end_at: '',
        description: '',
        family_id: '',
        is_featured: false,
      });
      loadAll();
    } catch {
      showToast('Failed to create event.', 'error');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await eventService.createAnnouncement({
        ...newAnnouncement,
        target_family_id: newAnnouncement.target_family_id ? Number(newAnnouncement.target_family_id) : null,
      });
      showToast('Announcement published.');
      setNewAnnouncement({ title: '', category: 'General', summary: '', body: '', target_family_id: '' });
      loadAll();
    } catch {
      showToast('Failed to publish announcement.', 'error');
    }
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFamily) return;
    try {
      await familyService.update(editingFamily.slug, {
        name: editingFamily.name,
        motto: editingFamily.motto,
        description: editingFamily.description,
        leader_id: editingFamily.leader_id ? Number(editingFamily.leader_id) : null,
      });
      showToast('Family details updated.');
      setEditingFamily(null);
      loadAll();
    } catch {
      showToast('Failed to update family.', 'error');
    }
  };

  const handleCreatePuzzle = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedQuestions = newPuzzle.questionsText
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
      .map(([prompt, answer, hint, scripture_reference]) => ({
        prompt,
        answer,
        hint: hint || '',
        scripture_reference: scripture_reference || '',
      }));

    if (parsedQuestions.length === 0) {
      showToast('Add at least one valid question line using: Prompt | ANSWER | Hint | Scripture', 'error');
      return;
    }

    try {
      await gameService.createPuzzle({
        title: newPuzzle.title,
        category_name: newPuzzle.category_name,
        difficulty: newPuzzle.difficulty,
        time_limit_seconds: Number(newPuzzle.time_limit_seconds),
        points_per_question: Number(newPuzzle.points_per_question),
        questions: parsedQuestions,
      });
      showToast('Puzzle game created.');
      setNewPuzzle((p) => ({ ...p, title: '' }));
      loadAll();
    } catch {
      showToast('Failed to create puzzle game.', 'error');
    }
  };

  const handleCreateWordSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWords = newWordSearch.wordsText
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts[0])
      .map(([word, clue]) => ({ word, clue: clue || '' }));

    if (parsedWords.length === 0) {
      showToast('Add at least one word line using: WORD | Clue', 'error');
      return;
    }

    try {
      await gameService.createWordSearch({
        title: newWordSearch.title,
        category_name: newWordSearch.category_name,
        difficulty: newWordSearch.difficulty,
        grid_size: Number(newWordSearch.grid_size),
        allow_backward: newWordSearch.allow_backward,
        time_limit_seconds: Number(newWordSearch.time_limit_seconds),
        points_per_word: Number(newWordSearch.points_per_word),
        words: parsedWords,
      });
      showToast('Word Search game created.');
      setNewWordSearch((p) => ({ ...p, title: '' }));
      loadAll();
    } catch {
      showToast('Failed to create Word Search.', 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.family_name || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview & Audit', icon: LayoutDashboard },
    { id: 'members', label: 'Members & Roles', icon: Users },
    { id: 'families', label: 'Families', icon: Shield },
    { id: 'attendance', label: 'Attendance & QR', icon: QrCode },
    { id: 'leadership', label: 'Chaplain & Archive', icon: Award },
    { id: 'events', label: 'Events & Notices', icon: Calendar },
    { id: 'content', label: 'Media, Sermons & Manna', icon: BookOpen },
    { id: 'prayers', label: 'Prayers & Testimonies', icon: HeartHandshake },
    { id: 'games', label: 'Games & Standings', icon: Gamepad2 },
  ];

  const maxTrend = Math.max(1, ...(overview?.attendance_trend.map((t) => t.attendees) || [1]));
  const maxFamilyDist = Math.max(1, ...(overview?.family_distribution.map((f) => f.member_count) || [1]));

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#E3EAF3]">
        <p className="text-[11px] font-bold tracking-widest uppercase text-[#2456A4]">Administration</p>
        <h2 className="font-display text-lg font-extrabold text-[#123B78] mt-0.5">CYF AVMCC Console</h2>
        <p className="text-xs text-[#526075] mt-1 truncate">
          {user?.first_name} {user?.last_name} · {user?.role}
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sections">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                active ? 'bg-[#123B78] text-white' : 'text-[#526075] hover:bg-[#EAF1FB] hover:text-[#123B78]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[#E3EAF3] space-y-1">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#526075] hover:bg-[#F5F8FC] hover:text-[#17243A]"
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Member Portal</span>
        </Link>
        <Link
          to="/"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#526075] hover:bg-[#F5F8FC] hover:text-[#17243A]"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Public Website</span>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#17243A] flex">
      <aside className="hidden lg:block w-68 shrink-0 bg-white border-r border-[#E3EAF3] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#081D3A]/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-white h-full border-r border-[#E3EAF3]">
            <button
              type="button"
              aria-label="Close admin sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-[#526075]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden bg-white border-b border-[#E3EAF3] px-4 h-14 flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
            className="p-2 -ml-2 rounded-lg text-[#123B78]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display font-bold text-[#123B78]">CYF Admin Console</span>
          <button type="button" onClick={loadAll} aria-label="Refresh data" className="p-2 text-[#123B78]">
            <RefreshCw className="h-4 w-4" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <PageTransition>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#17243A]">
                  {navItems.find((n) => n.id === tab)?.label}
                </h1>
                <p className="text-sm text-[#526075] mt-0.5">
                  Database-verified management for CYF AVMCC operations, privacy, and fellowship growth.
                </p>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E3EAF3] bg-white text-xs font-semibold text-[#123B78] hover:bg-[#EAF1FB] self-start"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Data
              </button>
            </div>

            {loading ? (
              <LoadingSkeleton rows={5} />
            ) : error ? (
              <ErrorState message={error} onRetry={loadAll} />
            ) : (
              <>
                {/* 1. OVERVIEW */}
                {tab === 'overview' && overview && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Registered Members', value: overview.total_members },
                        { label: 'Attendance Check-Ins', value: overview.total_attendance_records },
                        { label: 'Upcoming Events', value: overview.upcoming_events },
                        { label: 'Pending Testimonies', value: overview.pending_testimonies },
                        { label: 'Open Follow-Ups', value: overview.open_followups },
                        { label: 'Announcements', value: overview.total_announcements },
                        { label: 'Games Completed', value: overview.total_game_plays },
                        { label: 'Active Families', value: families.length },
                      ].map((kpi) => (
                        <div key={kpi.label} className="rounded-xl border border-[#E3EAF3] bg-white p-5">
                          <p className="text-xs font-semibold text-[#526075]">{kpi.label}</p>
                          <p className="font-mono tabular-nums text-2xl font-extrabold text-[#123B78] mt-1">
                            {kpi.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Family Distribution SVG Bar Chart */}
                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                        <h2 className="font-display text-base font-bold text-[#17243A]">
                          Family Membership & Attendance
                        </h2>
                        <div className="space-y-3">
                          {overview.family_distribution.map((fam) => {
                            const widthPct = Math.max(4, Math.round((fam.member_count / maxFamilyDist) * 100));
                            return (
                              <div key={fam.slug} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-[#17243A] flex items-center gap-2">
                                    <span
                                      className="h-2.5 w-2.5 rounded-full shrink-0"
                                      style={{ backgroundColor: fam.color_hex }}
                                    />
                                    {fam.name}
                                  </span>
                                  <span className="font-mono tabular-nums text-[#526075]">
                                    {fam.member_count} members · {fam.attendance_count} check-ins
                                  </span>
                                </div>
                                <div className="h-2.5 w-full rounded-full bg-[#F5F8FC] overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${widthPct}%`, backgroundColor: fam.color_hex }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Attendance Trend SVG Chart */}
                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                        <h2 className="font-display text-base font-bold text-[#17243A]">
                          Service Attendance Trend
                        </h2>
                        {overview.attendance_trend.length === 0 ? (
                          <p className="text-sm text-[#526075]">No attendance sessions recorded yet.</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <svg
                              viewBox={`0 0 ${Math.max(360, overview.attendance_trend.length * 70)} 170`}
                              className="w-full h-44"
                              role="img"
                              aria-label="Service attendance trend chart"
                            >
                              {overview.attendance_trend.map((pt, idx) => {
                                const barH = Math.max(8, Math.round((pt.attendees / maxTrend) * 105));
                                const x = 20 + idx * 66;
                                const y = 125 - barH;
                                return (
                                  <g key={`${pt.session_date}-${idx}`}>
                                    <rect x={x} y={y} width={38} height={barH} rx={6} fill="#123B78" />
                                    <text
                                      x={x + 19}
                                      y={y - 6}
                                      textAnchor="middle"
                                      fontSize="11"
                                      fontWeight="700"
                                      fill="#17243A"
                                    >
                                      {pt.attendees}
                                    </text>
                                    <text
                                      x={x + 19}
                                      y={148}
                                      textAnchor="middle"
                                      fontSize="10"
                                      fill="#526075"
                                    >
                                      {pt.session_date.slice(5)}
                                    </text>
                                  </g>
                                );
                              })}
                            </svg>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Audit Logs */}
                    <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Administrative Audit Trail
                      </h2>
                      {auditLogs.length === 0 ? (
                        <p className="text-sm text-[#526075]">No audit events recorded yet.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#E3EAF3] text-[#526075]">
                                <th className="py-2 pr-4 font-semibold">Action</th>
                                <th className="py-2 pr-4 font-semibold">Actor</th>
                                <th className="py-2 pr-4 font-semibold">Target</th>
                                <th className="py-2 font-semibold">Timestamp</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E3EAF3]">
                              {auditLogs.slice(0, 15).map((log) => (
                                <tr key={log.id}>
                                  <td className="py-2.5 pr-4 font-mono font-semibold text-[#123B78]">{log.action}</td>
                                  <td className="py-2.5 pr-4 text-[#17243A]">{log.actor_email || 'System'}</td>
                                  <td className="py-2.5 pr-4 text-[#526075]">
                                    {log.target_model} #{log.target_id}
                                  </td>
                                  <td className="py-2.5 font-mono text-[#526075]">
                                    {log.created_at.replace('T', ' ').slice(0, 16)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. MEMBERS & ROLES */}
                {tab === 'members' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search by member name, email, or family..."
                        className="flex-1 rounded-lg border border-[#E3EAF3] bg-white px-4 py-2.5 text-sm focus:border-[#123B78] focus:outline-none"
                      />
                      <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="rounded-lg border border-[#E3EAF3] bg-white px-4 py-2.5 text-sm focus:border-[#123B78] focus:outline-none"
                      >
                        <option value="all">All Roles</option>
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    {filteredUsers.length === 0 ? (
                      <EmptyState title="No Matching Users" description="Adjust your search or role filter." />
                    ) : (
                      <div className="rounded-xl border border-[#E3EAF3] bg-white overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#E3EAF3] bg-[#F5F8FC] text-xs font-semibold text-[#526075]">
                              <th className="px-4 py-3">Member</th>
                              <th className="px-4 py-3">Family</th>
                              <th className="px-4 py-3">Role</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3 text-right">Points</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E3EAF3]">
                            {filteredUsers.map((u) => (
                              <tr key={u.id}>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-[#17243A]">
                                    {u.first_name} {u.last_name}
                                  </p>
                                  <p className="text-xs text-[#526075]">{u.email}</p>
                                </td>
                                <td className="px-4 py-3">
                                  <select
                                    aria-label={`Assign family for ${u.email}`}
                                    value={u.family_slug || ''}
                                    onChange={(e) => handleTransferMember(u.id, e.target.value)}
                                    className="rounded-lg border border-[#E3EAF3] bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    <option value="">Unassigned</option>
                                    {families.map((f) => (
                                      <option key={f.id} value={f.slug}>
                                        {f.name}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <select
                                    aria-label={`Assign role for ${u.email}`}
                                    value={u.role}
                                    onChange={(e) => handleAssignRole(u.id, e.target.value)}
                                    className="rounded-lg border border-[#E3EAF3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#123B78]"
                                  >
                                    {ROLES.map((r) => (
                                      <option key={r} value={r}>
                                        {r}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleApproval(u.id, !u.is_approved)}
                                    className={`text-xs font-semibold px-3 py-1 rounded-lg border ${
                                      u.is_approved
                                        ? 'border-emerald-200 text-emerald-800 bg-emerald-50'
                                        : 'border-amber-200 text-amber-800 bg-amber-50'
                                    }`}
                                  >
                                    {u.is_approved ? 'Approved' : 'Pending'}
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#123B78]">
                                  {u.points || 0}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. FAMILIES */}
                {tab === 'families' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {families.map((fam) => (
                      <div key={fam.id} className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-3.5 w-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: fam.color_hex }}
                            />
                            <h2 className="font-display text-lg font-bold text-[#17243A]">{fam.name}</h2>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingFamily({
                                slug: fam.slug,
                                name: fam.name,
                                motto: fam.motto,
                                description: fam.description,
                                leader_id: fam.leader_id ? String(fam.leader_id) : '',
                              })
                            }
                            className="text-xs font-semibold text-[#123B78] hover:underline"
                          >
                            Edit Family
                          </button>
                        </div>
                        <p className="text-xs font-semibold text-[#2456A4]">{fam.motto}</p>
                        <p className="text-sm text-[#526075]">{fam.description}</p>
                        <div className="pt-3 border-t border-[#E3EAF3] flex items-center justify-between text-xs text-[#526075]">
                          <span>Leader: {fam.leader_name || 'Not assigned'}</span>
                          <span className="font-mono tabular-nums">
                            {fam.member_count} members · {fam.total_points} pts
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. ATTENDANCE & QR CODES */}
                {tab === 'attendance' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 space-y-6">
                      <form
                        onSubmit={handleCreateSession}
                        className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4"
                      >
                        <h2 className="font-display text-base font-bold text-[#17243A]">
                          Create Attendance Session
                        </h2>
                        <div>
                          <label className="block text-xs font-semibold text-[#526075] mb-1">Session Title</label>
                          <input
                            required
                            type="text"
                            value={newSession.title}
                            onChange={(e) => setNewSession((p) => ({ ...p, title: e.target.value }))}
                            placeholder="e.g. Sunday Youth Fellowship"
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#526075] mb-1">Service Type</label>
                            <select
                              value={newSession.service_type_id}
                              onChange={(e) => setNewSession((p) => ({ ...p, service_type_id: Number(e.target.value) }))}
                              className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                            >
                              {serviceTypes.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#526075] mb-1">QR Expiry (min)</label>
                            <input
                              type="number"
                              min={5}
                              max={720}
                              value={newSession.expires_in_minutes}
                              onChange={(e) =>
                                setNewSession((p) => ({ ...p, expires_in_minutes: Number(e.target.value) }))
                              }
                              className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#526075] mb-1">Session Date</label>
                          <input
                            type="date"
                            value={newSession.session_date}
                            onChange={(e) => setNewSession((p) => ({ ...p, session_date: e.target.value }))}
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
                        >
                          Generate Session & QR
                        </button>
                      </form>

                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-3">
                        <h3 className="font-display text-sm font-bold text-[#17243A]">Sessions</h3>
                        <div className="space-y-2 max-h-80 overflow-y-auto">
                          {sessions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedSession(s)}
                              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                                selectedSession?.id === s.id
                                  ? 'border-[#123B78] bg-[#EAF1FB]/60'
                                  : 'border-[#E3EAF3] hover:bg-[#F5F8FC]'
                              }`}
                            >
                              <p className="text-sm font-semibold text-[#17243A]">{s.title}</p>
                              <p className="text-xs text-[#526075] mt-0.5">
                                {s.session_date} · {s.total_present} present ·{' '}
                                {s.is_qr_expired ? 'QR Expired' : 'QR Active'}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7 space-y-6">
                      {selectedSession ? (
                        <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3EAF3] pb-5">
                            <div>
                              <p className="text-xs font-semibold text-[#2456A4]">
                                {selectedSession.service_type_name} · {selectedSession.session_date}
                              </p>
                              <h2 className="font-display text-xl font-bold text-[#17243A]">
                                {selectedSession.title}
                              </h2>
                              <p className="font-mono text-xs text-[#526075] mt-1">
                                Token: {selectedSession.qr_token}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleRegenerateQr(selectedSession.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E3EAF3] text-xs font-semibold text-[#123B78] hover:bg-[#EAF1FB]"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Regenerate QR
                              </button>
                              <button
                                type="button"
                                onClick={handleExportSessionCsv}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Export CSV
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-center gap-6">
                            {sessionQrDataUrl && (
                              <img
                                src={sessionQrDataUrl}
                                alt={`QR code for ${selectedSession.title}`}
                                className="h-44 w-44 rounded-lg border border-[#E3EAF3] p-2 bg-white"
                              />
                            )}
                            <div className="flex-1 space-y-4 w-full">
                              <form onSubmit={handleManualMark} className="space-y-2">
                                <label className="block text-xs font-semibold text-[#526075]">
                                  Manual Attendance Marking
                                </label>
                                <div className="flex gap-2">
                                  <select
                                    value={manualMemberId}
                                    onChange={(e) => setManualMemberId(Number(e.target.value))}
                                    className="flex-1 rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                                  >
                                    <option value={0}>Select a member...</option>
                                    {users.map((u) => (
                                      <option key={u.id} value={u.id}>
                                        {u.first_name} {u.last_name} ({u.family_name || 'No family'})
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="submit"
                                    className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                                  >
                                    Mark Present
                                  </button>
                                </div>
                              </form>
                              <p className="text-xs text-[#526075]">
                                Duplicate check-ins and expired QR tokens are automatically blocked by the backend.
                              </p>
                            </div>
                          </div>

                          <div className="border-t border-[#E3EAF3] pt-4">
                            <h3 className="font-display text-sm font-bold text-[#17243A] mb-3">
                              Recorded Check-Ins ({sessionRecords.length})
                            </h3>
                            {sessionRecords.length === 0 ? (
                              <p className="text-sm text-[#526075]">No check-ins recorded for this session yet.</p>
                            ) : (
                              <div className="divide-y divide-[#E3EAF3] max-h-64 overflow-y-auto">
                                {sessionRecords.map((rec) => (
                                  <div key={rec.id} className="py-2 flex items-center justify-between text-sm">
                                    <div>
                                      <p className="font-semibold text-[#17243A]">{rec.member_name}</p>
                                      <p className="text-xs text-[#526075]">
                                        {rec.family_name || 'Unassigned'} · {rec.method}
                                      </p>
                                    </div>
                                    <span className="font-mono text-xs text-[#526075]">
                                      {rec.checked_in_at.replace('T', ' ').slice(0, 16)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <EmptyState title="Select a Session" description="Choose or create an attendance session." />
                      )}
                    </div>
                  </div>
                )}

                {/* 5. CHAPLAIN & LEADERSHIP ARCHIVE */}
                {tab === 'leadership' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleUpdateChaplain}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4"
                    >
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#17243A]">Current Chaplain</h2>
                        <p className="text-xs text-[#526075] mt-1">
                          Stored independently from the Historical Leadership Archive. Updating here never overwrites past leaders.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#526075] mb-1">Full Name</label>
                        <input
                          required
                          type="text"
                          value={chaplainForm.full_name}
                          onChange={(e) => setChaplainForm((p) => ({ ...p, full_name: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#526075] mb-1">Official Title</label>
                          <input
                            required
                            type="text"
                            value={chaplainForm.official_title}
                            onChange={(e) => setChaplainForm((p) => ({ ...p, official_title: e.target.value }))}
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#526075] mb-1">Tenure Start</label>
                          <input
                            type="text"
                            value={chaplainForm.tenure_start}
                            onChange={(e) => setChaplainForm((p) => ({ ...p, tenure_start: e.target.value }))}
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#526075] mb-1">Introduction</label>
                        <textarea
                          rows={2}
                          value={chaplainForm.introduction}
                          onChange={(e) => setChaplainForm((p) => ({ ...p, introduction: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#526075] mb-1">Biography</label>
                        <textarea
                          rows={4}
                          value={chaplainForm.biography}
                          onChange={(e) => setChaplainForm((p) => ({ ...p, biography: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
                      >
                        Save Current Chaplain ({chaplain?.full_name ? 'Update' : 'Create'})
                      </button>
                    </form>

                    <div className="space-y-6">
                      <form onSubmit={handleAddLeader} className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3">
                        <h2 className="font-display text-lg font-bold text-[#17243A]">Add Historical Leader</h2>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            required
                            type="text"
                            placeholder="Full name"
                            value={newLeader.full_name}
                            onChange={(e) => setNewLeader((p) => ({ ...p, full_name: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <select
                            value={newLeader.office_role}
                            onChange={(e) => setNewLeader((p) => ({ ...p, office_role: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                          >
                            <option value="president">President</option>
                            <option value="vice_president">Vice President</option>
                            <option value="chaplain">Past Chaplain</option>
                            <option value="secretary">Secretary</option>
                            <option value="executive">Executive</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            required
                            type="text"
                            placeholder="Office title (e.g. Fellowship President)"
                            value={newLeader.office_title}
                            onChange={(e) => setNewLeader((p) => ({ ...p, office_title: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Years (e.g. 2021–2023)"
                            value={newLeader.years_of_service}
                            onChange={(e) => setNewLeader((p) => ({ ...p, years_of_service: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Tenure highlights and contributions..."
                          value={newLeader.description}
                          onChange={(e) => setNewLeader((p) => ({ ...p, description: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Archive Leader
                        </button>
                      </form>

                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-3">
                        <h3 className="font-display text-sm font-bold text-[#17243A]">
                          Archived Leadership ({archive.length})
                        </h3>
                        <div className="divide-y divide-[#E3EAF3] max-h-64 overflow-y-auto">
                          {archive.map((item) => (
                            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                              <div>
                                <p className="font-semibold text-[#17243A]">{item.full_name}</p>
                                <p className="text-xs text-[#526075]">
                                  {item.office_title} · {item.years_of_service}
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label={`Remove ${item.full_name}`}
                                onClick={() =>
                                  setConfirmAction({
                                    title: 'Remove Historical Record',
                                    message: `Delete ${item.full_name} from the historical leadership archive?`,
                                    onConfirm: async () => {
                                      await contentService.deleteHistoricalLeader(item.id);
                                      showToast('Record removed.');
                                      loadAll();
                                    },
                                  })
                                }
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. EVENTS & ANNOUNCEMENTS */}
                {tab === 'events' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-6">
                      <form onSubmit={handleCreateEvent} className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3">
                        <h2 className="font-display text-lg font-bold text-[#17243A]">Create Event</h2>
                        <input
                          required
                          type="text"
                          placeholder="Event title"
                          value={newEvent.title}
                          onChange={(e) => setNewEvent((p) => ({ ...p, title: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            required
                            type="text"
                            placeholder="Venue"
                            value={newEvent.venue}
                            onChange={(e) => setNewEvent((p) => ({ ...p, venue: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <select
                            value={newEvent.family_id}
                            onChange={(e) => setNewEvent((p) => ({ ...p, family_id: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                          >
                            <option value="">All CYF Families</option>
                            {families.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#526075] mb-1">Start Date/Time</label>
                            <input
                              required
                              type="datetime-local"
                              value={newEvent.start_at}
                              onChange={(e) => setNewEvent((p) => ({ ...p, start_at: e.target.value }))}
                              className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#526075] mb-1">End Date/Time</label>
                            <input
                              required
                              type="datetime-local"
                              value={newEvent.end_at}
                              onChange={(e) => setNewEvent((p) => ({ ...p, end_at: e.target.value }))}
                              className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Event description..."
                          value={newEvent.description}
                          onChange={(e) => setNewEvent((p) => ({ ...p, description: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <label className="flex items-center gap-2 text-xs text-[#526075]">
                          <input
                            type="checkbox"
                            checked={newEvent.is_featured}
                            onChange={(e) => setNewEvent((p) => ({ ...p, is_featured: e.target.checked }))}
                          />
                          Feature on Homepage
                        </label>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                        >
                          Publish Event
                        </button>
                      </form>

                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-2">
                        <h3 className="font-display text-sm font-bold text-[#17243A]">Events ({events.length})</h3>
                        <div className="divide-y divide-[#E3EAF3] max-h-64 overflow-y-auto">
                          {events.map((ev) => (
                            <div key={ev.id} className="py-2.5 flex items-center justify-between text-sm">
                              <div>
                                <p className="font-semibold text-[#17243A]">{ev.title}</p>
                                <p className="text-xs text-[#526075]">
                                  {ev.venue} · {ev.registration_count} registered
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label={`Delete ${ev.title}`}
                                onClick={() =>
                                  setConfirmAction({
                                    title: 'Delete Event',
                                    message: `Delete event "${ev.title}"?`,
                                    onConfirm: async () => {
                                      await eventService.remove(ev.slug);
                                      showToast('Event deleted.');
                                      loadAll();
                                    },
                                  })
                                }
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <form
                        onSubmit={handleCreateAnnouncement}
                        className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                      >
                        <h2 className="font-display text-lg font-bold text-[#17243A]">Post Announcement</h2>
                        <input
                          required
                          type="text"
                          placeholder="Announcement title"
                          value={newAnnouncement.title}
                          onChange={(e) => setNewAnnouncement((p) => ({ ...p, title: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Category"
                            value={newAnnouncement.category}
                            onChange={(e) => setNewAnnouncement((p) => ({ ...p, category: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <select
                            value={newAnnouncement.target_family_id}
                            onChange={(e) => setNewAnnouncement((p) => ({ ...p, target_family_id: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                          >
                            <option value="">All Members</option>
                            {families.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name} Only
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          required
                          type="text"
                          placeholder="Short summary"
                          value={newAnnouncement.summary}
                          onChange={(e) => setNewAnnouncement((p) => ({ ...p, summary: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <textarea
                          required
                          rows={3}
                          placeholder="Full announcement message..."
                          value={newAnnouncement.body}
                          onChange={(e) => setNewAnnouncement((p) => ({ ...p, body: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                        >
                          Publish Announcement
                        </button>
                      </form>

                      <div className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-2">
                        <h3 className="font-display text-sm font-bold text-[#17243A]">
                          Announcements ({announcements.length})
                        </h3>
                        <div className="divide-y divide-[#E3EAF3] max-h-64 overflow-y-auto">
                          {announcements.map((a) => (
                            <div key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                              <div>
                                <p className="font-semibold text-[#17243A]">{a.title}</p>
                                <p className="text-xs text-[#526075]">
                                  {a.category} · {a.target_family_name || 'All Members'}
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label={`Delete ${a.title}`}
                                onClick={() =>
                                  setConfirmAction({
                                    title: 'Delete Announcement',
                                    message: `Delete announcement "${a.title}"?`,
                                    onConfirm: async () => {
                                      await eventService.deleteAnnouncement(a.id);
                                      showToast('Announcement deleted.');
                                      loadAll();
                                    },
                                  })
                                }
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. MEDIA, RESOURCES, SERMONS & DAILY MANNA */}
                {tab === 'content' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Add Media Item */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await contentService.addGalleryItem(newMedia);
                          showToast('Media added to album.');
                          setNewMedia((p) => ({ ...p, url: '', caption: '' }));
                          loadAll();
                        } catch {
                          showToast('Failed to add media.', 'error');
                        }
                      }}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                    >
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Add Memories Photo / Video ({albums.reduce((acc, a) => acc + a.items.length, 0)} items)
                      </h2>
                      <select
                        value={newMedia.album_id}
                        onChange={(e) => setNewMedia((p) => ({ ...p, album_id: Number(e.target.value) }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                      >
                        {albums.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title} ({a.category})
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        type="text"
                        placeholder="Image or video URL"
                        value={newMedia.url}
                        onChange={(e) => setNewMedia((p) => ({ ...p, url: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Caption"
                        value={newMedia.caption}
                        onChange={(e) => setNewMedia((p) => ({ ...p, caption: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                      >
                        Add to Memories
                      </button>
                    </form>

                    {/* Add Resource */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await contentService.createResource(newResource);
                          showToast('Resource published.');
                          setNewResource({ title: '', category: 'bulletin', description: '', preview_text: '', file_url: '' });
                          loadAll();
                        } catch {
                          showToast('Failed to publish resource.', 'error');
                        }
                      }}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                    >
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Publish Bulletin / Study Resource ({resources.length})
                      </h2>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          type="text"
                          placeholder="Resource title"
                          value={newResource.title}
                          onChange={(e) => setNewResource((p) => ({ ...p, title: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <select
                          value={newResource.category}
                          onChange={(e) => setNewResource((p) => ({ ...p, category: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                        >
                          <option value="bulletin">Bulletin</option>
                          <option value="study">Study Guide</option>
                          <option value="document">Document</option>
                          <option value="fellowship">Fellowship</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        placeholder="Short description"
                        value={newResource.description}
                        onChange={(e) => setNewResource((p) => ({ ...p, description: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <textarea
                        rows={2}
                        placeholder="Preview text content..."
                        value={newResource.preview_text}
                        onChange={(e) => setNewResource((p) => ({ ...p, preview_text: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                      >
                        Add Resource
                      </button>
                    </form>

                    {/* Add Sermon */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await contentService.createSermon(newSermon);
                          showToast('Sermon added to library.');
                          setNewSermon((p) => ({ ...p, title: '', scripture_references: '', description: '' }));
                          loadAll();
                        } catch {
                          showToast('Failed to add sermon.', 'error');
                        }
                      }}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                    >
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Add Sermon ({sermons.length})
                      </h2>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          type="text"
                          placeholder="Sermon title"
                          value={newSermon.title}
                          onChange={(e) => setNewSermon((p) => ({ ...p, title: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <input
                          required
                          type="text"
                          placeholder="Speaker"
                          value={newSermon.speaker}
                          onChange={(e) => setNewSermon((p) => ({ ...p, speaker: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Scripture references"
                          value={newSermon.scripture_references}
                          onChange={(e) => setNewSermon((p) => ({ ...p, scripture_references: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <input
                          type="date"
                          value={newSermon.sermon_date}
                          onChange={(e) => setNewSermon((p) => ({ ...p, sermon_date: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Message summary..."
                        value={newSermon.description}
                        onChange={(e) => setNewSermon((p) => ({ ...p, description: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                      >
                        Publish Sermon
                      </button>
                    </form>

                    {/* Add Daily Manna */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await contentService.createDailyManna(newManna);
                          showToast('Daily Manna published.');
                          setNewManna((p) => ({ ...p, title: '', scripture_reference: '', scripture_text: '', reflection: '', prayer_points: '' }));
                          loadAll();
                        } catch {
                          showToast('Failed to post Daily Manna.', 'error');
                        }
                      }}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                    >
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Post Daily Manna ({mannas.length})
                      </h2>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          type="text"
                          placeholder="Devotional title"
                          value={newManna.title}
                          onChange={(e) => setNewManna((p) => ({ ...p, title: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <input
                          required
                          type="text"
                          placeholder="Scripture (e.g. Psalm 23:1)"
                          value={newManna.scripture_reference}
                          onChange={(e) => setNewManna((p) => ({ ...p, scripture_reference: e.target.value }))}
                          className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Scripture verse & reflection..."
                        value={newManna.reflection}
                        onChange={(e) => setNewManna((p) => ({ ...p, reflection: e.target.value }))}
                        className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                      >
                        Publish Daily Manna
                      </button>
                    </form>
                  </div>
                )}

                {/* 8. PRAYERS & TESTIMONIES MODERATION */}
                {tab === 'prayers' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                      <h2 className="font-display text-lg font-bold text-[#17243A]">
                        Testimonies Moderation ({testimonies.filter((t) => t.moderation_status === 'pending').length} pending)
                      </h2>
                      <p className="text-xs text-[#526075]">
                        Testimonies always start as pending and remain unpublished until explicitly approved.
                      </p>
                      <div className="space-y-3 max-h-[32rem] overflow-y-auto">
                        {testimonies.map((t) => (
                          <div key={t.id} className="rounded-lg border border-[#E3EAF3] p-4 space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-sm text-[#17243A]">{t.title}</p>
                                <p className="text-xs text-[#526075]">
                                  {t.member_name} · Status: <span className="font-semibold uppercase">{t.moderation_status}</span>
                                </p>
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`Approve ${t.title}`}
                                  onClick={async () => {
                                    await contentService.moderateTestimony(t.id, 'approved');
                                    showToast('Testimony approved.');
                                    loadAll();
                                  }}
                                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Reject ${t.title}`}
                                  onClick={async () => {
                                    await contentService.moderateTestimony(t.id, 'rejected');
                                    showToast('Testimony rejected.');
                                    loadAll();
                                  }}
                                  className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-[#526075] leading-relaxed">{t.story}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                      <h2 className="font-display text-lg font-bold text-[#17243A]">
                        Prayer Requests ({prayers.length})
                      </h2>
                      <div className="space-y-3 max-h-[32rem] overflow-y-auto">
                        {prayers.map((pr) => (
                          <div key={pr.id} className="rounded-lg border border-[#E3EAF3] p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-sm text-[#17243A]">{pr.title}</p>
                                <p className="text-xs text-[#526075]">
                                  {pr.member_name} · {pr.category} · {pr.is_private ? 'Private' : 'Fellowship'}
                                </p>
                              </div>
                              <select
                                value={pr.status}
                                onChange={async (e) => {
                                  await contentService.updatePrayer(pr.id, { status: e.target.value });
                                  showToast('Prayer status updated.');
                                  loadAll();
                                }}
                                className="rounded-lg border border-[#E3EAF3] px-2.5 py-1 text-xs font-semibold bg-white"
                              >
                                <option value="submitted">Submitted</option>
                                <option value="praying">Praying</option>
                                <option value="answered">Answered</option>
                              </select>
                            </div>
                            <p className="text-xs text-[#526075]">{pr.request_text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. GAMES & LEADERBOARDS */}
                {tab === 'games' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form onSubmit={handleCreatePuzzle} className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3">
                        <h2 className="font-display text-base font-bold text-[#17243A]">
                          Create Scripture Puzzle ({puzzles.length} live)
                        </h2>
                        <input
                          required
                          type="text"
                          placeholder="Puzzle title"
                          value={newPuzzle.title}
                          onChange={(e) => setNewPuzzle((p) => ({ ...p, title: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-3 gap-3">
                          <select
                            value={newPuzzle.difficulty}
                            onChange={(e) => setNewPuzzle((p) => ({ ...p, difficulty: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </select>
                          <input
                            type="number"
                            value={newPuzzle.time_limit_seconds}
                            onChange={(e) => setNewPuzzle((p) => ({ ...p, time_limit_seconds: Number(e.target.value) }))}
                            placeholder="Time (s)"
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <input
                            type="number"
                            value={newPuzzle.points_per_question}
                            onChange={(e) => setNewPuzzle((p) => ({ ...p, points_per_question: Number(e.target.value) }))}
                            placeholder="Pts/Q"
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#526075] mb-1">
                            Questions (one per line: Prompt | ANSWER | Hint | Scripture)
                          </label>
                          <textarea
                            rows={3}
                            value={newPuzzle.questionsText}
                            onChange={(e) => setNewPuzzle((p) => ({ ...p, questionsText: e.target.value }))}
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                        >
                          Publish Puzzle Game
                        </button>
                      </form>

                      <form
                        onSubmit={handleCreateWordSearch}
                        className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3"
                      >
                        <h2 className="font-display text-base font-bold text-[#17243A]">
                          Create Word Search ({wordSearches.length} live)
                        </h2>
                        <input
                          required
                          type="text"
                          placeholder="Word Search title"
                          value={newWordSearch.title}
                          onChange={(e) => setNewWordSearch((p) => ({ ...p, title: e.target.value }))}
                          className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                        />
                        <div className="grid grid-cols-3 gap-3">
                          <select
                            value={newWordSearch.difficulty}
                            onChange={(e) => setNewWordSearch((p) => ({ ...p, difficulty: e.target.value }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </select>
                          <input
                            type="number"
                            min={8}
                            max={16}
                            value={newWordSearch.grid_size}
                            onChange={(e) => setNewWordSearch((p) => ({ ...p, grid_size: Number(e.target.value) }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                          <input
                            type="number"
                            value={newWordSearch.points_per_word}
                            onChange={(e) => setNewWordSearch((p) => ({ ...p, points_per_word: Number(e.target.value) }))}
                            className="rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#526075] mb-1">
                            Words (one per line: WORD | Clue)
                          </label>
                          <textarea
                            rows={3}
                            value={newWordSearch.wordsText}
                            onChange={(e) => setNewWordSearch((p) => ({ ...p, wordsText: e.target.value }))}
                            className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
                        >
                          Publish Word Search
                        </button>
                      </form>
                    </div>

                    <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                      <h2 className="font-display text-base font-bold text-[#17243A]">
                        Verified Game Submissions ({leaderboard.history.length})
                      </h2>
                      {leaderboard.history.length === 0 ? (
                        <p className="text-sm text-[#526075]">No completed game rounds recorded yet.</p>
                      ) : (
                        <div className="divide-y divide-[#E3EAF3] max-h-64 overflow-y-auto">
                          {leaderboard.history.map((item) => (
                            <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                              <div>
                                <p className="font-semibold text-[#17243A]">{item.member_name}</p>
                                <p className="text-xs text-[#526075]">{item.game_title}</p>
                              </div>
                              <span className="font-mono tabular-nums font-bold text-[#123B78]">
                                {item.calculated_score} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </PageTransition>
        </main>
      </div>

      {/* Edit Family Modal */}
      <Modal
        open={Boolean(editingFamily)}
        onClose={() => setEditingFamily(null)}
        title={`Edit ${editingFamily?.name || 'Family'}`}
      >
        {editingFamily && (
          <form onSubmit={handleSaveFamily} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#526075] mb-1">Motto</label>
              <input
                type="text"
                value={editingFamily.motto}
                onChange={(e) => setEditingFamily((p) => (p ? { ...p, motto: e.target.value } : null))}
                className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#526075] mb-1">Description</label>
              <textarea
                rows={3}
                value={editingFamily.description}
                onChange={(e) => setEditingFamily((p) => (p ? { ...p, description: e.target.value } : null))}
                className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#526075] mb-1">Assign Family Leader</label>
              <select
                value={editingFamily.leader_id}
                onChange={(e) => setEditingFamily((p) => (p ? { ...p, leader_id: e.target.value } : null))}
                className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm bg-white"
              >
                <option value="">Not assigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.first_name} {u.last_name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
            >
              Save Family Changes
            </button>
          </form>
        )}
      </Modal>

      {/* Confirmation Dialog Modal */}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || 'Confirm Action'}
        maxWidth="max-w-sm"
      >
        {confirmAction && (
          <div className="space-y-4">
            <p className="text-sm text-[#526075]">{confirmAction.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-lg border border-[#E3EAF3] text-xs font-semibold text-[#526075]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await confirmAction.onConfirm();
                  setConfirmAction(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
