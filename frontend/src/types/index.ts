export type UserRole =
  | 'visitor'
  | 'member'
  | 'family_leader'
  | 'pastoral_leader'
  | 'admin'
  | 'super_admin';

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_staff?: boolean;
  is_superuser?: boolean;
  is_approved: number | boolean;
  is_email_verified: number | boolean;
  family_id: number | null;
  family_slug: string | null;
  family_name: string | null;
  family_color: string | null;
}

export interface Family {
  id: number;
  name: string;
  slug: string;
  color_name: string;
  color_hex: string;
  description: string;
  motto: string;
  banner_image: string;
  leader_id: number | null;
  leader_name: string | null;
  member_count: number;
  total_points: number;
}

export interface CurrentChaplain {
  id: number;
  full_name: string;
  official_title: string;
  introduction: string;
  biography: string;
  portrait_url: string;
  tenure_start: string;
  updated_at: string;
}

export interface HistoricalLeader {
  id: number;
  full_name: string;
  office_role: 'chaplain' | 'president' | 'vice_president' | 'secretary' | 'executive';
  office_title: string;
  years_of_service: string;
  tenure_start_year: number;
  tenure_end_year: number | null;
  description: string;
  portrait_url: string;
}

export interface EventItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  description: string;
  banner_url: string;
  venue: string;
  start_at: string;
  end_at: string;
  family_id: number | null;
  family_name: string | null;
  is_featured: number | boolean;
  registration_required: number | boolean;
  registration_count: number;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  category: string;
  summary: string;
  body: string;
  target_family_id: number | null;
  target_family_name: string | null;
  target_family_slug: string | null;
  publish_at: string;
  is_published: number | boolean;
}

export interface SiteImageSlot {
  key: string;
  label: string;
  group: string;
  description: string;
  default_url: string;
  /** Custom image URL from Cloudinary, or an empty string when none is set. */
  image_url: string;
  updated_at: string | null;
}

export interface MediaAlbum {
  id: number;
  title: string;
  slug: string;
  category: string;
  description: string;
  cover_image: string;
  items: Array<{
    id: number;
    album_id: number;
    media_type: 'image' | 'video';
    url: string;
    caption: string;
    created_at: string;
  }>;
}

export interface ResourceItem {
  id: number;
  title: string;
  category: 'bulletin' | 'study' | 'document' | 'fellowship';
  description: string;
  file_url: string;
  preview_text: string;
  download_count: number;
  created_at: string;
}

export interface SermonItem {
  id: number;
  title: string;
  speaker: string;
  sermon_date: string;
  scripture_references: string;
  series: string;
  description: string;
  audio_url: string;
  video_url: string;
  duration_minutes: number;
}

export interface DailyMannaItem {
  id: number;
  devotional_date: string;
  title: string;
  scripture_reference: string;
  scripture_text: string;
  reflection: string;
  prayer_points: string;
  author: string;
}

export interface BibleReadingPlan {
  id: number;
  title: string;
  description: string;
  total_days: number;
  days: Array<{
    id: number;
    day_number: number;
    passage: string;
    focus_note: string;
    is_completed: boolean;
  }>;
}

export interface MemberDirectoryEntry {
  id: number;
  user_id: number;
  full_name: string;
  email: string | null;
  phone: string | null;
  bio: string;
  avatar_url: string;
  membership_status: string;
  family_name: string | null;
  family_slug: string | null;
  family_color: string | null;
  department: string;
  role: UserRole;
  points: number;
}

export interface AttendanceSession {
  id: number;
  title: string;
  service_type: number;
  service_type_name: string;
  session_date: string;
  qr_token?: string;
  check_in_code?: string | null;
  qr_expires_at: string;
  is_qr_expired: boolean;
  is_open: boolean;
  status: 'open' | 'closed' | 'expired';
  is_active: number | boolean;
  total_present: number;
}

export interface MemberMeta {
  member_id: number;
  member_name: string;
  member_email: string;
  member_phone: string;
  member_role: UserRole;
  member_family_name: string;
  member_family_color: string;
  member_membership_status: string;
  member_department: string;
  member_avatar_url: string;
  member_joined_at: string | null;
  member_last_login: string | null;
}

export interface PrayerRequestItem extends MemberMeta {
  id: number;
  category: string;
  title: string;
  request_text: string;
  is_private: number | boolean;
  status: 'submitted' | 'praying' | 'answered';
  admin_followup_note: string;
  created_at: string;
  edited_at: string | null;
  has_updates: boolean;
}

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
  old_line: number | null;
  new_line: number | null;
}

export interface TestimonyItem extends MemberMeta {
  id: number;
  title: string;
  story: string;
  is_public_submission: number | boolean;
  moderation_status: 'pending' | 'approved' | 'rejected';
  reviewed_by_name: string;
  reviewed_at: string | null;
  created_at: string;
  previous_title: string;
  previous_story: string;
  edited_at: string | null;
  has_pending_edits: boolean;
  title_diff: DiffLine[];
  story_diff: DiffLine[];
}

export interface NotificationItem {
  id: number;
  category: string;
  title: string;
  message: string;
  action_url: string;
  is_read: number | boolean;
  created_at: string;
}

export interface PuzzleGame {
  id: number;
  title: string;
  category_name: string;
  difficulty: 'easy' | 'medium' | 'hard';
  time_limit_seconds: number;
  points_per_question: number;
  questions: Array<{
    id: number;
    prompt: string;
    answer_length: number;
    hint: string;
    scripture_reference: string;
  }>;
}

export interface WordSearchGame {
  id: number;
  title: string;
  category_name: string;
  difficulty: 'easy' | 'medium' | 'hard';
  grid_size: number;
  allow_backward: number | boolean;
  time_limit_seconds: number;
  points_per_word: number;
  words: Array<{ id: number; word: string; clue: string }>;
}

export interface PastoralRecord {
  id: number;
  member_id: number;
  member_name: string;
  assigned_leader_id: number | null;
  assigned_leader_name: string | null;
  reason: string;
  status: 'open' | 'in_progress' | 'resolved';
  private_notes: string;
  follow_up_date: string | null;
  updated_at: string;
  activities: Array<{ id: number; actor_name: string; note: string; created_at: string }>;
}
