import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const DB_DIR = path.resolve(process.cwd(), '.preview-db');
const DB_PATH = path.join(DB_DIR, 'cyf_avmcc.sqlite');
const SIGNING_KEY = process.env.SESSION_SIGNING_KEY || crypto.randomBytes(32).toString('hex');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      is_email_verified INTEGER NOT NULL DEFAULT 1,
      is_approved INTEGER NOT NULL DEFAULT 1,
      reset_token TEXT DEFAULT '',
      reset_expires_at TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS families (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      color_name TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      description TEXT NOT NULL,
      motto TEXT NOT NULL DEFAULT '',
      banner_image TEXT NOT NULL DEFAULT '',
      leader_id INTEGER REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS member_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      family_id INTEGER REFERENCES families(id) ON DELETE SET NULL,
      phone TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      membership_status TEXT NOT NULL DEFAULT 'active',
      birthday TEXT DEFAULT NULL,
      show_birthday_publicly INTEGER NOT NULL DEFAULT 1,
      wedding_anniversary TEXT DEFAULT NULL,
      show_anniversary_publicly INTEGER NOT NULL DEFAULT 0,
      department TEXT NOT NULL DEFAULT '',
      points INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      target_model TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS current_chaplain (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      official_title TEXT NOT NULL,
      introduction TEXT NOT NULL,
      biography TEXT NOT NULL,
      portrait_url TEXT NOT NULL DEFAULT '',
      tenure_start TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS historical_leadership (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      office_role TEXT NOT NULL,
      office_title TEXT NOT NULL,
      years_of_service TEXT NOT NULL,
      tenure_start_year INTEGER NOT NULL,
      tenure_end_year INTEGER,
      description TEXT NOT NULL DEFAULT '',
      portrait_url TEXT NOT NULL DEFAULT '',
      is_archived INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Fellowship',
      description TEXT NOT NULL,
      banner_url TEXT NOT NULL DEFAULT '',
      venue TEXT NOT NULL,
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      family_id INTEGER REFERENCES families(id) ON DELETE SET NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      registration_required INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      guest_name TEXT NOT NULL DEFAULT '',
      guest_email TEXT NOT NULL DEFAULT '',
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Fellowship',
      summary TEXT NOT NULL,
      body TEXT NOT NULL,
      target_family_id INTEGER REFERENCES families(id) ON DELETE SET NULL,
      publish_at TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      default_day TEXT NOT NULL DEFAULT 'Sunday',
      default_time TEXT NOT NULL DEFAULT '16:00',
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      service_type_id INTEGER NOT NULL REFERENCES service_types(id) ON DELETE RESTRICT,
      session_date TEXT NOT NULL,
      qr_token TEXT NOT NULL UNIQUE,
      qr_expires_at TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      family_id INTEGER REFERENCES families(id) ON DELETE SET NULL,
      method TEXT NOT NULL DEFAULT 'qr_scan',
      marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      checked_in_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(session_id, member_id)
    );

    CREATE TABLE IF NOT EXISTS media_albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Events',
      description TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      album_id INTEGER NOT NULL REFERENCES media_albums(id) ON DELETE CASCADE,
      media_type TEXT NOT NULL DEFAULT 'image',
      url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'bulletin',
      description TEXT NOT NULL DEFAULT '',
      file_url TEXT NOT NULL DEFAULT '',
      preview_text TEXT NOT NULL DEFAULT '',
      download_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sermons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      speaker TEXT NOT NULL,
      sermon_date TEXT NOT NULL,
      scripture_references TEXT NOT NULL,
      series TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      audio_url TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 45
    );

    CREATE TABLE IF NOT EXISTS daily_manna (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      devotional_date TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      scripture_reference TEXT NOT NULL,
      scripture_text TEXT NOT NULL,
      reflection TEXT NOT NULL,
      prayer_points TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'CYF AVMCC Editorial'
    );

    CREATE TABLE IF NOT EXISTS bible_reading_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      total_days INTEGER NOT NULL DEFAULT 7,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bible_reading_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER NOT NULL REFERENCES bible_reading_plans(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL,
      passage TEXT NOT NULL,
      focus_note TEXT NOT NULL DEFAULT '',
      UNIQUE(plan_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS member_reading_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reading_day_id INTEGER NOT NULL REFERENCES bible_reading_days(id) ON DELETE CASCADE,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, reading_day_id)
    );

    CREATE TABLE IF NOT EXISTS prayer_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'Personal',
      title TEXT NOT NULL,
      request_text TEXT NOT NULL,
      is_private INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'submitted',
      admin_followup_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS testimonies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      story TEXT NOT NULL,
      is_public_submission INTEGER NOT NULL DEFAULT 1,
      moderation_status TEXT NOT NULL DEFAULT 'pending',
      reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'announcement',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      action_url TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      email_events INTEGER NOT NULL DEFAULT 1,
      email_announcements INTEGER NOT NULL DEFAULT 1,
      email_celebrations INTEGER NOT NULL DEFAULT 1,
      email_games INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS puzzle_games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category_name TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'easy',
      time_limit_seconds INTEGER NOT NULL DEFAULT 180,
      points_per_question INTEGER NOT NULL DEFAULT 25,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS puzzle_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      puzzle_id INTEGER NOT NULL REFERENCES puzzle_games(id) ON DELETE CASCADE,
      prompt TEXT NOT NULL,
      answer TEXT NOT NULL,
      hint TEXT NOT NULL DEFAULT '',
      scripture_reference TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS word_search_games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category_name TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'easy',
      grid_size INTEGER NOT NULL DEFAULT 12,
      allow_backward INTEGER NOT NULL DEFAULT 1,
      time_limit_seconds INTEGER NOT NULL DEFAULT 240,
      points_per_word INTEGER NOT NULL DEFAULT 20,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS word_search_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES word_search_games(id) ON DELETE CASCADE,
      word TEXT NOT NULL,
      clue TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS game_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      family_id INTEGER REFERENCES families(id) ON DELETE SET NULL,
      game_type TEXT NOT NULL,
      game_id INTEGER NOT NULL,
      game_title TEXT NOT NULL,
      correct_count INTEGER NOT NULL,
      total_items INTEGER NOT NULL,
      elapsed_seconds INTEGER NOT NULL,
      hints_used INTEGER NOT NULL,
      calculated_score INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pastoral_followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assigned_leader_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      private_notes TEXT NOT NULL DEFAULT '',
      follow_up_date TEXT DEFAULT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pastoral_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL REFERENCES pastoral_followups(id) ON DELETE CASCADE,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      read_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      church_name TEXT NOT NULL DEFAULT 'AVMCC',
      fellowship_name TEXT NOT NULL DEFAULT 'CYF AVMCC',
      tagline TEXT NOT NULL DEFAULT 'God is working. In us, with us and through us.',
      service_times TEXT NOT NULL DEFAULT 'Sundays 4:00 PM · Wednesdays 5:30 PM',
      venue TEXT NOT NULL DEFAULT 'AVMCC Main Sanctuary',
      contact_email TEXT NOT NULL DEFAULT 'info@cyfavmcc.org',
      contact_phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      facebook_url TEXT NOT NULL DEFAULT '',
      instagram_url TEXT NOT NULL DEFAULT '',
      youtube_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_images (
      key TEXT PRIMARY KEY,
      image_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS prayer_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      bible_reference TEXT NOT NULL DEFAULT '',
      prayer_date TEXT NOT NULL DEFAULT (date('now')),
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      points_threshold INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS game_sessions (
      session_key TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_type TEXT NOT NULL,
      game_id INTEGER NOT NULL,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      hints_used INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Ensure newer columns exist on pre-existing preview SQLite files
  const safeAlter = (sql: string) => {
    try { db.exec(sql); } catch { /* column already exists */ }
  };
  safeAlter("ALTER TABLE contact_messages ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE contact_messages ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE contact_messages ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE contact_messages ADD COLUMN read_at TEXT DEFAULT NULL");
  safeAlter("ALTER TABLE attendance_sessions ADD COLUMN check_in_code TEXT DEFAULT NULL");
  safeAlter("ALTER TABLE events ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1");
  safeAlter("ALTER TABLE sermons ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1");
  safeAlter("ALTER TABLE resources ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1");
  safeAlter("ALTER TABLE daily_manna ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1");
  safeAlter("ALTER TABLE media_albums ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1");
  safeAlter("ALTER TABLE families ADD COLUMN months TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE announcements ADD COLUMN image_url TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE announcements ADD COLUMN author_id INTEGER DEFAULT NULL");
  safeAlter("INSERT OR IGNORE INTO site_settings (id) VALUES (1)");
  const achCount = (db.prepare('SELECT COUNT(*) as c FROM achievements').get() as { c: number }).c;
  if (achCount === 0) {
    const insAch = db.prepare('INSERT INTO achievements (name, description, points_threshold) VALUES (?, ?, ?)');
    insAch.run('First Steps', 'Earned your first 25 fellowship game points.', 25);
    insAch.run('Scripture Seeker', 'Reached 100 points across Bible puzzles and word searches.', 100);
    insAch.run('Faithful Scholar', 'Accumulated 250 points in fellowship games.', 250);
  }

  // Remove only legacy generated placeholder paths; preserve all admin-uploaded images.
  db.exec(`
    UPDATE families SET banner_image = '' WHERE banner_image LIKE '%17968813%' OR banner_image LIKE '/src/assets/images/%';
    UPDATE current_chaplain SET portrait_url = '' WHERE portrait_url LIKE '%17968813%' OR portrait_url LIKE '/src/assets/images/%';
    UPDATE historical_leadership SET portrait_url = '' WHERE portrait_url LIKE '%17968813%' OR portrait_url LIKE '/src/assets/images/%';
    UPDATE events SET banner_url = '' WHERE banner_url LIKE '%17968813%' OR banner_url LIKE '/src/assets/images/%';
    UPDATE media_albums SET cover_image = '' WHERE cover_image LIKE '%17968813%' OR cover_image LIKE '/src/assets/images/%';
    UPDATE media_items SET url = '' WHERE url LIKE '%17968813%' OR url LIKE '/src/assets/images/%';
    DELETE FROM site_images WHERE image_url LIKE '%17968813%' OR image_url LIKE '/src/assets/images/%';
  `);
}

function seedInitialData() {
  const familyCount = (db.prepare('SELECT COUNT(*) as c FROM families').get() as { c: number }).c;
  if (familyCount === 0) {
    const insertFamily = db.prepare(`
      INSERT INTO families (name, slug, color_name, color_hex, description, motto, banner_image)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertFamily.run(
      'Agape Family',
      'agape',
      'Dark Green',
      '#166534',
      'Agape Family reflects the unconditional love of Christ, building a community where every member is welcomed, loved, and discipled.',
      'Love in action',
      ''
    );
    insertFamily.run(
      "Lord's Favour Family",
      'lords-favour',
      'Yellow',
      '#EAB308',
      "Lord's Favour Family celebrates the grace of God at work in everyday life and encourages members to walk in His favour and purpose.",
      'Favored to flourish',
      ''
    );
    insertFamily.run(
      'Faith Family',
      'faith',
      'Red',
      '#DC2626',
      'Faith Family nurtures a Christ-centred faith through prayer, the Word, and fellowship, helping members grow strong in the Lord.',
      'Rooted and built up in Him',
      ''
    );
    insertFamily.run(
      'Triumphant Family',
      'triumphant',
      'Blue',
      '#1D4ED8',
      'Triumphant Family keeps Christ at the centre of everything, gathering to worship, serve, and reach others with the gospel.',
      'Christ at the centre',
      ''
    );
  }

  // Keep pre-existing preview SQLite rows aligned with canonical Django migrations (preserve IDs)
  const officialFamilies = [
    { oldSlug: 'agape', slug: 'agape', name: 'Agape Family', colorName: 'Dark Green', colorHex: '#166534', months: 'January – March' },
    { oldSlug: 'gods-favor', slug: 'lords-favour', name: "Lord's Favour Family", colorName: 'Yellow', colorHex: '#EAB308', months: 'April – June' },
    { oldSlug: 'jesus', slug: 'triumphant', name: 'Triumphant Family', colorName: 'Blue', colorHex: '#1D4ED8', months: 'July – September' },
    { oldSlug: 'faith', slug: 'faith', name: 'Faith Family', colorName: 'Red', colorHex: '#DC2626', months: 'October – December' },
  ];
  for (const fam of officialFamilies) {
    const existsCanonical = db.prepare('SELECT id FROM families WHERE slug = ?').get(fam.slug);
    if (!existsCanonical) {
      db.prepare('UPDATE families SET slug = ? WHERE slug = ?').run(fam.slug, fam.oldSlug);
    }
    db.prepare(
      'UPDATE families SET name = ?, color_name = ?, color_hex = ?, months = ? WHERE slug = ?'
    ).run(fam.name, fam.colorName, fam.colorHex, fam.months, fam.slug);
  }

  const chaplainCount = (db.prepare('SELECT COUNT(*) as c FROM current_chaplain').get() as { c: number }).c;
  if (chaplainCount === 0) {
    db.prepare(`
      INSERT INTO current_chaplain (full_name, official_title, introduction, biography, portrait_url, tenure_start)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      'CYF AVMCC Chaplain (Editable in Admin)',
      'Youth Chaplain, Cathedral Youth Fellowship AVMCC',
      'Guiding young believers into mature discipleship, authentic fellowship, and purposeful service.',
      'This profile holds the current active Chaplaincy office for CYF AVMCC. Administrators can update the current Chaplain name, title, portrait, and biography at any time from the Admin Dashboard without altering or overwriting past Chaplain records in the Leadership Archive.',
      '',
      '2025-01-01'
    );
  }
  db.prepare(
    "UPDATE current_chaplain SET official_title = REPLACE(official_title, 'Christian Youth Fellowship', 'Cathedral Youth Fellowship') WHERE official_title LIKE '%Christian Youth Fellowship%'"
  ).run();
  db.prepare(
    "UPDATE site_settings SET fellowship_name = REPLACE(fellowship_name, 'Christian Youth Fellowship', 'Cathedral Youth Fellowship') WHERE fellowship_name LIKE '%Christian Youth Fellowship%'"
  ).run();

  const leadershipCount = (db.prepare('SELECT COUNT(*) as c FROM historical_leadership').get() as { c: number }).c;
  if (leadershipCount === 0) {
    const ins = db.prepare(`
      INSERT INTO historical_leadership (full_name, office_role, office_title, years_of_service, tenure_start_year, tenure_end_year, description, portrait_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    ins.run(
      'Past Chaplain Record (Archive Slot)',
      'chaplain',
      'Fellowship Chaplain',
      '2021 – 2024',
      2021,
      2024,
      'Historical chaplaincy stewardship record preserved separately from the current Chaplain table. Replace with verified historical records via Admin Dashboard.',
      ''
    );
    ins.run(
      'Past President Record (Archive Slot)',
      'president',
      'CYF President',
      '2022 – 2024',
      2022,
      2024,
      'Historical fellowship presidency tenure record preserved in the CYF AVMCC Leadership Archive.',
      ''
    );
    ins.run(
      'Past Vice President Record (Archive Slot)',
      'vice_president',
      'CYF Vice President',
      '2022 – 2024',
      2022,
      2024,
      'Historical vice-presidential stewardship record overseeing family coordination and outreach.',
      ''
    );
    ins.run(
      'Past Secretary Record (Archive Slot)',
      'secretary',
      'General Secretary',
      '2022 – 2024',
      2022,
      2024,
      'Historical secretarial tenure safeguarding fellowship minutes, membership records, and bulletins.',
      ''
    );
  }

  const eventCount = (db.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number }).c;
  if (eventCount === 0) {
    const insEv = db.prepare(`
      INSERT INTO events (title, slug, category, description, banner_url, venue, start_at, end_at, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insEv.run(
      'Annual Youth Empowerment & Word Summit',
      'annual-youth-summit',
      'Conference',
      'A three-day gathering of worship, scriptural teaching, family workshops, and intercession centered on God working in us, with us, and through us.',
      '',
      'AVMCC Main Sanctuary',
      '2027-02-14T09:00:00Z',
      '2027-02-16T18:00:00Z',
      1
    );
    insEv.run(
      'United Families Worship Evening',
      'united-families-worship',
      'Worship',
      'All four CYF families—Agape, God’s Favor, Faith, and Jesus—come together for an acoustic evening of praise, testimony, and prayer.',
      '',
      'AVMCC Youth Chapel',
      '2027-01-18T17:00:00Z',
      '2027-01-18T20:00:00Z',
      0
    );
    insEv.run(
      'Discipleship & Leadership Retreat',
      'discipleship-retreat',
      'Retreat',
      'Focused weekend retreat equipping family leaders and members in spiritual disciplines, Bible study methods, and pastoral care.',
      '',
      'AVMCC Retreat Grounds',
      '2026-09-10T08:00:00Z',
      '2026-09-12T16:00:00Z',
      0
    );
  }

  const annCount = (db.prepare('SELECT COUNT(*) as c FROM announcements').get() as { c: number }).c;
  if (annCount === 0) {
    const insAnn = db.prepare(`
      INSERT INTO announcements (title, category, summary, body, publish_at, is_published)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insAnn.run(
      'Weekly Bible Study & Family Check-In Schedule',
      'Fellowship',
      'Midweek Scripture study resumes across all four CYF families this Wednesday at 5:30 PM.',
      'All members are encouraged to gather with their assigned families—Agape, God’s Favor, Faith, or Jesus—for this week’s interactive study on Colossians 3. QR attendance check-in opens 20 minutes prior to service.',
      '2026-12-08T08:00:00Z'
    );
    insAnn.run(
      'New Member Orientation & Family Placement',
      'Membership',
      'First-time visitors and new converts are invited to our welcome fellowship orientation.',
      'If you recently joined CYF AVMCC, complete your member profile after signing in so our pastoral team can connect you with your family leader and upcoming orientation session.',
      '2026-12-05T08:00:00Z'
    );
    insAnn.run(
      'Call for Choir & Media Service Volunteers',
      'Service',
      'Applications are open for youth choir, photography, and sanctuary technical teams.',
      'Serve alongside fellow youth in worship leadership, livestreaming, and memory preservation. Reach out via the Contact page or your family dashboard.',
      '2026-12-01T08:00:00Z'
    );
  }

  const serviceCount = (db.prepare('SELECT COUNT(*) as c FROM service_types').get() as { c: number }).c;
  if (serviceCount === 0) {
    db.prepare('INSERT INTO service_types (name, default_day, default_time, description) VALUES (?, ?, ?, ?)').run(
      'Sunday Youth Fellowship',
      'Sunday',
      '16:00',
      'Weekly Sunday evening worship, word, and family fellowship.'
    );
    db.prepare('INSERT INTO service_types (name, default_day, default_time, description) VALUES (?, ?, ?, ?)').run(
      'Midweek Bible Study',
      'Wednesday',
      '17:30',
      'Verse-by-verse Bible study and prayer gathering.'
    );
  }

  const sessionCount = (db.prepare('SELECT COUNT(*) as c FROM attendance_sessions').get() as { c: number }).c;
  if (sessionCount === 0) {
    const svc = db.prepare('SELECT id FROM service_types LIMIT 1').get() as { id: number };
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO attendance_sessions (title, service_type_id, session_date, qr_token, qr_expires_at, is_active)
      VALUES (?, ?, date('now'), ?, ?, 1)
    `).run('Sunday Youth Fellowship Service', svc.id, `CYF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`, expires);
  }

  const albumCount = (db.prepare('SELECT COUNT(*) as c FROM media_albums').get() as { c: number }).c;
  if (albumCount === 0) {
    const insAlb = db.prepare('INSERT INTO media_albums (title, slug, category, description, cover_image) VALUES (?, ?, ?, ?, ?)');
    insAlb.run('Sanctuary Worship Nights', 'sanctuary-worship', 'Worship', 'Evening praise and sanctuary worship moments.', '');
    insAlb.run('Bible Study & Small Groups', 'bible-study-groups', 'Fellowship', 'Interactive Scripture reflections in small circles.', '');
    insAlb.run('Annual Youth Retreat', 'annual-retreat', 'Retreats', 'Outdoor fellowship, workshops, and shared meals.', '');
    insAlb.run('Youth Empowerment Conference', 'youth-conference', 'Conferences', 'Sanctuary keynote sessions and united choir ministry.', '');
  }

  const resCount = (db.prepare('SELECT COUNT(*) as c FROM resources').get() as { c: number }).c;
  if (resCount === 0) {
    const insRes = db.prepare('INSERT INTO resources (title, category, description, file_url, preview_text) VALUES (?, ?, ?, ?, ?)');
    insRes.run(
      'CYF AVMCC Weekly Fellowship Bulletin',
      'bulletin',
      'Order of service, weekly announcements, family roster, and prayer focus points.',
      '/api/v1/resources/1/download-text',
      'CYF AVMCC WEEKLY BULLETIN\nTheme: God is working. In us, with us and through us (Philippians 2:13).\n\nOrder of Fellowship:\n1. Opening Praise & Worship\n2. Family Announcements & Welcome\n3. Word Exposition & Discussion\n4. Intercessory Prayer\n5. Benediction & Family Connect'
    );
    insRes.run(
      'Foundations of Christian Discipleship Study Guide',
      'study',
      'Four-week small group curriculum covering prayer, Scripture meditation, and spiritual gifts.',
      '/api/v1/resources/2/download-text',
      'FOUNDATIONS OF CHRISTIAN DISCIPLESHIP\nWeek 1: Identity in Christ (Ephesians 1:3-14)\nWeek 2: Walking in Love & Unity (1 John 4:7-12)\nWeek 3: Building Faith Through the Word (Romans 10:17)\nWeek 4: Serving with Excellence (Colossians 3:23-24)'
    );
    insRes.run(
      'CYF Member & Family Charter Handbook',
      'document',
      'Overview of our four families (Agape, God’s Favor, Faith, Jesus), leadership roles, and member commitments.',
      '/api/v1/resources/3/download-text',
      'CYF AVMCC MEMBER HANDBOOK\nMission: Raising Christ-centered youth anchored in faith, unity, love, and service.\nFamilies: Agape (Yellow), God’s Favor (Red), Faith (Green), Jesus (Blue).'
    );
  }

  const sermonCount = (db.prepare('SELECT COUNT(*) as c FROM sermons').get() as { c: number }).c;
  if (sermonCount === 0) {
    const insSer = db.prepare(`
      INSERT INTO sermons (title, speaker, sermon_date, scripture_references, series, description, duration_minutes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insSer.run(
      'God Working In Us, With Us, and Through Us',
      'CYF AVMCC Chaplain',
      '2026-12-06',
      'Philippians 2:12-16; Ephesians 3:20',
      'Our Official Mandate',
      'Exploring how God initiates spiritual transformation within our hearts, walks beside us in fellowship, and multiplies His grace through our service.',
      42
    );
    insSer.run(
      'Anchored in Steadfast Love',
      'Youth Leadership Desk',
      '2026-11-29',
      '1 Corinthians 13:1-13; John 13:34-35',
      'Pillars of Fellowship',
      'Why genuine agape love remains the unmistakable mark of a vibrant Christian youth community.',
      38
    );
    insSer.run(
      'Faith That Builds Beyond Fear',
      'CYF AVMCC Chaplain',
      '2026-11-22',
      'Hebrews 11:1-6; Joshua 1:7-9',
      'Pillars of Fellowship',
      'Practical lessons from Scripture on stepping out in obedience during university, career, and ministry transitions.',
      46
    );
  }

  const mannaCount = (db.prepare('SELECT COUNT(*) as c FROM daily_manna').get() as { c: number }).c;
  if (mannaCount === 0) {
    const insM = db.prepare(`
      INSERT INTO daily_manna (devotional_date, title, scripture_reference, scripture_text, reflection, prayer_points, author)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insM.run(
      new Date().toISOString().slice(0, 10),
      'Strengthened for Every Good Work',
      'Philippians 2:13',
      'For it is God who works in you both to will and to do for His good pleasure.',
      'Our effectiveness in fellowship, academics, and vocation does not rest on fleeting human willpower alone. God actively shapes our desires and supplies the grace to carry out His purpose.',
      '1. Thank God for His steady work within your heart today.\n2. Ask for clarity and boldness to serve someone in your CYF family this week.\n3. Pray for unity across Agape, God’s Favor, Faith, and Jesus families.',
      'CYF AVMCC Devotional Team'
    );
    insM.run(
      '2026-12-08',
      'Light in a Generation',
      '1 Timothy 4:12',
      'Let no one despise your youth, but be an example to the believers in word, in conduct, in love, in spirit, in faith, in purity.',
      'Youth is never a waiting room for spiritual maturity. Right now, your integrity, speech, and compassion set an unmistakable example inside and outside the church.',
      '1. Pray for grace to speak truth with kindness.\n2. Commit your daily decisions to Christlike excellence.',
      'CYF AVMCC Devotional Team'
    );
  }

  const planCount = (db.prepare('SELECT COUNT(*) as c FROM bible_reading_plans').get() as { c: number }).c;
  if (planCount === 0) {
    const p = db.prepare('INSERT INTO bible_reading_plans (title, description, total_days) VALUES (?, ?, ?)').run(
      '7-Day Walk in Philippians & Colossians',
      'A focused one-week Scripture reading journey exploring joy, humility, unity, and steadfast faith in Christ.',
      7
    );
    const days = [
      [1, 'Philippians 1:1–18', 'Gratitude and confidence in God’s ongoing work'],
      [2, 'Philippians 2:1–18', 'Humility, unity, and shining as lights'],
      [3, 'Philippians 3:7–21', 'Pressing toward the upward call in Christ'],
      [4, 'Philippians 4:4–13', 'Peace that guards heart and mind'],
      [5, 'Colossians 1:9–23', 'Supremacy of Christ and spiritual wisdom'],
      [6, 'Colossians 2:6–15', 'Rooted and built up in Him'],
      [7, 'Colossians 3:12–24', 'Clothed in compassion, peace, and service'],
    ];
    const insDay = db.prepare('INSERT INTO bible_reading_days (plan_id, day_number, passage, focus_note) VALUES (?, ?, ?, ?)');
    for (const [d, passage, note] of days) {
      insDay.run(p.lastInsertRowid, d, passage, note);
    }
  }

  const puzzleCount = (db.prepare('SELECT COUNT(*) as c FROM puzzle_games').get() as { c: number }).c;
  if (puzzleCount === 0) {
    const p1 = db.prepare(
      'INSERT INTO puzzle_games (title, category_name, difficulty, time_limit_seconds, points_per_question) VALUES (?, ?, ?, ?, ?)'
    ).run('Foundations of Scripture & Fellowship', 'Scripture', 'easy', 180, 25);
    const insQ = db.prepare(
      'INSERT INTO puzzle_questions (puzzle_id, prompt, answer, hint, scripture_reference) VALUES (?, ?, ?, ?, ?)'
    );
    insQ.run(p1.lastInsertRowid, 'Which epistle contains "God who works in you both to will and to do"?', 'PHILIPPIANS', 'Written by Paul to the church at Philippi', 'Philippians 2:13');
    insQ.run(p1.lastInsertRowid, 'Who was the young pastor instructed "Let no one despise your youth"?', 'TIMOTHY', 'Paul’s spiritual son and co-worker', '1 Timothy 4:12');
    insQ.run(p1.lastInsertRowid, 'What Greek word means selfless, unconditional Christian love (and names a CYF family)?', 'AGAPE', 'Starts with A, 5 letters', '1 Corinthians 13');
    insQ.run(p1.lastInsertRowid, 'In Hebrews 11:1, what is "the substance of things hoped for, the evidence of things not seen"?', 'FAITH', 'Also the name of the Green CYF family', 'Hebrews 11:1');

    const p2 = db.prepare(
      'INSERT INTO puzzle_games (title, category_name, difficulty, time_limit_seconds, points_per_question) VALUES (?, ?, ?, ?, ?)'
    ).run('Bible Characters & Courage', 'Bible Characters', 'medium', 210, 30);
    insQ.run(p2.lastInsertRowid, 'Who led Israel across the Jordan River with the charge to be strong and courageous?', 'JOSHUA', 'Succeeded Moses', 'Joshua 1:9');
    insQ.run(p2.lastInsertRowid, 'Which queen risked her life saying "If I perish, I perish" to save her people?', 'ESTHER', 'Book named after her', 'Esther 4:16');
    insQ.run(p2.lastInsertRowid, 'Who stood before Goliath declaring the battle belongs to the Lord?', 'DAVID', 'Shepherd and psalmist', '1 Samuel 17:47');
    insQ.run(p2.lastInsertRowid, 'Which disciple walked briefly on water toward Jesus on the Sea of Galilee?', 'PETER', 'Also known as Simon Cephas', 'Matthew 14:29');

    const p3 = db.prepare(
      'INSERT INTO puzzle_games (title, category_name, difficulty, time_limit_seconds, points_per_question) VALUES (?, ?, ?, ?, ?)'
    ).run('Gospel History & Wisdom', 'Christian Knowledge', 'hard', 240, 40);
    insQ.run(p3.lastInsertRowid, 'On which island was John exiled when he received the Book of Revelation?', 'PATMOS', 'Six-letter Aegean island', 'Revelation 1:9');
    insQ.run(p3.lastInsertRowid, 'Which city was the first place believers were called Christians?', 'ANTIOCH', 'In Syria', 'Acts 11:26');
    insQ.run(p3.lastInsertRowid, 'Who interpreted Nebuchadnezzar’s dream of the statue in Babylon?', 'DANIEL', 'Served faithfully alongside Hananiah, Mishael, and Azariah', 'Daniel 2');
  }

  const wsCount = (db.prepare('SELECT COUNT(*) as c FROM word_search_games').get() as { c: number }).c;
  if (wsCount === 0) {
    const w1 = db.prepare(
      'INSERT INTO word_search_games (title, category_name, difficulty, grid_size, allow_backward, time_limit_seconds, points_per_word) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('Fruits & Pillars of Fellowship', 'Christian Knowledge', 'easy', 10, 0, 240, 20);
    const insW = db.prepare('INSERT INTO word_search_words (game_id, word, clue) VALUES (?, ?, ?)');
    for (const [word, clue] of [
      ['AGAPE', 'Selfless Christian love'],
      ['FAITH', 'Trust in God’s promises'],
      ['GRACE', 'Unmerited favor of God'],
      ['PEACE', 'Wholeness guarded by Christ'],
      ['UNITY', 'Oneness across the fellowship'],
      ['PRAYER', 'Direct communion with God'],
    ]) {
      insW.run(w1.lastInsertRowid, word, clue);
    }

    const w2 = db.prepare(
      'INSERT INTO word_search_games (title, category_name, difficulty, grid_size, allow_backward, time_limit_seconds, points_per_word) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('Disciples & Early Church', 'Bible Stories', 'medium', 12, 1, 300, 25);
    for (const [word, clue] of [
      ['MATTHEW', 'First Gospel writer'],
      ['BARNABAS', 'Son of encouragement'],
      ['STEPHEN', 'Full of faith and power'],
      ['LYDIA', 'Host of the church in Philippi'],
      ['TIMOTHY', 'Young pastoral leader'],
      ['GOSPEL', 'Good news of Christ'],
      ['WORSHIP', 'Honoring God in spirit and truth'],
    ]) {
      insW.run(w2.lastInsertRowid, word, clue);
    }
  }
}

initSchema();
seedInitialData();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function normalizeEmail(input: unknown): string {
  return String(input ?? '').trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return email.length > 0 && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(email);
}

function normalizePhone(input: unknown): string {
  let digits = String(input ?? '').trim().replace(/[^0-9+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.length === 13 && digits.startsWith('234')) digits = '0' + digits.slice(3);
  else if (digits.length === 10 && '789'.includes(digits[0])) digits = '0' + digits;
  return digits;
}

function phoneError(input: unknown): string | null {
  const digits = normalizePhone(input);
  if (!digits) return null;
  if (digits.length > 11) return 'Phone number must not be more than 11 digits.';
  if (!/^0(70|71|80|81|90|91)\d{8}$/.test(digits)) {
    return 'Enter a valid 11-digit Nigerian phone number, for example 08031234567.';
  }
  return null;
}

function passwordError(input: unknown): string | null {
  const password = String(input ?? '');
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password must not be more than 128 characters.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

function frontendBaseUrl(req: Request): string {
  const origin = String(req.headers.origin || '').trim();
  if (origin) return origin.replace(/\/+$/, '');
  const configured = String(process.env.FRONTEND_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  return `http://localhost:${PORT}`;
}

async function sendResetEmail(email: string, resetUrl: string): Promise<boolean> {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  const from = String(process.env.EMAIL_FROM || 'CYF AVMCC <onboarding@resend.dev>').trim();
  if (!apiKey) {
    console.log(`[password-reset] Link for ${email}: ${resetUrl}`);
    return false;
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your CYF AVMCC password',
        text:
          'We received a request to reset your CYF AVMCC password.\n' +
          'Open this link to choose a new password. The link expires in 2 hours:\n\n' +
          `${resetUrl}\n\n` +
          'If you did not request this, ignore this email. Your password will not change.',
      }),
    });
    if (!response.ok) throw new Error(`Email provider responded with ${response.status}`);
    return true;
  } catch (error) {
    console.error('[password-reset] Email delivery failed:', error);
    console.log(`[password-reset] Link for ${email}: ${resetUrl}`);
    return false;
  }
}

function signToken(payload: { uid: number; role: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { uid: number; role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

interface AuthUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: string;
  is_approved: number;
  is_email_verified: number;
  family_id: number | null;
  family_slug: string | null;
  family_name: string | null;
  family_color: string | null;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser | null;
  authViaCookie?: boolean;
}

function getUserById(id: number): AuthUser | null {
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.username, u.first_name, u.last_name, u.role, u.is_approved, u.is_email_verified,
              mp.family_id, f.slug as family_slug, f.name as family_name, f.color_hex as family_color
       FROM users u
       LEFT JOIN member_profiles mp ON mp.user_id = u.id
       LEFT JOIN families f ON f.id = mp.family_id
       WHERE u.id = ?`
    )
    .get(id) as AuthUser | undefined;
  return row || null;
}

function attachAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = '';
  let viaCookie = false;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.cyf_session) {
      token = cookies.cyf_session;
      viaCookie = true;
    }
  }
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.authUser = getUserById(payload.uid);
      req.authViaCookie = viaCookie;
    }
  }
  next();
}

function requireOriginCheckIfCookie(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.authViaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return res.status(403).json({ detail: 'Origin mismatch.' });
        }
      } catch {
        return res.status(403).json({ detail: 'Invalid Origin header.' });
      }
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) return res.status(401).json({ detail: 'Authentication required.' });
  if (!req.authUser.is_approved) return res.status(403).json({ detail: 'Account awaiting administrator approval.' });
  next();
}

function requireRoles(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) return res.status(401).json({ detail: 'Authentication required.' });
    if (!roles.includes(req.authUser.role)) return res.status(403).json({ detail: 'Insufficient permissions.' });
    next();
  };
}

function setSessionCookie(res: Response, token: string) {
  res.cookie('cyf_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function logAudit(actorId: number | null, action: string, targetModel: string, targetId: string | number = '', metadata: unknown = {}) {
  db.prepare('INSERT INTO audit_logs (actor_id, action, target_model, target_id, metadata) VALUES (?, ?, ?, ?, ?)').run(
    actorId,
    action,
    targetModel,
    String(targetId),
    JSON.stringify(metadata)
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));
  app.use(attachAuth as express.RequestHandler);
  app.use(requireOriginCheckIfCookie as express.RequestHandler);

  const api = express.Router();

  // --- Auth & Bootstrap ---
  api.get('/auth/bootstrap-status/', (_req, res) => {
    const adminCount = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role IN ('admin', 'super_admin')").get() as { c: number }).c;
    res.json({
      has_admin: adminCount > 0,
      passcode_configured: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
    });
  });

  api.post('/auth/bootstrap-admin/', (req, res) => {
    const { email, first_name, last_name, password, passcode } = req.body || {};
    const configuredPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const adminCount = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role IN ('admin', 'super_admin')").get() as { c: number }).c;

    if (configuredPasscode) {
      if (!passcode || passcode !== configuredPasscode) {
        return res.status(403).json({ detail: 'Invalid administrator setup passcode.' });
      }
    } else if (adminCount > 0) {
      return res.status(403).json({ detail: 'Administrator account has already been claimed.' });
    }

    if (!email || !password || String(password).length < 8) {
      return res.status(400).json({ detail: 'Valid email and password (8+ chars) are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as { id: number } | undefined;
    let uid: number;
    if (existing) {
      db.prepare("UPDATE users SET password_hash = ?, role = 'super_admin', is_approved = 1 WHERE id = ?").run(
        hashPassword(String(password)),
        existing.id
      );
      uid = existing.id;
    } else {
      const username = cleanEmail.split('@')[0] + '_' + crypto.randomBytes(2).toString('hex');
      const result = db
        .prepare('INSERT INTO users (email, username, first_name, last_name, password_hash, role, is_approved) VALUES (?, ?, ?, ?, ?, ?, 1)')
        .run(cleanEmail, username, String(first_name || 'Fellowship'), String(last_name || 'Administrator'), hashPassword(String(password)), 'super_admin');
      uid = Number(result.lastInsertRowid);
      const jesusFamily = db.prepare("SELECT id FROM families WHERE slug = 'jesus'").get() as { id: number } | undefined;
      db.prepare('INSERT INTO member_profiles (user_id, family_id, membership_status) VALUES (?, ?, ?)').run(
        uid,
        jesusFamily ? jesusFamily.id : null,
        'active'
      );
    }

    const user = getUserById(uid)!;
    const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + 7 * 24 * 3600 * 1000 });
    setSessionCookie(res, token);
    logAudit(user.id, 'auth.admin_bootstrapped', 'User', user.id);
    res.status(201).json({ access: token, user });
  });

  api.post('/auth/register/', (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email);
    const firstName = String(body.first_name ?? '').trim();
    const lastName = String(body.last_name ?? '').trim();
    const familySlug = String(body.family_slug ?? '').trim();
    const phone = normalizePhone(body.phone);

    if (!email) return res.status(400).json({ detail: 'Please enter your email address.' });
    if (!isValidEmail(email)) return res.status(400).json({ detail: 'Enter a valid email address.' });
    if (!firstName) return res.status(400).json({ detail: 'Please enter your first name.' });
    if (!lastName) return res.status(400).json({ detail: 'Please enter your last name.' });
    if (firstName.length > 150 || lastName.length > 150) {
      return res.status(400).json({ detail: 'Names must not be more than 150 characters.' });
    }
    const passwordIssue = passwordError(body.password);
    if (passwordIssue) return res.status(400).json({ detail: passwordIssue });
    const phoneIssue = phoneError(body.phone);
    if (phoneIssue) return res.status(400).json({ detail: phoneIssue });

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return res.status(409).json({ detail: 'An account with this email already exists. Please sign in instead.' });

    const fam = familySlug
      ? (db.prepare('SELECT id FROM families WHERE slug = ?').get(familySlug) as { id: number } | undefined)
      : undefined;
    if (familySlug && !fam) return res.status(400).json({ detail: 'The selected family does not exist.' });

    const username = email.split('@')[0].replace(/[^a-z0-9_]/gi, '') + '_' + crypto.randomBytes(2).toString('hex');
    let uid: number;
    try {
      const result = db
        .prepare('INSERT INTO users (email, username, first_name, last_name, password_hash, role, is_approved) VALUES (?, ?, ?, ?, ?, ?, 1)')
        .run(email, username, firstName, lastName, hashPassword(String(body.password)), 'member');
      uid = Number(result.lastInsertRowid);
    } catch {
      return res.status(409).json({ detail: 'An account with this email already exists. Please sign in instead.' });
    }
    db.prepare('INSERT INTO member_profiles (user_id, family_id, phone) VALUES (?, ?, ?)').run(uid, fam ? fam.id : null, phone);
    db.prepare('INSERT INTO notifications (recipient_id, category, title, message, action_url) VALUES (?, ?, ?, ?, ?)').run(
      uid,
      'announcement',
      'Welcome to CYF AVMCC',
      'Your fellowship account is active. Explore your family space, Daily Manna, and upcoming services.',
      '/dashboard'
    );

    const user = getUserById(uid)!;
    const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + 7 * 24 * 3600 * 1000 });
    setSessionCookie(res, token);
    logAudit(uid, 'auth.registered', 'User', uid);
    res.status(201).json({ access: token, user });
  });

  api.post('/auth/login/', (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email);
    const password = body.password;
    if (!email || password === undefined || password === null || String(password) === '') {
      return res.status(400).json({ detail: 'Please enter your email address and password.' });
    }
    if (!isValidEmail(email)) return res.status(400).json({ detail: 'Enter a valid email address.' });
    const row = db.prepare('SELECT id, password_hash, role, is_approved FROM users WHERE email = ?').get(email) as
      | { id: number; password_hash: string; role: string; is_approved: number }
      | undefined;
    if (!row || !verifyPassword(String(password), row.password_hash)) {
      return res.status(401).json({ detail: 'Invalid email or password.' });
    }
    if (!row.is_approved) return res.status(403).json({ detail: 'Your account is pending administrator approval.' });

    const user = getUserById(row.id)!;
    const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + 7 * 24 * 3600 * 1000 });
    setSessionCookie(res, token);
    res.json({ access: token, user });
  });

  api.post('/auth/logout/', (_req, res) => {
    res.clearCookie('cyf_session', { path: '/', sameSite: 'none', secure: true, partitioned: true });
    res.json({ detail: 'Signed out.' });
  });

  api.get('/auth/me/', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return res.status(401).json({ detail: 'Not authenticated.' });
    res.json(req.authUser);
  });

  api.post('/auth/password-reset/', async (req, res) => {
    const email = normalizeEmail((req.body || {}).email);
    if (!email) {
      return res.status(400).json({ detail: 'Please enter the email address for your account.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ detail: 'Enter a valid email address.' });
    }
    const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) as
      | { id: number; email: string }
      | undefined;
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      const exp = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
      db.prepare('UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?').run(token, exp, user.id);
      const resetUrl = `${frontendBaseUrl(req)}/reset-password?token=${token}`;
      await sendResetEmail(user.email, resetUrl);
      logAudit(user.id, 'auth.password_reset_requested', 'User', user.id);
    }
    res.json({ detail: 'If an account matches that email, a password reset link has been sent.' });
  });

  api.post('/auth/password-reset/confirm/', (req, res) => {
    const body = req.body || {};
    const token = String(body.token ?? '').trim();
    const newPassword = String(body.new_password ?? '');
    const confirmPassword = body.confirm_password;
    if (!token) {
      return res.status(400).json({ detail: 'This reset link is invalid. Request a new link from the sign-in page.' });
    }
    if (!newPassword) return res.status(400).json({ detail: 'Please enter your new password.' });
    if (confirmPassword !== undefined && newPassword !== String(confirmPassword)) {
      return res.status(400).json({ detail: 'The two passwords do not match.' });
    }
    const passwordIssue = passwordError(newPassword);
    if (passwordIssue) return res.status(400).json({ detail: passwordIssue });
    const row = db
      .prepare("SELECT id FROM users WHERE reset_token = ? AND reset_expires_at != '' AND reset_expires_at > ?")
      .get(token, new Date().toISOString()) as { id: number } | undefined;
    if (!row) {
      return res.status(400).json({ detail: 'This reset link is invalid or has expired. Request a new link.' });
    }
    db.prepare("UPDATE users SET password_hash = ?, reset_token = '', reset_expires_at = '' WHERE id = ?").run(
      hashPassword(newPassword),
      row.id
    );
    logAudit(row.id, 'auth.password_reset_completed', 'User', row.id);
    res.json({ detail: 'Your password has been changed. You can now sign in.' });
  });

  api.get('/auth/users/', requireRoles('admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT u.id, u.email, u.username, u.first_name, u.last_name, u.role, u.is_approved, u.created_at,
                f.name as family_name, f.slug as family_slug, mp.membership_status, mp.points
         FROM users u
         LEFT JOIN member_profiles mp ON mp.user_id = u.id
         LEFT JOIN families f ON f.id = mp.family_id
         ORDER BY u.created_at DESC`
      )
      .all();
    res.json(rows);
  });

  api.post('/auth/users/:id/assign-role/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { role } = req.body || {};
    const allowed = ['visitor', 'member', 'family_leader', 'pastoral_leader', 'admin', 'super_admin'];
    if (!allowed.includes(role)) return res.status(400).json({ detail: 'Invalid role.' });
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, Number(req.params.id));
    logAudit(req.authUser!.id, 'user.role_assigned', 'User', req.params.id, { role });
    res.json({ detail: 'Role updated.', role });
  });

  api.post('/auth/users/:id/set-approval/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const isApproved = req.body?.is_approved ? 1 : 0;
    db.prepare('UPDATE users SET is_approved = ? WHERE id = ?').run(isApproved, Number(req.params.id));
    logAudit(req.authUser!.id, 'user.approval_changed', 'User', req.params.id, { is_approved: Boolean(isApproved) });
    res.json({ detail: 'Approval status updated.', is_approved: Boolean(isApproved) });
  });

  api.get('/auth/audit-logs/', requireRoles('admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT al.*, u.email as actor_email
         FROM audit_logs al
         LEFT JOIN users u ON u.id = al.actor_id
         ORDER BY al.created_at DESC LIMIT 60`
      )
      .all();
    res.json(rows);
  });

  // --- Families ---
  api.get('/families/', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT f.*,
                TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')) as leader_name,
                COUNT(DISTINCT mp.id) as member_count,
                COALESCE(SUM(mp.points), 0) as total_points
         FROM families f
         LEFT JOIN users u ON u.id = f.leader_id
         LEFT JOIN member_profiles mp ON mp.family_id = f.id
         GROUP BY f.id
         ORDER BY f.id ASC`
      )
      .all();
    res.json(rows);
  });

  api.get('/families/leaderboard/', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT f.id, f.name, f.slug, f.color_name, f.color_hex,
                COUNT(DISTINCT mp.id) as member_count,
                COALESCE(SUM(mp.points), 0) as total_points
         FROM families f
         LEFT JOIN member_profiles mp ON mp.family_id = f.id
         GROUP BY f.id
         ORDER BY total_points DESC, member_count DESC`
      )
      .all();
    res.json(rows);
  });

  const FAMILY_SLUG_ALIASES: Record<string, string> = {
    'gods-favor': 'lords-favour',
    'gods-favour': 'lords-favour',
    'lords-favor': 'lords-favour',
    jesus: 'triumphant',
  };
  const resolveFamilySlug = (raw: string) => {
    const slug = String(raw || '').trim().toLowerCase();
    return FAMILY_SLUG_ALIASES[slug] || slug;
  };
  const formatAnnouncementRow = (row: Record<string, unknown>) => ({
    ...row,
    target_family: row.target_family_id ?? null,
    target_family_id: row.target_family_id ?? null,
    target_family_name: row.target_family_name ?? null,
    target_family_slug: row.target_family_slug ?? null,
    image_url: row.image_url ?? '',
    is_published: Boolean(row.is_published),
  });
  const getAnnouncementById = (id: number) => {
    const row = db
      .prepare(
        `SELECT a.*, f.name as target_family_name, f.slug as target_family_slug
         FROM announcements a
         LEFT JOIN families f ON f.id = a.target_family_id
         WHERE a.id = ?`
      )
      .get(id) as Record<string, unknown> | undefined;
    return row ? formatAnnouncementRow(row) : undefined;
  };
  const parseMultipartForm = (
    req: Request
  ): Promise<{ fields: Record<string, string>; image: { buffer: Buffer; mime: string } | null }> => {
    return new Promise((resolve, reject) => {
      const contentType = String(req.headers['content-type'] || '');
      const match = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
      if (!match) return resolve({ fields: {}, image: null });
      const boundary = `--${match[1] || match[2]}`;
      const chunks: Buffer[] = [];
      let total = 0;

      req.on('data', (chunk: Buffer) => {
        total += chunk.length;
        if (total > MAX_SITE_IMAGE_BYTES + 512 * 1024) {
          req.destroy();
          return reject(new Error('FILE_TOO_LARGE'));
        }
        chunks.push(chunk);
      });
      req.on('error', reject);
      req.on('end', () => {
        const body = Buffer.concat(chunks);
        const boundaryBuf = Buffer.from(boundary);
        const headerSep = Buffer.from('\r\n\r\n');
        const fields: Record<string, string> = {};
        let image: { buffer: Buffer; mime: string } | null = null;
        let start = body.indexOf(boundaryBuf);
        while (start !== -1) {
          const partStart = start + boundaryBuf.length;
          if (body.slice(partStart, partStart + 2).toString() === '--') break;
          const next = body.indexOf(boundaryBuf, partStart);
          if (next === -1) break;
          const part = body.slice(partStart + 2, next - 2);
          const sepIdx = part.indexOf(headerSep);
          if (sepIdx !== -1) {
            const headersText = part.slice(0, sepIdx).toString('utf8');
            const nameMatch = headersText.match(/name="([^"]+)"/i);
            const fieldName = nameMatch ? nameMatch[1] : '';
            const data = part.slice(sepIdx + 4);
            if (/filename="/i.test(headersText) && fieldName === 'image') {
              const mimeMatch = headersText.match(/content-type:\s*([^\r\n;]+)/i);
              const mime = (mimeMatch ? mimeMatch[1] : '').trim().toLowerCase();
              if (data.length > 0) image = { buffer: data, mime };
            } else if (fieldName) {
              fields[fieldName] = data.toString('utf8');
            }
          }
          start = next;
        }
        resolve({ fields, image });
      });
    });
  };
  const saveAnnouncementImage = (image: { buffer: Buffer; mime: string } | null): string | null => {
    if (!image || image.buffer.length === 0) return null;
    if (image.buffer.length > MAX_SITE_IMAGE_BYTES) throw new Error('FILE_TOO_LARGE');
    const ext = MIME_TO_EXT[image.mime];
    if (!ext) throw new Error('INVALID_IMAGE_TYPE');
    const hash = crypto.createHash('sha256').update(image.buffer).digest('hex').slice(0, 12);
    const filename = `announcement-${hash}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), image.buffer);
    return `/uploads/${filename}`;
  };
  const getLedFamilyId = (user: AuthenticatedRequest['authUser']): number | null => {
    if (!user || user.role !== 'family_leader' || !user.family_id) return null;
    const row = db
      .prepare('SELECT id FROM families WHERE id = ? AND leader_id = ?')
      .get(user.family_id, user.id) as { id: number } | undefined;
    return row ? row.id : null;
  };

  api.get('/families/:slug/', (req: AuthenticatedRequest, res) => {
    const requestedSlug = resolveFamilySlug(String(req.params.slug || ''));
    const family = db
      .prepare(
        `SELECT f.*,
                TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')) as leader_name,
                COUNT(DISTINCT mp.id) as member_count,
                COALESCE(SUM(mp.points), 0) as total_points
         FROM families f
         LEFT JOIN users u ON u.id = f.leader_id
         LEFT JOIN member_profiles mp ON mp.family_id = f.id
         WHERE f.slug = ?
         GROUP BY f.id`
      )
      .get(requestedSlug) as Record<string, unknown> | undefined;
    if (!family) return res.status(404).json({ detail: 'Family not found.' });

    const events = db
      .prepare('SELECT * FROM events WHERE family_id = ? AND is_published = 1 ORDER BY start_at DESC')
      .all(family.id as number);
    const nowMs = Date.now();
    const announcements = (
      db
        .prepare(
          `SELECT a.*, f.name as target_family_name, f.slug as target_family_slug
           FROM announcements a
           LEFT JOIN families f ON f.id = a.target_family_id
           WHERE a.target_family_id = ? AND a.is_published = 1
           ORDER BY a.publish_at DESC`
        )
        .all(family.id as number) as Array<Record<string, unknown>>
    )
      .filter((a) => {
        const ts = new Date(String(a.publish_at)).getTime();
        return Number.isNaN(ts) || ts <= nowMs;
      })
      .map(formatAnnouncementRow);
    const attendanceTotal = (db.prepare('SELECT COUNT(*) as c FROM attendance_records WHERE family_id = ?').get(family.id as number) as { c: number }).c;

    let members: unknown[] = [];
    if (req.authUser && req.authUser.is_approved) {
      members = db
        .prepare(
          `SELECT mp.id, u.id as user_id, TRIM(u.first_name || ' ' || u.last_name) as full_name,
                  u.role, mp.membership_status, mp.department, mp.points
           FROM member_profiles mp
           JOIN users u ON u.id = mp.user_id
           WHERE mp.family_id = ?
           ORDER BY mp.points DESC, full_name ASC`
        )
        .all(family.id as number);
    }

    res.setHeader('Cache-Control', req.authUser ? 'private, no-store' : 'public, max-age=0, must-revalidate');
    res.json({
      ...family,
      events,
      announcements,
      attendance_total: attendanceTotal,
      members,
    });
  });

  api.patch('/families/:slug/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { name, description, motto, months, leader_id, leader } = req.body || {};
    const slug = resolveFamilySlug(String(req.params.slug || ''));
    const fam = db.prepare('SELECT id FROM families WHERE slug = ?').get(slug) as { id: number } | undefined;
    if (!fam) return res.status(404).json({ detail: 'Family not found.' });
    const nextLeader = leader_id !== undefined ? leader_id : leader;
    db.prepare(
      'UPDATE families SET name = COALESCE(?, name), description = COALESCE(?, description), motto = COALESCE(?, motto), months = COALESCE(?, months), leader_id = COALESCE(?, leader_id) WHERE id = ?'
    ).run(
      name ?? null,
      description ?? null,
      motto ?? null,
      months ?? null,
      nextLeader === '' ? null : nextLeader ?? null,
      fam.id
    );
    logAudit(req.authUser!.id, 'family.updated', 'Family', fam.id);
    res.json(db.prepare('SELECT * FROM families WHERE id = ?').get(fam.id));
  });

  api.post('/families/:slug/transfer-member/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const slug = resolveFamilySlug(String(req.params.slug || ''));
    const fam = db.prepare('SELECT id, name FROM families WHERE slug = ?').get(slug) as { id: number; name: string } | undefined;
    if (!fam) return res.status(404).json({ detail: 'Family not found.' });
    const memberId = Number(req.body?.member_id);
    if (!memberId) return res.status(400).json({ detail: 'member_id is required.' });
    db.prepare('UPDATE member_profiles SET family_id = ? WHERE user_id = ?').run(fam.id, memberId);
    logAudit(req.authUser!.id, 'family.member_transferred', 'MemberProfile', memberId, { to_family: fam.name });
    res.json({ detail: `Member transferred to ${fam.name}.` });
  });

  // --- Members Directory & Profile (Backend Privacy Enforced) ---
  api.get('/members/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const familySlug = String(req.query.family || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = 12;

    const rows = db
      .prepare(
        `SELECT mp.id, u.id as user_id, u.email, u.username, u.first_name, u.last_name, u.role,
                mp.phone, mp.bio, mp.avatar_url, mp.membership_status, mp.department, mp.points,
                mp.birthday, mp.show_birthday_publicly, mp.wedding_anniversary, mp.show_anniversary_publicly,
                f.id as family_id, f.name as family_name, f.slug as family_slug, f.color_hex as family_color, f.leader_id as family_leader_id
         FROM member_profiles mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN families f ON f.id = mp.family_id
         ORDER BY u.first_name ASC, u.last_name ASC`
      )
      .all() as Array<Record<string, unknown>>;

    const viewer = req.authUser!;
    const isAdmin = ['admin', 'super_admin'].includes(viewer.role);

    const filtered = rows
      .filter((r) => {
        const fullName = `${r.first_name} ${r.last_name}`.toLowerCase();
        if (search && !fullName.includes(search) && !String(r.department || '').toLowerCase().includes(search)) return false;
        if (familySlug && r.family_slug !== familySlug) return false;
        if (statusFilter && r.membership_status !== statusFilter) return false;
        return true;
      })
      .map((r) => {
        const canViewPrivate =
          isAdmin ||
          viewer.id === r.user_id ||
          (viewer.role === 'family_leader' && r.family_leader_id === viewer.id);
        return {
          id: r.id,
          user_id: r.user_id,
          full_name: `${r.first_name} ${r.last_name}`.trim() || r.username,
          email: canViewPrivate ? r.email : null,
          phone: canViewPrivate ? r.phone : null,
          bio: r.bio,
          avatar_url: r.avatar_url,
          membership_status: r.membership_status,
          family_name: r.family_name,
          family_slug: r.family_slug,
          family_color: r.family_color,
          department: r.department,
          role: r.role,
          points: r.points,
        };
      });

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    res.json({ count: total, page, total_pages: Math.max(1, Math.ceil(total / pageSize)), results: filtered.slice(start, start + pageSize) });
  });

  api.get('/members/me/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare(
        `SELECT mp.*, u.email, u.username, u.first_name, u.last_name, u.role,
                f.name as family_name, f.slug as family_slug, f.color_hex as family_color
         FROM member_profiles mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN families f ON f.id = mp.family_id
         WHERE mp.user_id = ?`
      )
      .get(req.authUser!.id);
    res.json(row);
  });

  api.patch('/members/me/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const {
      first_name,
      last_name,
      phone,
      bio,
      department,
      birthday,
      show_birthday_publicly,
      wedding_anniversary,
      show_anniversary_publicly,
      avatar_url,
    } = req.body || {};

    if (first_name !== undefined || last_name !== undefined) {
      db.prepare('UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name) WHERE id = ?').run(
        first_name ?? null,
        last_name ?? null,
        req.authUser!.id
      );
    }

    db.prepare(
      `UPDATE member_profiles
       SET phone = COALESCE(?, phone),
           bio = COALESCE(?, bio),
           department = COALESCE(?, department),
           birthday = COALESCE(?, birthday),
           show_birthday_publicly = COALESCE(?, show_birthday_publicly),
           wedding_anniversary = COALESCE(?, wedding_anniversary),
           show_anniversary_publicly = COALESCE(?, show_anniversary_publicly),
           avatar_url = COALESCE(?, avatar_url)
       WHERE user_id = ?`
    ).run(
      phone ?? null,
      bio ?? null,
      department ?? null,
      birthday ?? null,
      show_birthday_publicly === undefined ? null : show_birthday_publicly ? 1 : 0,
      wedding_anniversary ?? null,
      show_anniversary_publicly === undefined ? null : show_anniversary_publicly ? 1 : 0,
      avatar_url ?? null,
      req.authUser!.id
    );

    const updated = db
      .prepare(
        `SELECT mp.*, u.email, u.username, u.first_name, u.last_name, u.role,
                f.name as family_name, f.slug as family_slug, f.color_hex as family_color
         FROM member_profiles mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN families f ON f.id = mp.family_id
         WHERE mp.user_id = ?`
      )
      .get(req.authUser!.id);
    res.json(updated);
  });

  // --- Leadership (Current Chaplain isolated from Historical Archive) ---
  api.get('/leadership/current-chaplain/', (_req, res) => {
    res.json(db.prepare('SELECT * FROM current_chaplain ORDER BY id DESC LIMIT 1').get() || null);
  });

  api.put('/leadership/current-chaplain/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { full_name, official_title, introduction, biography, portrait_url, tenure_start } = req.body || {};
    const current = db.prepare('SELECT id FROM current_chaplain ORDER BY id DESC LIMIT 1').get() as { id: number } | undefined;
    if (current) {
      db.prepare(
        `UPDATE current_chaplain
         SET full_name = COALESCE(?, full_name),
             official_title = COALESCE(?, official_title),
             introduction = COALESCE(?, introduction),
             biography = COALESCE(?, biography),
             portrait_url = COALESCE(?, portrait_url),
             tenure_start = COALESCE(?, tenure_start),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(full_name ?? null, official_title ?? null, introduction ?? null, biography ?? null, portrait_url ?? null, tenure_start ?? null, current.id);
    } else {
      db.prepare(
        'INSERT INTO current_chaplain (full_name, official_title, introduction, biography, portrait_url, tenure_start) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(full_name || '', official_title || '', introduction || '', biography || '', portrait_url || '', tenure_start || '');
    }
    logAudit(req.authUser!.id, 'leadership.current_chaplain_updated', 'CurrentChaplain', current?.id || 1);
    res.json(db.prepare('SELECT * FROM current_chaplain ORDER BY id DESC LIMIT 1').get());
  });

  api.get('/leadership/archive/', (req, res) => {
    const role = String(req.query.role || '').trim();
    const rows = role
      ? db.prepare('SELECT * FROM historical_leadership WHERE office_role = ? ORDER BY tenure_start_year DESC').all(role)
      : db.prepare('SELECT * FROM historical_leadership ORDER BY tenure_start_year DESC').all();
    res.json(rows);
  });

  api.post('/leadership/archive/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { full_name, office_role, office_title, years_of_service, tenure_start_year, tenure_end_year, description, portrait_url } = req.body || {};
    if (!full_name || !office_role || !office_title) return res.status(400).json({ detail: 'Name, role, and title are required.' });
    const r = db
      .prepare(
        'INSERT INTO historical_leadership (full_name, office_role, office_title, years_of_service, tenure_start_year, tenure_end_year, description, portrait_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(full_name, office_role, office_title, years_of_service || '', Number(tenure_start_year || 2020), tenure_end_year ? Number(tenure_end_year) : null, description || '', portrait_url || '');
    logAudit(req.authUser!.id, 'leadership.archive_created', 'HistoricalLeadership', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM historical_leadership WHERE id = ?').get(r.lastInsertRowid));
  });

  api.delete('/leadership/archive/:id/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM historical_leadership WHERE id = ?').run(Number(req.params.id));
    logAudit(req.authUser!.id, 'leadership.archive_deleted', 'HistoricalLeadership', req.params.id);
    res.status(204).end();
  });

  // --- Events ---
  api.get('/events/', (req, res) => {
    const timeframe = String(req.query.timeframe || '').trim();
    const rows = db
      .prepare(
        `SELECT e.*, f.name as family_name, f.slug as family_slug,
                (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) as registration_count
         FROM events e
         LEFT JOIN families f ON f.id = e.family_id
         ORDER BY e.start_at ASC`
      )
      .all() as Array<Record<string, unknown>>;
    const now = Date.now();
    const filtered = rows.filter((ev) => {
      const endMs = new Date(String(ev.end_at)).getTime();
      if (timeframe === 'upcoming') return endMs >= now;
      if (timeframe === 'past') return endMs < now;
      return true;
    });
    res.json(filtered);
  });

  api.get('/events/:slug/', (req, res) => {
    const ev = db
      .prepare(
        `SELECT e.*, f.name as family_name,
                (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) as registration_count
         FROM events e LEFT JOIN families f ON f.id = e.family_id WHERE e.slug = ?`
      )
      .get(req.params.slug);
    if (!ev) return res.status(404).json({ detail: 'Event not found.' });
    res.json(ev);
  });

  api.post('/events/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, category, description, venue, start_at, end_at, family_id, is_featured, banner_url } = req.body || {};
    if (!title || !venue || !start_at || !end_at) return res.status(400).json({ detail: 'Title, venue, start, and end dates are required.' });
    const slug = `${String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
    const r = db
      .prepare(
        'INSERT INTO events (title, slug, category, description, banner_url, venue, start_at, end_at, family_id, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(title, slug, category || 'Fellowship', description || '', banner_url || '', venue, start_at, end_at, family_id || null, is_featured ? 1 : 0);
    logAudit(req.authUser!.id, 'event.created', 'Event', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM events WHERE id = ?').get(r.lastInsertRowid));
  });

  api.delete('/events/:slug/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM events WHERE slug = ?').run(req.params.slug);
    logAudit(req.authUser!.id, 'event.deleted', 'Event', req.params.slug);
    res.status(204).end();
  });

  api.post('/events/:slug/register/', (req: AuthenticatedRequest, res) => {
    const ev = db.prepare('SELECT id, title FROM events WHERE slug = ?').get(req.params.slug) as { id: number; title: string } | undefined;
    if (!ev) return res.status(404).json({ detail: 'Event not found.' });
    if (req.authUser) {
      const existing = db.prepare('SELECT id FROM event_registrations WHERE event_id = ? AND user_id = ?').get(ev.id, req.authUser.id);
      if (existing) return res.status(409).json({ detail: 'You are already registered for this event.' });
      db.prepare('INSERT INTO event_registrations (event_id, user_id) VALUES (?, ?)').run(ev.id, req.authUser.id);
      return res.status(201).json({ detail: `Registered for ${ev.title}.` });
    }
    const { guest_name, guest_email } = req.body || {};
    if (!guest_name || !guest_email) return res.status(400).json({ detail: 'Name and email are required to register.' });
    db.prepare('INSERT INTO event_registrations (event_id, guest_name, guest_email) VALUES (?, ?, ?)').run(ev.id, String(guest_name), String(guest_email));
    res.status(201).json({ detail: `Registered for ${ev.title}.` });
  });

  // --- Announcements ---
  api.get('/announcements/', (req: AuthenticatedRequest, res) => {
    const user = req.authUser;
    const isEditor = Boolean(user && ['content_manager', 'admin', 'super_admin'].includes(user.role));
    const isFamilyLeader = Boolean(user && user.role === 'family_leader' && user.is_approved);
    const ledFamilyId = isFamilyLeader ? getLedFamilyId(user) : null;
    const familyId = user?.family_id ?? null;
    const requestedSlugRaw = String(req.query.target_family__slug || '').trim();
    const requestedSlug = requestedSlugRaw ? resolveFamilySlug(requestedSlugRaw) : '';
    const rows = db
      .prepare(
        `SELECT a.*, f.name as target_family_name, f.slug as target_family_slug
         FROM announcements a
         LEFT JOIN families f ON f.id = a.target_family_id
         ORDER BY a.publish_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const nowMs = Date.now();
    const visible = rows.filter((a) => {
      if (isEditor) {
        if (requestedSlug) return String(a.target_family_slug || '') === requestedSlug;
        return true;
      }
      const isLive = Boolean(a.is_published) && (Number.isNaN(new Date(String(a.publish_at)).getTime()) || new Date(String(a.publish_at)).getTime() <= nowMs);
      if (requestedSlug) {
        return isLive && String(a.target_family_slug || '') === requestedSlug;
      }
      if (isFamilyLeader && ledFamilyId) {
        if (a.target_family_id === ledFamilyId && a.author_id === user!.id) return true;
        return isLive && !a.target_family_id;
      }
      if (!isLive) return false;
      if (user) {
        if (!user.is_approved) return false;
        return !a.target_family_id || a.target_family_id === familyId;
      }
      return !a.target_family_id;
    });
    res.json(visible.map(formatAnnouncementRow));
  });

  api.post('/announcements/', requireRoles('content_manager', 'family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const isMultipart = String(req.headers['content-type'] || '').toLowerCase().includes('multipart/form-data');
      const multipart = isMultipart ? await parseMultipartForm(req) : null;
      const bodyData = (multipart ? multipart.fields : req.body) || {};
      const title = String(bodyData.title || '').trim();
      const category = String(bodyData.category || 'Fellowship').trim() || 'Fellowship';
      const summary = String(bodyData.summary || '').trim();
      const body = String(bodyData.body || '').trim();
      const rawTarget = Object.prototype.hasOwnProperty.call(bodyData, 'target_family')
        ? bodyData.target_family
        : bodyData.target_family_id;
      const targetFamilyId =
        rawTarget === null || rawTarget === undefined || String(rawTarget).trim() === ''
          ? null
          : Number(rawTarget);
      if (targetFamilyId !== null && (!Number.isInteger(targetFamilyId) || !db.prepare('SELECT id FROM families WHERE id = ?').get(targetFamilyId))) {
        return res.status(400).json({ detail: 'Selected family was not found.' });
      }
      if (req.authUser?.role === 'family_leader') {
        const ledFamilyId = getLedFamilyId(req.authUser);
        if (!ledFamilyId || targetFamilyId !== ledFamilyId) {
          return res.status(403).json({ detail: 'Family leaders can only post to their own family.' });
        }
      }
      if (!title || !summary || !body) {
        return res.status(400).json({ detail: 'Title, summary, and body are required.' });
      }
      const uploadedUrl = multipart ? saveAnnouncementImage(multipart.image) : null;
      const imageUrl = uploadedUrl ?? String(bodyData.image_url || '').trim();
      const publishAt = String(bodyData.publish_at || '').trim() || new Date().toISOString();
      const rawPublished = bodyData.is_published;
      const isPublished = rawPublished === false || rawPublished === 'false' || rawPublished === 0 || rawPublished === '0' ? 0 : 1;

      const r = db
        .prepare(
          'INSERT INTO announcements (title, category, summary, body, target_family_id, publish_at, is_published, image_url, author_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(title, category, summary, body, targetFamilyId, publishAt, isPublished, imageUrl, req.authUser!.id);
      logAudit(req.authUser!.id, 'announcement.created', 'Announcement', Number(r.lastInsertRowid));
      res.status(201).json(getAnnouncementById(Number(r.lastInsertRowid)));
    } catch (err: any) {
      if (err?.message === 'FILE_TOO_LARGE') return res.status(400).json({ detail: 'That image is larger than 10 MB.' });
      if (err?.message === 'INVALID_IMAGE_TYPE') return res.status(400).json({ detail: 'Only JPG, PNG, WebP, GIF, or AVIF images are allowed.' });
      return res.status(500).json({ detail: 'Could not save announcement.' });
    }
  });

  api.delete('/announcements/:id/', requireRoles('content_manager', 'family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) return res.status(404).json({ detail: 'Announcement not found.' });
    if (req.authUser?.role === 'family_leader') {
      const ledFamilyId = getLedFamilyId(req.authUser);
      if (existing.author_id !== req.authUser.id || existing.target_family_id !== ledFamilyId) {
        return res.status(403).json({ detail: 'Family leaders can only manage their own family announcements.' });
      }
    }
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    logAudit(req.authUser!.id, 'announcement.deleted', 'Announcement', id);
    res.status(204).end();
  });

  // --- Attendance & QR ---
  api.get('/attendance/service-types/', requireAuth as express.RequestHandler, (_req, res) => {
    res.json(db.prepare('SELECT * FROM service_types ORDER BY id ASC').all());
  });

  api.get('/attendance/sessions/', requireAuth as express.RequestHandler, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT s.*, st.name as service_type_name,
                (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id) as total_present
         FROM attendance_sessions s
         JOIN service_types st ON st.id = s.service_type_id
         ORDER BY s.session_date DESC, s.id DESC`
      )
      .all() as Array<Record<string, unknown>>;
    const now = Date.now();
    res.json(rows.map((r) => ({ ...r, is_qr_expired: new Date(String(r.qr_expires_at)).getTime() <= now })));
  });

  api.post('/attendance/sessions/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, service_type_id, session_date, expires_in_minutes } = req.body || {};
    if (!title || !service_type_id) return res.status(400).json({ detail: 'Title and service type are required.' });
    const mins = Math.max(5, Math.min(720, Number(expires_in_minutes || 60)));
    const qrToken = `CYF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const qrExpiresAt = new Date(Date.now() + mins * 60 * 1000).toISOString();
    const r = db
      .prepare('INSERT INTO attendance_sessions (title, service_type_id, session_date, qr_token, qr_expires_at, created_by) VALUES (?, ?, ?, ?, ?, ?)')
      .run(title, Number(service_type_id), session_date || new Date().toISOString().slice(0, 10), qrToken, qrExpiresAt, req.authUser!.id);
    logAudit(req.authUser!.id, 'attendance.session_created', 'AttendanceSession', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM attendance_sessions WHERE id = ?').get(r.lastInsertRowid));
  });

  api.post('/attendance/sessions/:id/regenerate-qr/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const mins = Math.max(5, Math.min(720, Number(req.body?.expires_in_minutes || 45)));
    const qrToken = `CYF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const qrExpiresAt = new Date(Date.now() + mins * 60 * 1000).toISOString();
    db.prepare('UPDATE attendance_sessions SET qr_token = ?, qr_expires_at = ?, is_active = 1 WHERE id = ?').run(qrToken, qrExpiresAt, Number(req.params.id));
    res.json(db.prepare('SELECT * FROM attendance_sessions WHERE id = ?').get(Number(req.params.id)));
  });

  api.post('/attendance/check-in/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const qrToken = String(req.body?.qr_token || '').trim();
    if (!qrToken) return res.status(400).json({ detail: 'QR code token is required.' });
    const session = db.prepare('SELECT * FROM attendance_sessions WHERE qr_token = ? AND is_active = 1').get(qrToken) as
      | { id: number; title: string; qr_expires_at: string }
      | undefined;
    if (!session) return res.status(400).json({ detail: 'Invalid or inactive attendance QR code.' });
    if (new Date(session.qr_expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ detail: 'This attendance QR code has expired.' });
    }
    const dup = db.prepare('SELECT id FROM attendance_records WHERE session_id = ? AND member_id = ?').get(session.id, req.authUser!.id);
    if (dup) return res.status(409).json({ detail: 'Attendance already recorded for this service.' });

    db.prepare('INSERT INTO attendance_records (session_id, member_id, family_id, method) VALUES (?, ?, ?, ?)').run(
      session.id,
      req.authUser!.id,
      req.authUser!.family_id,
      'qr_scan'
    );
    res.status(201).json({ detail: `Attendance confirmed for ${session.title}.`, session_title: session.title });
  });

  api.post('/attendance/sessions/:id/manual-mark/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const sessionId = Number(req.params.id);
    const memberId = Number(req.body?.member_id);
    if (!memberId) return res.status(400).json({ detail: 'member_id is required.' });
    const dup = db.prepare('SELECT id FROM attendance_records WHERE session_id = ? AND member_id = ?').get(sessionId, memberId);
    if (dup) return res.status(409).json({ detail: 'Member is already marked present for this service.' });
    const profile = db.prepare('SELECT family_id FROM member_profiles WHERE user_id = ?').get(memberId) as { family_id: number | null } | undefined;
    db.prepare('INSERT INTO attendance_records (session_id, member_id, family_id, method, marked_by) VALUES (?, ?, ?, ?, ?)').run(
      sessionId,
      memberId,
      profile ? profile.family_id : null,
      'manual',
      req.authUser!.id
    );
    logAudit(req.authUser!.id, 'attendance.manual_mark', 'AttendanceSession', sessionId, { member_id: memberId });
    res.status(201).json({ detail: 'Manual attendance recorded.' });
  });

  api.get('/attendance/my-history/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT ar.*, s.title as session_title, s.session_date, f.name as family_name
         FROM attendance_records ar
         JOIN attendance_sessions s ON s.id = ar.session_id
         LEFT JOIN families f ON f.id = ar.family_id
         WHERE ar.member_id = ?
         ORDER BY ar.checked_in_at DESC`
      )
      .all(req.authUser!.id);
    res.json(rows);
  });

  api.get('/attendance/sessions/:id/records/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const rows = db
      .prepare(
        `SELECT ar.*, TRIM(u.first_name || ' ' || u.last_name) as member_name, f.name as family_name
         FROM attendance_records ar
         JOIN users u ON u.id = ar.member_id
         LEFT JOIN families f ON f.id = ar.family_id
         WHERE ar.session_id = ?
         ORDER BY ar.checked_in_at DESC`
      )
      .all(Number(req.params.id));
    res.json(rows);
  });

  // --- Media Gallery, Resources, Sermons, Daily Manna & Bible Reading ---
  api.get('/gallery/albums/', (_req, res) => {
    const albums = db.prepare('SELECT * FROM media_albums ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    const items = db.prepare('SELECT * FROM media_items ORDER BY id DESC').all() as Array<Record<string, unknown>>;
    res.json(albums.map((a) => ({ ...a, items: items.filter((i) => i.album_id === a.id) })));
  });

  api.post('/gallery/items/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { album_id, media_type, url, caption } = req.body || {};
    if (!album_id || !url) return res.status(400).json({ detail: 'Album and media URL are required.' });
    const r = db.prepare('INSERT INTO media_items (album_id, media_type, url, caption) VALUES (?, ?, ?, ?)').run(
      Number(album_id),
      media_type || 'image',
      url,
      caption || ''
    );
    logAudit(req.authUser!.id, 'gallery.item_added', 'MediaItem', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM media_items WHERE id = ?').get(r.lastInsertRowid));
  });

  api.get('/resources/', (_req, res) => {
    res.json(db.prepare('SELECT * FROM resources ORDER BY id DESC').all());
  });

  api.post('/resources/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, category, description, preview_text, file_url } = req.body || {};
    if (!title) return res.status(400).json({ detail: 'Title is required.' });
    const r = db
      .prepare('INSERT INTO resources (title, category, description, preview_text, file_url) VALUES (?, ?, ?, ?, ?)')
      .run(title, category || 'bulletin', description || '', preview_text || '', file_url || '');
    res.status(201).json(db.prepare('SELECT * FROM resources WHERE id = ?').get(r.lastInsertRowid));
  });

  api.post('/resources/:id/download/', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('UPDATE resources SET download_count = download_count + 1 WHERE id = ?').run(id);
    const row = db.prepare('SELECT * FROM resources WHERE id = ?').get(id);
    res.json(row);
  });

  api.get('/resources/:id/download-text', (req, res) => {
    const row = db.prepare('SELECT title, preview_text, description FROM resources WHERE id = ?').get(Number(req.params.id)) as
      | { title: string; preview_text: string; description: string }
      | undefined;
    if (!row) return res.status(404).send('Not found');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cyf-resource-${req.params.id}.txt"`);
    res.send(`${row.title}\n${'='.repeat(row.title.length)}\n\n${row.description}\n\n${row.preview_text}`);
  });

  api.get('/sermons/', (_req, res) => {
    res.json(db.prepare('SELECT * FROM sermons ORDER BY sermon_date DESC').all());
  });

  api.post('/sermons/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, speaker, sermon_date, scripture_references, series, description, video_url, duration_minutes } = req.body || {};
    if (!title || !speaker) return res.status(400).json({ detail: 'Title and speaker are required.' });
    const r = db
      .prepare(
        'INSERT INTO sermons (title, speaker, sermon_date, scripture_references, series, description, video_url, duration_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(title, speaker, sermon_date || new Date().toISOString().slice(0, 10), scripture_references || '', series || '', description || '', video_url || '', Number(duration_minutes || 40));
    res.status(201).json(db.prepare('SELECT * FROM sermons WHERE id = ?').get(r.lastInsertRowid));
  });

  api.get('/spiritual/daily-manna/', (_req, res) => {
    res.json(db.prepare('SELECT * FROM daily_manna ORDER BY devotional_date DESC').all());
  });

  api.post('/spiritual/daily-manna/', requireRoles('pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { devotional_date, title, scripture_reference, scripture_text, reflection, prayer_points, author } = req.body || {};
    if (!title || !scripture_reference) return res.status(400).json({ detail: 'Title and scripture reference are required.' });
    const r = db
      .prepare(
        'INSERT INTO daily_manna (devotional_date, title, scripture_reference, scripture_text, reflection, prayer_points, author) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(devotional_date || new Date().toISOString().slice(0, 10), title, scripture_reference, scripture_text || '', reflection || '', prayer_points || '', author || 'CYF AVMCC');
    res.status(201).json(db.prepare('SELECT * FROM daily_manna WHERE id = ?').get(r.lastInsertRowid));
  });

  api.get('/spiritual/reading-plans/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const plans = db.prepare('SELECT * FROM bible_reading_plans WHERE is_active = 1').all() as Array<Record<string, unknown>>;
    const completed = new Set(
      (db.prepare('SELECT reading_day_id FROM member_reading_progress WHERE user_id = ?').all(req.authUser!.id) as Array<{ reading_day_id: number }>).map(
        (x) => x.reading_day_id
      )
    );
    const result = plans.map((p) => {
      const days = db.prepare('SELECT * FROM bible_reading_days WHERE plan_id = ? ORDER BY day_number ASC').all(p.id as number) as Array<Record<string, unknown>>;
      return {
        ...p,
        days: days.map((d) => ({ ...d, is_completed: completed.has(d.id as number) })),
      };
    });
    res.json(result);
  });

  api.post('/spiritual/reading-plans/toggle-day/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const dayId = Number(req.body?.reading_day_id);
    if (!dayId) return res.status(400).json({ detail: 'reading_day_id is required.' });
    const existing = db.prepare('SELECT id FROM member_reading_progress WHERE user_id = ? AND reading_day_id = ?').get(req.authUser!.id, dayId) as
      | { id: number }
      | undefined;
    if (existing) {
      db.prepare('DELETE FROM member_reading_progress WHERE id = ?').run(existing.id);
      return res.json({ completed: false });
    }
    db.prepare('INSERT INTO member_reading_progress (user_id, reading_day_id) VALUES (?, ?)').run(req.authUser!.id, dayId);
    res.json({ completed: true });
  });

  // --- Prayers & Testimonies ---
  api.get('/prayers/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const isPastoral = ['pastoral_leader', 'admin', 'super_admin'].includes(req.authUser!.role);
    const rows = isPastoral
      ? db
          .prepare(
            `SELECT pr.*, TRIM(u.first_name || ' ' || u.last_name) as member_name
             FROM prayer_requests pr JOIN users u ON u.id = pr.member_id ORDER BY pr.created_at DESC`
          )
          .all()
      : db
          .prepare(
            `SELECT pr.*, TRIM(u.first_name || ' ' || u.last_name) as member_name
             FROM prayer_requests pr JOIN users u ON u.id = pr.member_id
             WHERE pr.member_id = ? OR pr.is_private = 0 ORDER BY pr.created_at DESC`
          )
          .all(req.authUser!.id);
    res.json(rows);
  });

  api.post('/prayers/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { category, title, request_text, is_private } = req.body || {};
    if (!title || !request_text) return res.status(400).json({ detail: 'Title and prayer request text are required.' });
    const r = db
      .prepare('INSERT INTO prayer_requests (member_id, category, title, request_text, is_private) VALUES (?, ?, ?, ?, ?)')
      .run(req.authUser!.id, category || 'Personal', title, request_text, is_private === false ? 0 : 1);
    res.status(201).json(db.prepare('SELECT * FROM prayer_requests WHERE id = ?').get(r.lastInsertRowid));
  });

  api.patch('/prayers/:id/', requireRoles('pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { status, admin_followup_note } = req.body || {};
    db.prepare('UPDATE prayer_requests SET status = COALESCE(?, status), admin_followup_note = COALESCE(?, admin_followup_note) WHERE id = ?').run(
      status ?? null,
      admin_followup_note ?? null,
      Number(req.params.id)
    );
    res.json(db.prepare('SELECT * FROM prayer_requests WHERE id = ?').get(Number(req.params.id)));
  });

  api.get('/testimonies/', (req: AuthenticatedRequest, res) => {
    const isAdmin = req.authUser && ['admin', 'super_admin'].includes(req.authUser.role);
    const rows = db
      .prepare(
        `SELECT t.*, TRIM(u.first_name || ' ' || u.last_name) as member_name
         FROM testimonies t JOIN users u ON u.id = t.member_id ORDER BY t.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;
    const visible = rows.filter((t) => {
      if (isAdmin) return true;
      if (t.moderation_status === 'approved' && t.is_public_submission) return true;
      if (req.authUser && t.member_id === req.authUser.id) return true;
      return false;
    });
    res.json(visible);
  });

  api.post('/testimonies/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, story, is_public_submission } = req.body || {};
    if (!title || !story) return res.status(400).json({ detail: 'Title and story are required.' });
    // Always created as 'pending' — never auto-published
    const r = db
      .prepare("INSERT INTO testimonies (member_id, title, story, is_public_submission, moderation_status) VALUES (?, ?, ?, ?, 'pending')")
      .run(req.authUser!.id, title, story, is_public_submission === false ? 0 : 1);
    res.status(201).json(db.prepare('SELECT * FROM testimonies WHERE id = ?').get(r.lastInsertRowid));
  });

  api.post('/testimonies/:id/moderate/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const decision = req.body?.status;
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ detail: 'Decision must be approved or rejected.' });
    db.prepare('UPDATE testimonies SET moderation_status = ?, reviewed_by = ? WHERE id = ?').run(decision, req.authUser!.id, Number(req.params.id));
    logAudit(req.authUser!.id, `testimony.${decision}`, 'Testimony', req.params.id);
    res.json(db.prepare('SELECT * FROM testimonies WHERE id = ?').get(Number(req.params.id)));
  });

  // --- Notifications ---
  api.get('/notifications/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    res.json(db.prepare('SELECT * FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC').all(req.authUser!.id));
  });

  api.post('/notifications/:id/mark-read/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?').run(Number(req.params.id), req.authUser!.id);
    res.json({ is_read: true });
  });

  api.get('/notifications/preferences/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('INSERT OR IGNORE INTO notification_preferences (user_id) VALUES (?)').run(req.authUser!.id);
    res.json(db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(req.authUser!.id));
  });

  api.patch('/notifications/preferences/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('INSERT OR IGNORE INTO notification_preferences (user_id) VALUES (?)').run(req.authUser!.id);
    const { email_events, email_announcements, email_celebrations, email_games } = req.body || {};
    db.prepare(
      `UPDATE notification_preferences
       SET email_events = COALESCE(?, email_events),
           email_announcements = COALESCE(?, email_announcements),
           email_celebrations = COALESCE(?, email_celebrations),
           email_games = COALESCE(?, email_games)
       WHERE user_id = ?`
    ).run(
      email_events === undefined ? null : email_events ? 1 : 0,
      email_announcements === undefined ? null : email_announcements ? 1 : 0,
      email_celebrations === undefined ? null : email_celebrations ? 1 : 0,
      email_games === undefined ? null : email_games ? 1 : 0,
      req.authUser!.id
    );
    res.json(db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(req.authUser!.id));
  });

  // --- Games & Gamification (Server-Side Score Calculation Only) ---
  api.get('/games/puzzles/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const isAdmin = ['admin', 'super_admin'].includes(req.authUser!.role);
    const puzzles = (
      isAdmin
        ? db.prepare('SELECT * FROM puzzle_games ORDER BY id ASC').all()
        : db.prepare('SELECT * FROM puzzle_games WHERE is_published = 1 ORDER BY id ASC').all()
    ) as Array<Record<string, unknown>>;
    const result = puzzles.map((p) => {
      const qs = db.prepare('SELECT id, prompt, LENGTH(answer) as answer_length, hint, scripture_reference FROM puzzle_questions WHERE puzzle_id = ?').all(p.id as number);
      return { ...p, questions: qs };
    });
    res.json(result);
  });

  api.post('/games/puzzles/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, category_name, difficulty, time_limit_seconds, points_per_question, questions } = req.body || {};
    if (!title || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ detail: 'Title and at least one question are required.' });
    }
    const r = db
      .prepare('INSERT INTO puzzle_games (title, category_name, difficulty, time_limit_seconds, points_per_question) VALUES (?, ?, ?, ?, ?)')
      .run(title, category_name || 'Scripture', difficulty || 'easy', Number(time_limit_seconds || 180), Number(points_per_question || 25));
    const insQ = db.prepare('INSERT INTO puzzle_questions (puzzle_id, prompt, answer, hint, scripture_reference) VALUES (?, ?, ?, ?, ?)');
    for (const q of questions) {
      if (q.prompt && q.answer) {
        insQ.run(r.lastInsertRowid, q.prompt, String(q.answer).trim().toUpperCase(), q.hint || '', q.scripture_reference || '');
      }
    }
    logAudit(req.authUser!.id, 'game.puzzle_created', 'PuzzleGame', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM puzzle_games WHERE id = ?').get(r.lastInsertRowid));
  });

  api.post('/games/puzzles/:id/submit/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const puzzle = db.prepare('SELECT * FROM puzzle_games WHERE id = ?').get(Number(req.params.id)) as
      | { id: number; title: string; time_limit_seconds: number; points_per_question: number }
      | undefined;
    if (!puzzle) return res.status(404).json({ detail: 'Puzzle not found.' });

    const qs = db.prepare('SELECT id, answer FROM puzzle_questions WHERE puzzle_id = ?').all(puzzle.id) as Array<{ id: number; answer: string }>;
    const answerMap = new Map(qs.map((q) => [q.id, q.answer.trim().toUpperCase()]));
    const submitted = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const elapsed = Math.max(0, Number(req.body?.elapsed_seconds || 0));
    const hintsUsed = Math.max(0, Number(req.body?.hints_used || 0));

    let correct = 0;
    const evaluation: Array<{ question_id: number; correct: boolean }> = [];
    for (const item of submitted) {
      const qid = Number(item.question_id);
      const expected = answerMap.get(qid);
      const isRight = Boolean(expected && String(item.answer || '').trim().toUpperCase() === expected);
      if (isRight) correct++;
      evaluation.push({ question_id: qid, correct: isRight });
    }
    const base = correct * puzzle.points_per_question;
    const speedBonus = correct === qs.length && qs.length > 0 ? Math.max(0, Math.floor((puzzle.time_limit_seconds - elapsed) / 15)) : 0;
    const score = Math.max(0, base + speedBonus - hintsUsed * 5);

    db.prepare(
      'INSERT INTO game_results (user_id, family_id, game_type, game_id, game_title, correct_count, total_items, elapsed_seconds, hints_used, calculated_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.authUser!.id, req.authUser!.family_id, 'puzzle', puzzle.id, puzzle.title, correct, qs.length, elapsed, hintsUsed, score);
    db.prepare('UPDATE member_profiles SET points = points + ? WHERE user_id = ?').run(score, req.authUser!.id);

    res.status(201).json({ score, correct, total: qs.length, evaluation });
  });

  api.get('/games/word-searches/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const isAdmin = ['admin', 'super_admin'].includes(req.authUser!.role);
    const games = (
      isAdmin
        ? db.prepare('SELECT * FROM word_search_games ORDER BY id ASC').all()
        : db.prepare('SELECT * FROM word_search_games WHERE is_published = 1 ORDER BY id ASC').all()
    ) as Array<Record<string, unknown>>;
    const result = games.map((g) => {
      const words = db.prepare('SELECT id, word, clue FROM word_search_words WHERE game_id = ?').all(g.id as number);
      return { ...g, words };
    });
    res.json(result);
  });

  api.post('/games/word-searches/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { title, category_name, difficulty, grid_size, allow_backward, time_limit_seconds, points_per_word, words } = req.body || {};
    if (!title || !Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ detail: 'Title and words list are required.' });
    }
    const r = db
      .prepare('INSERT INTO word_search_games (title, category_name, difficulty, grid_size, allow_backward, time_limit_seconds, points_per_word) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(title, category_name || 'Bible Stories', difficulty || 'easy', Number(grid_size || 12), allow_backward ? 1 : 0, Number(time_limit_seconds || 240), Number(points_per_word || 20));
    const insW = db.prepare('INSERT INTO word_search_words (game_id, word, clue) VALUES (?, ?, ?)');
    for (const w of words) {
      if (w.word) insW.run(r.lastInsertRowid, String(w.word).trim().toUpperCase().replace(/[^A-Z]/g, ''), w.clue || '');
    }
    logAudit(req.authUser!.id, 'game.word_search_created', 'WordSearchGame', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM word_search_games WHERE id = ?').get(r.lastInsertRowid));
  });

  api.post('/games/word-searches/:id/submit/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const game = db.prepare('SELECT * FROM word_search_games WHERE id = ?').get(Number(req.params.id)) as
      | { id: number; title: string; time_limit_seconds: number; points_per_word: number }
      | undefined;
    if (!game) return res.status(404).json({ detail: 'Word search game not found.' });

    const validWords = new Set(
      (db.prepare('SELECT word FROM word_search_words WHERE game_id = ?').all(game.id) as Array<{ word: string }>).map((w) => w.word.toUpperCase())
    );
    const rawFound: unknown[] = Array.isArray(req.body?.found_words) ? req.body.found_words : [];
    const foundWords = new Set<string>(rawFound.map((w) => String(w).trim().toUpperCase()));
    let matched = 0;
    for (const w of foundWords) {
      if (validWords.has(w)) matched++;
    }
    const elapsed = Math.max(0, Number(req.body?.elapsed_seconds || 0));
    const hintsUsed = Math.max(0, Number(req.body?.hints_used || 0));
    const bonus = matched === validWords.size && validWords.size > 0 ? Math.max(0, Math.floor((game.time_limit_seconds - elapsed) / 20)) : 0;
    const score = Math.max(0, matched * game.points_per_word + bonus - hintsUsed * 5);

    db.prepare(
      'INSERT INTO game_results (user_id, family_id, game_type, game_id, game_title, correct_count, total_items, elapsed_seconds, hints_used, calculated_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.authUser!.id, req.authUser!.family_id, 'word_search', game.id, game.title, matched, validWords.size, elapsed, hintsUsed, score);
    db.prepare('UPDATE member_profiles SET points = points + ? WHERE user_id = ?').run(score, req.authUser!.id);

    res.status(201).json({ score, correct: matched, total: validWords.size });
  });

  api.get('/games/leaderboard/', requireAuth as express.RequestHandler, (_req, res) => {
    const individuals = db
      .prepare(
        `SELECT u.id as user_id, TRIM(u.first_name || ' ' || u.last_name) as full_name,
                f.name as family_name, f.color_hex as family_color, mp.points,
                (SELECT COUNT(*) FROM game_results gr WHERE gr.user_id = u.id) as games_played
         FROM member_profiles mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN families f ON f.id = mp.family_id
         ORDER BY mp.points DESC LIMIT 20`
      )
      .all();
    const history = db
      .prepare(
        `SELECT gr.*, TRIM(u.first_name || ' ' || u.last_name) as member_name
         FROM game_results gr JOIN users u ON u.id = gr.user_id ORDER BY gr.created_at DESC LIMIT 30`
      )
      .all();
    res.json({ individuals, history });
  });

  // --- Pastoral Follow-Up (Strictly Restricted) ---
  api.get('/pastoral/', requireRoles('pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT pf.*,
                TRIM(m.first_name || ' ' || m.last_name) as member_name,
                TRIM(COALESCE(l.first_name, '') || ' ' || COALESCE(l.last_name, '')) as assigned_leader_name
         FROM pastoral_followups pf
         JOIN users m ON m.id = pf.member_id
         LEFT JOIN users l ON l.id = pf.assigned_leader_id
         ORDER BY pf.updated_at DESC`
      )
      .all() as Array<Record<string, unknown>>;
    const activities = db
      .prepare(
        `SELECT pa.*, TRIM(u.first_name || ' ' || u.last_name) as actor_name
         FROM pastoral_activities pa LEFT JOIN users u ON u.id = pa.actor_id ORDER BY pa.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;
    res.json(rows.map((r) => ({ ...r, activities: activities.filter((a) => a.record_id === r.id) })));
  });

  api.post('/pastoral/', requireRoles('pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const { member_id, assigned_leader_id, reason, private_notes, follow_up_date } = req.body || {};
    if (!member_id || !reason) return res.status(400).json({ detail: 'Member and reason are required.' });
    const r = db
      .prepare('INSERT INTO pastoral_followups (member_id, assigned_leader_id, reason, private_notes, follow_up_date) VALUES (?, ?, ?, ?, ?)')
      .run(Number(member_id), assigned_leader_id || req.authUser!.id, reason, private_notes || '', follow_up_date || null);
    db.prepare('INSERT INTO pastoral_activities (record_id, actor_id, note) VALUES (?, ?, ?)').run(r.lastInsertRowid, req.authUser!.id, 'Follow-up record created.');
    logAudit(req.authUser!.id, 'pastoral.created', 'PastoralFollowUp', Number(r.lastInsertRowid));
    res.status(201).json(db.prepare('SELECT * FROM pastoral_followups WHERE id = ?').get(r.lastInsertRowid));
  });

  api.patch('/pastoral/:id/', requireRoles('pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const { status, private_notes, activity_note } = req.body || {};
    db.prepare("UPDATE pastoral_followups SET status = COALESCE(?, status), private_notes = COALESCE(?, private_notes), updated_at = datetime('now') WHERE id = ?").run(
      status ?? null,
      private_notes ?? null,
      id
    );
    if (activity_note) {
      db.prepare('INSERT INTO pastoral_activities (record_id, actor_id, note) VALUES (?, ?, ?)').run(id, req.authUser!.id, String(activity_note));
    }
    res.json(db.prepare('SELECT * FROM pastoral_followups WHERE id = ?').get(id));
  });

  // --- Dashboard Stats & Celebrations ---
  api.get('/dashboard/member/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.id;
    const profile = db
      .prepare(
        `SELECT mp.*, f.name as family_name, f.slug as family_slug, f.color_hex as family_color, f.motto as family_motto
         FROM member_profiles mp LEFT JOIN families f ON f.id = mp.family_id WHERE mp.user_id = ?`
      )
      .get(uid) as Record<string, unknown>;
    const attendanceCount = (db.prepare('SELECT COUNT(*) as c FROM attendance_records WHERE member_id = ?').get(uid) as { c: number }).c;
    const recentAttendance = db
      .prepare(
        `SELECT ar.checked_in_at, ar.method, s.title as session_title, s.session_date
         FROM attendance_records ar JOIN attendance_sessions s ON s.id = ar.session_id
         WHERE ar.member_id = ? ORDER BY ar.checked_in_at DESC LIMIT 5`
      )
      .all(uid);
    const readingCompleted = (db.prepare('SELECT COUNT(*) as c FROM member_reading_progress WHERE user_id = ?').get(uid) as { c: number }).c;
    const readingTotal = (db.prepare('SELECT COUNT(*) as c FROM bible_reading_days').get() as { c: number }).c;
    const gameResults = db.prepare('SELECT * FROM game_results WHERE user_id = ? ORDER BY created_at DESC LIMIT 5').all(uid);
    const unreadNotifications = (db.prepare('SELECT COUNT(*) as c FROM notifications WHERE recipient_id = ? AND is_read = 0').get(uid) as { c: number }).c;

    res.json({
      profile,
      attendance_count: attendanceCount,
      recent_attendance: recentAttendance,
      reading_progress: { completed: readingCompleted, total: readingTotal },
      recent_games: gameResults,
      unread_notifications: unreadNotifications,
    });
  });

  api.get('/dashboard/admin-overview/', requireRoles('admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    const totalMembers = (db.prepare('SELECT COUNT(*) as c FROM member_profiles').get() as { c: number }).c;
    const totalAttendance = (db.prepare('SELECT COUNT(*) as c FROM attendance_records').get() as { c: number }).c;
    const upcomingEvents = (db.prepare("SELECT COUNT(*) as c FROM events WHERE end_at >= datetime('now')").get() as { c: number }).c;
    const totalAnnouncements = (db.prepare('SELECT COUNT(*) as c FROM announcements').get() as { c: number }).c;
    const totalGamePlays = (db.prepare('SELECT COUNT(*) as c FROM game_results').get() as { c: number }).c;
    const pendingTestimonies = (db.prepare("SELECT COUNT(*) as c FROM testimonies WHERE moderation_status = 'pending'").get() as { c: number }).c;
    const openFollowups = (db.prepare("SELECT COUNT(*) as c FROM pastoral_followups WHERE status != 'resolved'").get() as { c: number }).c;

    const familyDistribution = db
      .prepare(
        `SELECT f.name, f.slug, f.color_hex, COUNT(mp.id) as member_count,
                (SELECT COUNT(*) FROM attendance_records ar WHERE ar.family_id = f.id) as attendance_count
         FROM families f LEFT JOIN member_profiles mp ON mp.family_id = f.id GROUP BY f.id ORDER BY f.id ASC`
      )
      .all();

    const attendanceTrend = db
      .prepare(
        `SELECT s.title, s.session_date, COUNT(ar.id) as attendees
         FROM attendance_sessions s LEFT JOIN attendance_records ar ON ar.session_id = s.id
         GROUP BY s.id ORDER BY s.session_date ASC LIMIT 8`
      )
      .all();

    res.json({
      total_members: totalMembers,
      total_attendance_records: totalAttendance,
      upcoming_events: upcomingEvents,
      total_announcements: totalAnnouncements,
      total_game_plays: totalGamePlays,
      pending_testimonies: pendingTestimonies,
      open_followups: openFollowups,
      family_distribution: familyDistribution,
      attendance_trend: attendanceTrend,
    });
  });

  api.get('/dashboard/celebrations/', requireAuth as express.RequestHandler, (req, res) => {
    const month = Number(req.query.month || new Date().getMonth() + 1);
    const profiles = db
      .prepare(
        `SELECT TRIM(u.first_name || ' ' || u.last_name) as member_name, f.name as family_name,
                mp.birthday, mp.show_birthday_publicly, mp.wedding_anniversary, mp.show_anniversary_publicly
         FROM member_profiles mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN families f ON f.id = mp.family_id`
      )
      .all() as Array<Record<string, unknown>>;

    const birthdays: Array<{ member_name: string; family_name: string | null; month: number; day: number }> = [];
    const anniversaries: Array<{ member_name: string; family_name: string | null; month: number; day: number }> = [];

    for (const p of profiles) {
      if (p.show_birthday_publicly && p.birthday) {
        const parts = String(p.birthday).split('-');
        if (parts.length === 3 && Number(parts[1]) === month) {
          birthdays.push({ member_name: String(p.member_name), family_name: (p.family_name as string) || null, month, day: Number(parts[2]) });
        }
      }
      if (p.show_anniversary_publicly && p.wedding_anniversary) {
        const parts = String(p.wedding_anniversary).split('-');
        if (parts.length === 3 && Number(parts[1]) === month) {
          anniversaries.push({ member_name: String(p.member_name), family_name: (p.family_name as string) || null, month, day: Number(parts[2]) });
        }
      }
    }

    res.json({ birthdays, anniversaries });
  });

  api.post('/contact/', (req, res) => {
    const { name, email, subject, message } = req.body || {};
    if (!name || !email || !subject || !message) return res.status(400).json({ detail: 'All contact fields are required.' });
    db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
      String(name),
      String(email),
      String(subject),
      String(message)
    );
    res.status(201).json({ detail: 'Thank you for reaching out to CYF AVMCC. Our team will respond shortly.' });
  });

  // --- Site Settings, Site Images, Prayer Points, Achievements, Contact Messages ---
  const UPLOADS_DIR = path.join(DB_DIR, 'uploads');
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const SITE_IMAGE_SLOTS = [
    { key: 'landing_hero', label: 'Landing page hero image', group: 'Landing page', description: 'The big background photo at the top of the home page.', default_url: '' },
    { key: 'landing_about', label: 'Landing page about section image', group: 'Landing page', description: "The photo beside 'A generation anchored in faith, fellowship, and excellence.'", default_url: '' },
    { key: 'about_page', label: 'About page image', group: 'About page', description: 'The main photo on the About CYF AVMCC page.', default_url: '' },
    { key: 'chaplain_portrait', label: 'Chaplain portrait fallback', group: 'Chaplaincy', description: 'Shown on the home page and the chaplain page when no chaplain photo is set.', default_url: '' },
    { key: 'family_agape', label: 'Agape Family card image', group: 'Family cards', description: 'Photo for the Agape family card when the family has no banner.', default_url: '' },
    { key: 'family_gods_favor', label: "God's Favor Family card image", group: 'Family cards', description: "Photo for the God's Favor family card when the family has no banner.", default_url: '' },
    { key: 'family_faith', label: 'Faith Family card image', group: 'Family cards', description: 'Photo for the Faith family card when the family has no banner.', default_url: '' },
    { key: 'family_jesus', label: 'Jesus Family card image', group: 'Family cards', description: 'Photo for the Jesus family card when the family has no banner.', default_url: '' },
  ];

  const MAX_SITE_IMAGE_BYTES = 10 * 1024 * 1024;
  const MIME_TO_EXT: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
  };

  function removeUploadedFile(imageUrl?: string | null) {
    if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
    const filename = path.basename(imageUrl);
    const target = path.join(UPLOADS_DIR, filename);
    if (fs.existsSync(target)) {
      try { fs.unlinkSync(target); } catch { /* ignore */ }
    }
  }

  function parseMultipartImage(req: Request): Promise<{ buffer: Buffer; mime: string } | null> {
    return new Promise((resolve, reject) => {
      const contentType = String(req.headers['content-type'] || '');
      const match = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
      if (!match) return resolve(null);
      const boundary = `--${match[1] || match[2]}`;
      const chunks: Buffer[] = [];
      let total = 0;

      req.on('data', (chunk: Buffer) => {
        total += chunk.length;
        if (total > MAX_SITE_IMAGE_BYTES + 256 * 1024) {
          req.destroy();
          return reject(new Error('FILE_TOO_LARGE'));
        }
        chunks.push(chunk);
      });
      req.on('error', reject);
      req.on('end', () => {
        const body = Buffer.concat(chunks);
        const boundaryBuf = Buffer.from(boundary);
        const headerSep = Buffer.from('\r\n\r\n');
        let start = body.indexOf(boundaryBuf);
        while (start !== -1) {
          const partStart = start + boundaryBuf.length;
          if (body.slice(partStart, partStart + 2).toString() === '--') break;
          const next = body.indexOf(boundaryBuf, partStart);
          if (next === -1) break;
          const part = body.slice(partStart + 2, next - 2);
          const sepIdx = part.indexOf(headerSep);
          if (sepIdx !== -1) {
            const headersText = part.slice(0, sepIdx).toString('utf8');
            if (/name="image"/i.test(headersText)) {
              const mimeMatch = headersText.match(/content-type:\s*([^\r\n;]+)/i);
              const mime = (mimeMatch ? mimeMatch[1] : '').trim().toLowerCase();
              const data = part.slice(sepIdx + 4);
              return resolve({ buffer: data, mime });
            }
          }
          start = next;
        }
        resolve(null);
      });
    });
  }

  function getSiteImageSlots() {
    const saved = new Map(
      (db.prepare('SELECT key, image_url, updated_at FROM site_images').all() as Array<{ key: string; image_url: string; updated_at: string | null }>).map((r) => [r.key, r])
    );
    return SITE_IMAGE_SLOTS.map((slot) => {
      const row = saved.get(slot.key);
      return { ...slot, image_url: row?.image_url || '', updated_at: row?.updated_at || null };
    });
  }

  function escapeHtmlAttr(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function computeWeakEtag(payload: unknown): string {
    return `W/"${crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 20)}"`;
  }

  function sendCachedJson(req: Request, res: Response, payload: unknown) {
    const etag = computeWeakEtag(payload);
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    const rawInm = req.headers['if-none-match'];
    const inm = Array.isArray(rawInm) ? rawInm.join(',') : rawInm || '';
    if (inm && inm.split(',').some((tag) => { const t = tag.trim(); return t === etag || t === '*'; })) {
      return res.status(304).end();
    }
    return res.json(payload);
  }

  function optimizeCloudinaryUrl(url: string, width?: number): string {
    if (!/^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url)) return url;
    const transforms = width ? `f_auto,q_auto,c_limit,w_${width}` : 'f_auto,q_auto';
    if (/\/image\/upload\/[^/]*(?:f_auto|q_auto)/i.test(url)) {
      return width ? url.replace(/\/image\/upload\/[^/]+\//i, `/image/upload/${transforms}/`) : url;
    }
    return url.replace('/image/upload/', `/image/upload/${transforms}/`);
  }

  function injectSiteImagesHtml(html: string): string {
    const slots = getSiteImageSlots();
    const rawHeroUrl = slots.find((s) => s.key === 'landing_hero')?.image_url || '';
    const safeJson = JSON.stringify(slots).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
    let preloadTag = '';
    if (rawHeroUrl && (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(rawHeroUrl) || /^https?:\/\//i.test(rawHeroUrl))) {
      const heroUrl = optimizeCloudinaryUrl(rawHeroUrl, 1200);
      const isCloudinary = /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(rawHeroUrl);
      const srcsetAttr = isCloudinary
        ? ` imagesrcset="${[480, 768, 1200, 1600].map((w) => `${escapeHtmlAttr(optimizeCloudinaryUrl(rawHeroUrl, w))} ${w}w`).join(', ')}" imagesizes="(max-width: 1023px) 100vw, 50vw"`
        : '';
      preloadTag = `<link rel="preload" as="image" href="${escapeHtmlAttr(heroUrl)}"${srcsetAttr} fetchpriority="high" data-cyf-hero-preload="true" />\n`;
    }
    const bootstrapScript = `<script>window.__CYF_SITE_IMAGES__=${safeJson};</script>\n`;
    return html.replace('</head>', `${preloadTag}${bootstrapScript}</head>`);
  }

  api.get('/dashboard/public-landing/', (req, res) => {
    const site_images = getSiteImageSlots();
    db.prepare('INSERT OR IGNORE INTO site_settings (id) VALUES (1)').run();
    const site_settings = db.prepare('SELECT * FROM site_settings WHERE id = 1').get();
    const families = db
      .prepare(
        `SELECT f.*,
                TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')) as leader_name,
                COUNT(DISTINCT mp.id) as member_count,
                COALESCE(SUM(mp.points), 0) as total_points
         FROM families f
         LEFT JOIN users u ON u.id = f.leader_id
         LEFT JOIN member_profiles mp ON mp.family_id = f.id
         GROUP BY f.id
         ORDER BY f.id ASC`
      )
      .all();
    const chaplain = db.prepare('SELECT * FROM current_chaplain ORDER BY id DESC LIMIT 1').get() || null;
    const leaders = db
      .prepare('SELECT * FROM historical_leadership WHERE is_archived = 0 ORDER BY tenure_start_year DESC')
      .all();
    const now = Date.now();
    const events = (
      db
        .prepare(
          `SELECT e.*, f.name as family_name, f.slug as family_slug,
                  (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) as registration_count
           FROM events e
           LEFT JOIN families f ON f.id = e.family_id
           WHERE e.is_published = 1 AND e.family_id IS NULL
           ORDER BY e.start_at ASC`
        )
        .all() as Array<Record<string, unknown>>
    ).filter((ev) => new Date(String(ev.end_at)).getTime() >= now);
    const announcements = (
      db
        .prepare(
          `SELECT a.*, f.name as target_family_name, f.slug as target_family_slug
           FROM announcements a
           LEFT JOIN families f ON f.id = a.target_family_id
           WHERE a.is_published = 1 AND a.target_family_id IS NULL
           ORDER BY a.publish_at DESC`
        )
        .all() as Array<Record<string, unknown>>
    )
      .filter((a) => new Date(String(a.publish_at)).getTime() <= now)
      .slice(0, 10);
    const rawAlbums = db
      .prepare('SELECT * FROM media_albums WHERE is_published = 1 ORDER BY id DESC')
      .all() as Array<Record<string, unknown>>;
    const rawItems = db
      .prepare('SELECT * FROM media_items ORDER BY id DESC')
      .all() as Array<Record<string, unknown>>;
    const albums = rawAlbums.map((a) => ({ ...a, items: rawItems.filter((i) => i.album_id === a.id) }));

    return sendCachedJson(req, res, {
      site_images,
      site_settings,
      families,
      chaplain,
      leaders,
      events,
      announcements,
      albums,
    });
  });

  api.get('/site-images/', (req, res) => {
    return sendCachedJson(req, res, getSiteImageSlots());
  });

  api.delete('/site-images/:key/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const slot = SITE_IMAGE_SLOTS.find((s) => s.key === req.params.key);
    if (!slot) return res.status(404).json({ detail: 'Image slot not found.' });
    const existing = db.prepare('SELECT image_url FROM site_images WHERE key = ?').get(slot.key) as { image_url: string } | undefined;
    db.prepare('DELETE FROM site_images WHERE key = ?').run(slot.key);
    if (existing?.image_url) removeUploadedFile(existing.image_url);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ...slot, image_url: '', updated_at: null });
  });

  api.post('/site-images/:key/', requireRoles('admin', 'super_admin') as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    const slot = SITE_IMAGE_SLOTS.find((s) => s.key === req.params.key);
    if (!slot) return res.status(404).json({ detail: 'Image slot not found.' });

    try {
      const parsed = await parseMultipartImage(req);
      if (!parsed || parsed.buffer.length === 0) {
        return res.status(400).json({ detail: 'Choose an image file to upload.' });
      }
      if (parsed.buffer.length > MAX_SITE_IMAGE_BYTES) {
        return res.status(400).json({ detail: 'That image is larger than 10 MB.' });
      }
      const ext = MIME_TO_EXT[parsed.mime];
      if (!ext) {
        return res.status(400).json({ detail: 'Only JPG, PNG, WebP, GIF, or AVIF images are allowed.' });
      }

      const hash = crypto.createHash('sha256').update(parsed.buffer).digest('hex').slice(0, 12);
      const filename = `${slot.key}-${hash}${ext}`;
      const outPath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(outPath, parsed.buffer);

      const imageUrl = `/uploads/${filename}`;
      const existing = db.prepare('SELECT image_url FROM site_images WHERE key = ?').get(slot.key) as { image_url: string } | undefined;
      if (existing?.image_url && existing.image_url !== imageUrl) {
        removeUploadedFile(existing.image_url);
      }

      const updatedAt = new Date().toISOString();
      db.prepare(
        `INSERT INTO site_images (key, image_url, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET image_url = excluded.image_url, updated_at = excluded.updated_at`
      ).run(slot.key, imageUrl, updatedAt);

      logAudit(req.authUser?.id ?? null, 'site_image.updated', 'SiteImage', slot.key, { image_url: imageUrl });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ...slot, image_url: imageUrl, updated_at: updatedAt });
    } catch (err: any) {
      if (err?.message === 'FILE_TOO_LARGE') {
        return res.status(400).json({ detail: 'That image is larger than 10 MB.' });
      }
      res.status(500).json({ detail: 'Could not save that image. Please try again.' });
    }
  });

  api.get('/site-settings/', (_req, res) => {
    db.prepare('INSERT OR IGNORE INTO site_settings (id) VALUES (1)').run();
    res.json(db.prepare('SELECT * FROM site_settings WHERE id = 1').get());
  });

  api.patch('/site-settings/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('INSERT OR IGNORE INTO site_settings (id) VALUES (1)').run();
    const fields = ['church_name', 'fellowship_name', 'tagline', 'service_times', 'venue', 'contact_email', 'contact_phone', 'address', 'facebook_url', 'instagram_url', 'youtube_url'];
    const body = req.body || {};
    for (const f of fields) {
      if (body[f] !== undefined) {
        db.prepare(`UPDATE site_settings SET ${f} = ?, updated_at = datetime('now') WHERE id = 1`).run(String(body[f]));
      }
    }
    res.json(db.prepare('SELECT * FROM site_settings WHERE id = 1').get());
  });

  api.get('/prayer-points/', (req: AuthenticatedRequest, res) => {
    const isAdmin = req.authUser && ['content_manager', 'pastoral_leader', 'admin', 'super_admin'].includes(req.authUser.role);
    const rows = isAdmin
      ? db.prepare('SELECT * FROM prayer_points ORDER BY prayer_date DESC, id DESC').all()
      : db.prepare('SELECT * FROM prayer_points WHERE is_published = 1 ORDER BY prayer_date DESC, id DESC').all();
    res.json(rows.map((r: any) => ({ ...r, is_published: Boolean(r.is_published) })));
  });

  api.post('/prayer-points/', requireRoles('content_manager', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { title, description, bible_reference, prayer_date, is_published } = req.body || {};
    if (!title) return res.status(400).json({ detail: 'Title is required.' });
    const r = db
      .prepare('INSERT INTO prayer_points (title, description, bible_reference, prayer_date, is_published) VALUES (?, ?, ?, ?, ?)')
      .run(String(title), String(description || ''), String(bible_reference || ''), String(prayer_date || new Date().toISOString().slice(0, 10)), is_published === false ? 0 : 1);
    const row = db.prepare('SELECT * FROM prayer_points WHERE id = ?').get(r.lastInsertRowid) as any;
    res.status(201).json({ ...row, is_published: Boolean(row.is_published) });
  });

  api.patch('/prayer-points/:id/', requireRoles('content_manager', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const id = Number(req.params.id);
    const { title, description, bible_reference, prayer_date, is_published } = req.body || {};
    db.prepare(
      'UPDATE prayer_points SET title = COALESCE(?, title), description = COALESCE(?, description), bible_reference = COALESCE(?, bible_reference), prayer_date = COALESCE(?, prayer_date), is_published = COALESCE(?, is_published) WHERE id = ?'
    ).run(title ?? null, description ?? null, bible_reference ?? null, prayer_date ?? null, is_published === undefined ? null : is_published ? 1 : 0, id);
    const row = db.prepare('SELECT * FROM prayer_points WHERE id = ?').get(id) as any;
    if (!row) return res.status(404).json({ detail: 'Prayer point not found.' });
    res.json({ ...row, is_published: Boolean(row.is_published) });
  });

  api.delete('/prayer-points/:id/', requireRoles('content_manager', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM prayer_points WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  api.get('/games/achievements/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const profile = db.prepare('SELECT points FROM member_profiles WHERE user_id = ?').get(req.authUser!.id) as { points: number } | undefined;
    const pts = profile?.points || 0;
    const rows = db.prepare('SELECT * FROM achievements ORDER BY points_threshold ASC').all() as Array<Record<string, unknown>>;
    res.json(
      rows.map((a) => ({
        ...a,
        earned: pts >= Number(a.points_threshold),
        earned_at: null,
        earned_count: (db.prepare('SELECT COUNT(*) as c FROM member_profiles WHERE points >= ?').get(Number(a.points_threshold)) as { c: number }).c,
      }))
    );
  });

  api.post('/games/achievements/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { name, description, points_threshold } = req.body || {};
    if (!name) return res.status(400).json({ detail: 'Name is required.' });
    const r = db
      .prepare('INSERT INTO achievements (name, description, points_threshold) VALUES (?, ?, ?)')
      .run(String(name), String(description || ''), Number(points_threshold || 50));
    res.status(201).json({ ...(db.prepare('SELECT * FROM achievements WHERE id = ?').get(r.lastInsertRowid) as object), earned: false, earned_at: null, earned_count: 0 });
  });

  api.patch('/games/achievements/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const id = Number(req.params.id);
    const { name, description, points_threshold } = req.body || {};
    db.prepare('UPDATE achievements SET name = COALESCE(?, name), description = COALESCE(?, description), points_threshold = COALESCE(?, points_threshold) WHERE id = ?').run(
      name ?? null, description ?? null, points_threshold === undefined ? null : Number(points_threshold), id
    );
    const row = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ detail: 'Achievement not found.' });
    res.json({ ...(row as object), earned: false, earned_at: null, earned_count: 0 });
  });

  api.delete('/games/achievements/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM achievements WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  // Contact messages (full CRUD + legacy /contact/)
  api.get('/contact-messages/', requireRoles('admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    res.json(db.prepare('SELECT * FROM contact_messages WHERE is_deleted = 0 ORDER BY created_at DESC').all());
  });
  api.post('/contact-messages/', (req, res) => {
    const { name, email, subject, message, website } = req.body || {};
    if (website) return res.status(201).json({ detail: 'Thank you for reaching out.' });
    if (!name || !email || !subject || !message) return res.status(400).json({ detail: 'All contact fields are required.' });
    const r = db
      .prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)')
      .run(String(name), String(email), String(subject), String(message));
    res.status(201).json({ id: Number(r.lastInsertRowid), detail: 'Thank you for reaching out to CYF AVMCC. Our team will respond shortly.' });
  });
  api.post('/contact-messages/:id/mark-read/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare("UPDATE contact_messages SET is_read = 1, read_at = datetime('now') WHERE id = ?").run(Number(req.params.id));
    res.json(db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(Number(req.params.id)));
  });
  api.post('/contact-messages/:id/archive/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('UPDATE contact_messages SET is_archived = 1 WHERE id = ?').run(Number(req.params.id));
    res.json(db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(Number(req.params.id)));
  });
  api.post('/contact-messages/:id/unarchive/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('UPDATE contact_messages SET is_archived = 0 WHERE id = ?').run(Number(req.params.id));
    res.json(db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(Number(req.params.id)));
  });
  api.delete('/contact-messages/:id/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('UPDATE contact_messages SET is_deleted = 1 WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  // Compatibility aliases matching updated frontend services
  api.get('/dashboard/admin-attention/', requireRoles('admin', 'super_admin') as express.RequestHandler, (_req, res) => {
    const pending_testimonies = (db.prepare("SELECT COUNT(*) as c FROM testimonies WHERE moderation_status = 'pending'").get() as { c: number }).c;
    const pending_prayers = (db.prepare("SELECT COUNT(*) as c FROM prayer_requests WHERE status = 'submitted'").get() as { c: number }).c;
    const unread_contact_messages = (db.prepare('SELECT COUNT(*) as c FROM contact_messages WHERE is_read = 0 AND is_archived = 0 AND is_deleted = 0').get() as { c: number }).c;
    res.json({ pending_testimonies, pending_prayers, unread_contact_messages });
  });

  api.post('/attendance/sessions/:id/close/', requireRoles('family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('UPDATE attendance_sessions SET is_active = 0 WHERE id = ?').run(Number(req.params.id));
    res.json(db.prepare('SELECT * FROM attendance_sessions WHERE id = ?').get(Number(req.params.id)));
  });
  api.delete('/attendance/sessions/:id/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM attendance_sessions WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });
  api.post('/attendance/sessions/check-in/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const code = String(req.body?.code || req.body?.qr_token || '').trim();
    if (!code) return res.status(400).json({ detail: 'Check-in code is required.' });
    const session = db.prepare('SELECT * FROM attendance_sessions WHERE (qr_token = ? OR check_in_code = ?) AND is_active = 1').get(code, code) as
      | { id: number; title: string; qr_expires_at: string }
      | undefined;
    if (!session) return res.status(400).json({ detail: 'Invalid or inactive attendance code.' });
    if (new Date(session.qr_expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ detail: 'This attendance code has expired.' });
    }
    const dup = db.prepare('SELECT id FROM attendance_records WHERE session_id = ? AND member_id = ?').get(session.id, req.authUser!.id);
    if (dup) return res.status(409).json({ detail: 'Attendance already recorded for this service.' });
    db.prepare('INSERT INTO attendance_records (session_id, member_id, family_id, method) VALUES (?, ?, ?, ?)').run(
      session.id, req.authUser!.id, req.authUser!.family_id, 'qr_scan'
    );
    res.status(201).json({ detail: `Attendance confirmed for ${session.title}.`, session_title: session.title });
  });
  api.get('/attendance/sessions/my-history/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT ar.*, ar.session_id as session, s.title as session_title, s.session_date, f.name as family_name
         FROM attendance_records ar
         JOIN attendance_sessions s ON s.id = ar.session_id
         LEFT JOIN families f ON f.id = ar.family_id
         WHERE ar.member_id = ?
         ORDER BY ar.checked_in_at DESC`
      )
      .all(req.authUser!.id);
    res.json(rows);
  });

  api.post('/resources/:id/record_download/', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('UPDATE resources SET download_count = download_count + 1 WHERE id = ?').run(id);
    res.json(db.prepare('SELECT * FROM resources WHERE id = ?').get(id));
  });
  api.get('/resources/:id/download-text/', (req, res) => {
    const row = db.prepare('SELECT title, preview_text, description FROM resources WHERE id = ?').get(Number(req.params.id)) as
      | { title: string; preview_text: string; description: string }
      | undefined;
    if (!row) return res.status(404).send('Not found');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cyf-resource-${req.params.id}.txt"`);
    res.send(`${row.title}\n${'='.repeat(row.title.length)}\n\n${row.description}\n\n${row.preview_text}`);
  });
  api.patch('/resources/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const id = Number(req.params.id);
    const { title, category, description, preview_text, file_url, is_published } = req.body || {};
    db.prepare('UPDATE resources SET title = COALESCE(?, title), category = COALESCE(?, category), description = COALESCE(?, description), preview_text = COALESCE(?, preview_text), file_url = COALESCE(?, file_url), is_published = COALESCE(?, is_published) WHERE id = ?').run(
      title ?? null, category ?? null, description ?? null, preview_text ?? null, file_url ?? null, is_published === undefined ? null : is_published ? 1 : 0, id
    );
    res.json(db.prepare('SELECT * FROM resources WHERE id = ?').get(id));
  });
  api.delete('/resources/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM resources WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  api.patch('/events/:slug/', requireRoles('content_manager', 'family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { title, category, description, venue, start_at, end_at, family_id, is_featured, banner_url, is_published } = req.body || {};
    db.prepare(
      'UPDATE events SET title = COALESCE(?, title), category = COALESCE(?, category), description = COALESCE(?, description), venue = COALESCE(?, venue), start_at = COALESCE(?, start_at), end_at = COALESCE(?, end_at), family_id = COALESCE(?, family_id), is_featured = COALESCE(?, is_featured), banner_url = COALESCE(?, banner_url), is_published = COALESCE(?, is_published) WHERE slug = ?'
    ).run(
      title ?? null, category ?? null, description ?? null, venue ?? null, start_at ?? null, end_at ?? null,
      family_id ?? null, is_featured === undefined ? null : is_featured ? 1 : 0, banner_url ?? null,
      is_published === undefined ? null : is_published ? 1 : 0, req.params.slug
    );
    res.json(db.prepare('SELECT * FROM events WHERE slug = ?').get(req.params.slug));
  });

  api.patch('/announcements/:id/', requireRoles('content_manager', 'family_leader', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) as Record<string, unknown> | undefined;
      if (!existing) return res.status(404).json({ detail: 'Announcement not found.' });

      const isMultipart = String(req.headers['content-type'] || '').toLowerCase().includes('multipart/form-data');
      const multipart = isMultipart ? await parseMultipartForm(req) : null;
      const bodyData = (multipart ? multipart.fields : req.body) || {};

      const hasTarget =
        Object.prototype.hasOwnProperty.call(bodyData, 'target_family') ||
        Object.prototype.hasOwnProperty.call(bodyData, 'target_family_id');
      const rawTarget = Object.prototype.hasOwnProperty.call(bodyData, 'target_family')
        ? bodyData.target_family
        : bodyData.target_family_id;
      const nextTargetId = hasTarget
        ? rawTarget === null || rawTarget === undefined || String(rawTarget).trim() === ''
          ? null
          : Number(rawTarget)
        : (existing.target_family_id as number | null);

      if (nextTargetId !== null && (!Number.isInteger(nextTargetId) || !db.prepare('SELECT id FROM families WHERE id = ?').get(nextTargetId))) {
        return res.status(400).json({ detail: 'Selected family was not found.' });
      }
      if (req.authUser?.role === 'family_leader') {
        const ledFamilyId = getLedFamilyId(req.authUser);
        if (existing.author_id !== req.authUser.id || existing.target_family_id !== ledFamilyId || nextTargetId !== ledFamilyId) {
          return res.status(403).json({ detail: 'Family leaders can only manage their own family announcements.' });
        }
      }

      const nextTitle = bodyData.title !== undefined ? String(bodyData.title).trim() : String(existing.title || '');
      const nextCategory = bodyData.category !== undefined ? String(bodyData.category).trim() : String(existing.category || 'Fellowship');
      const nextSummary = bodyData.summary !== undefined ? String(bodyData.summary).trim() : String(existing.summary || '');
      const nextBody = bodyData.body !== undefined ? String(bodyData.body).trim() : String(existing.body || '');
      const nextPublishAt = bodyData.publish_at !== undefined && String(bodyData.publish_at).trim()
        ? String(bodyData.publish_at).trim()
        : String(existing.publish_at);
      const nextPublished =
        bodyData.is_published === undefined
          ? (existing.is_published ? 1 : 0)
          : bodyData.is_published === false || bodyData.is_published === 'false' || bodyData.is_published === 0 || bodyData.is_published === '0'
          ? 0
          : 1;
      const uploadedUrl = multipart ? saveAnnouncementImage(multipart.image) : null;
      const nextImageUrl = uploadedUrl ?? (bodyData.image_url !== undefined ? String(bodyData.image_url || '').trim() : String(existing.image_url || ''));

      db.prepare(
        'UPDATE announcements SET title = ?, category = ?, summary = ?, body = ?, target_family_id = ?, publish_at = ?, is_published = ?, image_url = ? WHERE id = ?'
      ).run(nextTitle, nextCategory, nextSummary, nextBody, nextTargetId, nextPublishAt, nextPublished, nextImageUrl, id);
      logAudit(req.authUser!.id, 'announcement.updated', 'Announcement', id);
      res.json(getAnnouncementById(id));
    } catch (err: any) {
      if (err?.message === 'FILE_TOO_LARGE') return res.status(400).json({ detail: 'That image is larger than 10 MB.' });
      if (err?.message === 'INVALID_IMAGE_TYPE') return res.status(400).json({ detail: 'Only JPG, PNG, WebP, GIF, or AVIF images are allowed.' });
      return res.status(500).json({ detail: 'Could not update announcement.' });
    }
  });

  api.patch('/sermons/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const id = Number(req.params.id);
    const { title, speaker, sermon_date, scripture_references, series, description, video_url, audio_url, duration_minutes, is_published } = req.body || {};
    db.prepare(
      'UPDATE sermons SET title = COALESCE(?, title), speaker = COALESCE(?, speaker), sermon_date = COALESCE(?, sermon_date), scripture_references = COALESCE(?, scripture_references), series = COALESCE(?, series), description = COALESCE(?, description), video_url = COALESCE(?, video_url), audio_url = COALESCE(?, audio_url), duration_minutes = COALESCE(?, duration_minutes), is_published = COALESCE(?, is_published) WHERE id = ?'
    ).run(title ?? null, speaker ?? null, sermon_date ?? null, scripture_references ?? null, series ?? null, description ?? null, video_url ?? null, audio_url ?? null, duration_minutes === undefined ? null : Number(duration_minutes), is_published === undefined ? null : is_published ? 1 : 0, id);
    res.json(db.prepare('SELECT * FROM sermons WHERE id = ?').get(id));
  });
  api.delete('/sermons/:id/', requireRoles('content_manager', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM sermons WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  api.patch('/spiritual/daily-manna/:id/', requireRoles('content_manager', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const id = Number(req.params.id);
    const { devotional_date, title, scripture_reference, scripture_text, reflection, prayer_points, author, is_published } = req.body || {};
    db.prepare(
      'UPDATE daily_manna SET devotional_date = COALESCE(?, devotional_date), title = COALESCE(?, title), scripture_reference = COALESCE(?, scripture_reference), scripture_text = COALESCE(?, scripture_text), reflection = COALESCE(?, reflection), prayer_points = COALESCE(?, prayer_points), author = COALESCE(?, author), is_published = COALESCE(?, is_published) WHERE id = ?'
    ).run(devotional_date ?? null, title ?? null, scripture_reference ?? null, scripture_text ?? null, reflection ?? null, prayer_points ?? null, author ?? null, is_published === undefined ? null : is_published ? 1 : 0, id);
    res.json(db.prepare('SELECT * FROM daily_manna WHERE id = ?').get(id));
  });
  api.delete('/spiritual/daily-manna/:id/', requireRoles('content_manager', 'pastoral_leader', 'admin', 'super_admin') as express.RequestHandler, (req, res) => {
    db.prepare('DELETE FROM daily_manna WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  });

  api.post('/spiritual/reading-plans/toggle_day/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const dayId = Number(req.body?.reading_day_id);
    if (!dayId) return res.status(400).json({ detail: 'reading_day_id is required.' });
    const existing = db.prepare('SELECT id FROM member_reading_progress WHERE user_id = ? AND reading_day_id = ?').get(req.authUser!.id, dayId) as { id: number } | undefined;
    if (existing) {
      db.prepare('DELETE FROM member_reading_progress WHERE id = ?').run(existing.id);
      return res.json({ completed: false });
    }
    db.prepare('INSERT INTO member_reading_progress (user_id, reading_day_id) VALUES (?, ?)').run(req.authUser!.id, dayId);
    res.json({ completed: true });
  });
  api.get('/spiritual/reading-days/', requireAuth as express.RequestHandler, (_req, res) => {
    res.json(db.prepare('SELECT *, plan_id as plan FROM bible_reading_days ORDER BY plan_id ASC, day_number ASC').all());
  });

  api.post('/testimonies/:id/approve/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare("UPDATE testimonies SET moderation_status = 'approved', reviewed_by = ? WHERE id = ?").run(req.authUser!.id, Number(req.params.id));
    logAudit(req.authUser!.id, 'testimony.approved', 'Testimony', req.params.id);
    res.json(db.prepare('SELECT * FROM testimonies WHERE id = ?').get(Number(req.params.id)));
  });
  api.post('/testimonies/:id/reject/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare("UPDATE testimonies SET moderation_status = 'rejected', reviewed_by = ? WHERE id = ?").run(req.authUser!.id, Number(req.params.id));
    logAudit(req.authUser!.id, 'testimony.rejected', 'Testimony', req.params.id);
    res.json(db.prepare('SELECT * FROM testimonies WHERE id = ?').get(Number(req.params.id)));
  });

  api.post('/notifications/:id/mark_read/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?').run(Number(req.params.id), req.authUser!.id);
    res.json({ is_read: true });
  });
  api.post('/notifications/admin-send/', requireRoles('admin', 'super_admin') as express.RequestHandler, (req, res) => {
    const { title, message, category, action_url } = req.body || {};
    if (!title || !message) return res.status(400).json({ detail: 'Title and message are required.' });
    const users = db.prepare('SELECT id FROM users').all() as Array<{ id: number }>;
    const ins = db.prepare('INSERT INTO notifications (recipient_id, category, title, message, action_url) VALUES (?, ?, ?, ?, ?)');
    for (const u of users) ins.run(u.id, category || 'announcement', String(title), String(message), String(action_url || ''));
    res.status(201).json({ sent: users.length });
  });

  api.post('/games/puzzles/:id/start/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const puzzle = db.prepare('SELECT * FROM puzzle_games WHERE id = ?').get(Number(req.params.id)) as { id: number; time_limit_seconds: number } | undefined;
    if (!puzzle) return res.status(404).json({ detail: 'Puzzle not found.' });
    const sessionKey = crypto.randomBytes(16).toString('hex');
    const startedAt = new Date().toISOString();
    db.prepare('INSERT INTO game_sessions (session_key, user_id, game_type, game_id, started_at) VALUES (?, ?, ?, ?, ?)').run(
      sessionKey, req.authUser!.id, 'puzzle', puzzle.id, startedAt
    );
    res.status(201).json({ session_key: sessionKey, started_at: startedAt, time_limit_seconds: puzzle.time_limit_seconds });
  });
  api.post('/games/puzzles/:id/use-hint/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const sessionKey = String(req.body?.session_key || '');
    db.prepare('UPDATE game_sessions SET hints_used = hints_used + 1 WHERE session_key = ? AND user_id = ?').run(sessionKey, req.authUser!.id);
    const s = db.prepare('SELECT hints_used FROM game_sessions WHERE session_key = ?').get(sessionKey) as { hints_used: number } | undefined;
    res.json({ hints_used: s?.hints_used || 0 });
  });
  api.post('/games/word-searches/:id/start/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const game = db.prepare('SELECT * FROM word_search_games WHERE id = ?').get(Number(req.params.id)) as { id: number; time_limit_seconds: number } | undefined;
    if (!game) return res.status(404).json({ detail: 'Word search game not found.' });
    const sessionKey = crypto.randomBytes(16).toString('hex');
    const startedAt = new Date().toISOString();
    db.prepare('INSERT INTO game_sessions (session_key, user_id, game_type, game_id, started_at) VALUES (?, ?, ?, ?, ?)').run(
      sessionKey, req.authUser!.id, 'word_search', game.id, startedAt
    );
    res.status(201).json({ session_key: sessionKey, started_at: startedAt, time_limit_seconds: game.time_limit_seconds });
  });
  api.post('/games/word-searches/:id/use-hint/', requireAuth as express.RequestHandler, (req: AuthenticatedRequest, res) => {
    const sessionKey = String(req.body?.session_key || '');
    db.prepare('UPDATE game_sessions SET hints_used = hints_used + 1 WHERE session_key = ? AND user_id = ?').run(sessionKey, req.authUser!.id);
    const s = db.prepare('SELECT hints_used FROM game_sessions WHERE session_key = ?').get(sessionKey) as { hints_used: number } | undefined;
    res.json({ hints_used: s?.hints_used || 0 });
  });

  app.use('/api/v1', api);

  // Serve admin-uploaded images with immutable caching (filenames are content-hashed)
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '365d', immutable: true }));

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/uploads/')) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectSiteImagesHtml(transformed);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }).send(injectSiteImagesHtml(distIndexHtml));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CYF AVMCC platform listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
