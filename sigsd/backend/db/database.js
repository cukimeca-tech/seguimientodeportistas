const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/sigsd.db');

// ensure data dir exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let db;

function getDB() {
  if (!db) db = new Database(DB_PATH);
  return db;
}

function initDB() {
  const db = getDB();
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    -- ── USERS ──────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL CHECK(role IN ('admin','entrenador','deportista','medico','psicologo','familiar')),
      avatar      TEXT,
      club_id     INTEGER DEFAULT 1,
      active      INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- ── DISCIPLINES ────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS disciplines (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      name  TEXT NOT NULL,
      icon  TEXT DEFAULT '⚽'
    );

    -- ── CATEGORIES ─────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS categories (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      name           TEXT NOT NULL,
      discipline_id  INTEGER REFERENCES disciplines(id),
      min_age        INTEGER,
      max_age        INTEGER
    );

    -- ── ATHLETES ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS athletes (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER REFERENCES users(id),
      first_name     TEXT NOT NULL,
      last_name      TEXT NOT NULL,
      dni            TEXT UNIQUE,
      birth_date     TEXT,
      photo          TEXT,
      position       TEXT,
      category_id    INTEGER REFERENCES categories(id),
      discipline_id  INTEGER REFERENCES disciplines(id),
      license_num    TEXT,
      join_date      TEXT DEFAULT (date('now')),
      status         TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','injured','suspended')),
      blood_group    TEXT,
      allergies      TEXT,
      emergency_name TEXT,
      emergency_phone TEXT,
      emergency_rel  TEXT,
      insurance      TEXT,
      created_at     TEXT DEFAULT (datetime('now'))
    );

    -- ── ATHLETE_TRAINER ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS athlete_trainer (
      athlete_id  INTEGER REFERENCES athletes(id),
      trainer_id  INTEGER REFERENCES users(id),
      PRIMARY KEY (athlete_id, trainer_id)
    );

    -- ── TRAINING SESSIONS ──────────────────────────────────
    CREATE TABLE IF NOT EXISTS training_sessions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      title          TEXT NOT NULL,
      session_date   TEXT NOT NULL,
      start_time     TEXT,
      duration_min   INTEGER DEFAULT 90,
      type           TEXT DEFAULT 'integrated',
      intensity      TEXT DEFAULT 'media' CHECK(intensity IN ('baja','media','alta','maxima')),
      objectives     TEXT,
      notes          TEXT,
      trainer_id     INTEGER REFERENCES users(id),
      discipline_id  INTEGER REFERENCES disciplines(id),
      category_id    INTEGER REFERENCES categories(id),
      location       TEXT,
      status         TEXT DEFAULT 'planned' CHECK(status IN ('planned','completed','cancelled')),
      created_at     TEXT DEFAULT (datetime('now'))
    );

    -- ── EXERCISES ──────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS exercises (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      description TEXT,
      category    TEXT,
      discipline_id INTEGER REFERENCES disciplines(id),
      created_by  INTEGER REFERENCES users(id)
    );

    -- ── SESSION_EXERCISES ──────────────────────────────────
    CREATE TABLE IF NOT EXISTS session_exercises (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id  INTEGER REFERENCES training_sessions(id) ON DELETE CASCADE,
      exercise_id INTEGER REFERENCES exercises(id),
      custom_name TEXT,
      sets        INTEGER,
      reps        TEXT,
      duration    TEXT,
      distance    TEXT,
      rest_sec    INTEGER,
      notes       TEXT,
      order_num   INTEGER DEFAULT 0,
      completed   INTEGER DEFAULT 0
    );

    -- ── ATTENDANCE ─────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS attendance (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id  INTEGER REFERENCES training_sessions(id) ON DELETE CASCADE,
      athlete_id  INTEGER REFERENCES athletes(id),
      status      TEXT DEFAULT 'absent' CHECK(status IN ('present','late','absent','justified')),
      checkin_at  TEXT,
      notes       TEXT,
      UNIQUE(session_id, athlete_id)
    );

    -- ── MATCHES ────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS matches (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      match_date    TEXT NOT NULL,
      rival         TEXT NOT NULL,
      competition   TEXT,
      location      TEXT,
      is_home       INTEGER DEFAULT 1,
      goals_for     INTEGER DEFAULT 0,
      goals_against INTEGER DEFAULT 0,
      result        TEXT,
      notes         TEXT,
      trainer_id    INTEGER REFERENCES users(id),
      discipline_id INTEGER REFERENCES disciplines(id),
      category_id   INTEGER REFERENCES categories(id),
      created_at    TEXT DEFAULT (datetime('now'))
    );

    -- ── MATCH_STATS (per athlete per match) ────────────────
    CREATE TABLE IF NOT EXISTS match_stats (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id    INTEGER REFERENCES matches(id) ON DELETE CASCADE,
      athlete_id  INTEGER REFERENCES athletes(id),
      minutes     INTEGER DEFAULT 0,
      goals       INTEGER DEFAULT 0,
      assists     INTEGER DEFAULT 0,
      yellow_cards INTEGER DEFAULT 0,
      red_cards   INTEGER DEFAULT 0,
      rating      REAL,
      km_run      REAL,
      shots       INTEGER DEFAULT 0,
      shots_on_target INTEGER DEFAULT 0,
      extra_stats TEXT,
      notes       TEXT,
      UNIQUE(match_id, athlete_id)
    );

    -- ── WELLNESS ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS wellness (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id  INTEGER REFERENCES athletes(id),
      log_date    TEXT NOT NULL,
      sleep_hours REAL,
      fatigue     INTEGER CHECK(fatigue BETWEEN 1 AND 10),
      stress      INTEGER CHECK(stress BETWEEN 1 AND 10),
      motivation  INTEGER CHECK(motivation BETWEEN 1 AND 10),
      muscle_pain INTEGER CHECK(muscle_pain BETWEEN 1 AND 10),
      rpe_post    INTEGER CHECK(rpe_post BETWEEN 1 AND 10),
      mood        TEXT,
      notes       TEXT,
      UNIQUE(athlete_id, log_date)
    );

    -- ── INJURIES ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS injuries (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id    INTEGER REFERENCES athletes(id),
      injury_date   TEXT NOT NULL,
      injury_type   TEXT,
      body_zone     TEXT,
      diagnosis     TEXT,
      treatment     TEXT,
      estimated_days INTEGER,
      actual_days    INTEGER,
      status        TEXT DEFAULT 'active' CHECK(status IN ('active','recovering','discharged')),
      discharge_date TEXT,
      reported_by   INTEGER REFERENCES users(id),
      created_at    TEXT DEFAULT (datetime('now'))
    );

    -- ── PHYSICAL METRICS ───────────────────────────────────
    CREATE TABLE IF NOT EXISTS physical_metrics (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id  INTEGER REFERENCES athletes(id),
      test_date   TEXT NOT NULL,
      metric_type TEXT NOT NULL,
      value       REAL NOT NULL,
      unit        TEXT,
      notes       TEXT,
      recorded_by INTEGER REFERENCES users(id)
    );

    -- ── PSYCH SESSIONS ─────────────────────────────────────
    CREATE TABLE IF NOT EXISTS psych_sessions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id   INTEGER REFERENCES athletes(id),
      psychologist_id INTEGER REFERENCES users(id),
      session_date TEXT NOT NULL,
      type         TEXT DEFAULT 'individual',
      topics       TEXT,
      wellbeing    INTEGER CHECK(wellbeing BETWEEN 1 AND 10),
      next_plan    TEXT,
      confidential_notes TEXT,
      created_at   TEXT DEFAULT (datetime('now'))
    );

    -- ── OBJECTIVES ─────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS objectives (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id   INTEGER REFERENCES athletes(id),
      title        TEXT NOT NULL,
      description  TEXT,
      obj_type     TEXT,
      metric       TEXT,
      target_value TEXT,
      due_date     TEXT,
      status       TEXT DEFAULT 'active' CHECK(status IN ('active','achieved','not_achieved','reformulated')),
      progress     INTEGER DEFAULT 0,
      owner_id     INTEGER REFERENCES users(id),
      created_at   TEXT DEFAULT (datetime('now'))
    );

    -- ── WEEKLY PLANS ───────────────────────────────────────
    CREATE TABLE IF NOT EXISTS weekly_plans (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start    TEXT NOT NULL,
      week_end      TEXT NOT NULL,
      trainer_id    INTEGER REFERENCES users(id),
      discipline_id INTEGER REFERENCES disciplines(id),
      category_id   INTEGER REFERENCES categories(id),
      notes         TEXT,
      created_at    TEXT DEFAULT (datetime('now'))
    );

    -- ── AI CHAT LOGS ───────────────────────────────────────
    CREATE TABLE IF NOT EXISTS ai_chat_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id  INTEGER REFERENCES athletes(id),
      role        TEXT CHECK(role IN ('user','assistant')),
      content     TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now'))
    );
  `);

  console.log('✅ Base de datos inicializada');

  // Seed if empty
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (userCount.c === 0) {
    console.log('🌱 Ejecutando seed inicial...');
    require('./seed')(db);
  }
}

module.exports = { getDB, initDB };
