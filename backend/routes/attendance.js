const router = require('express').Router();
const { getDB } = require('../db/database');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/attendance/:sessionId — get attendance for a session
router.get('/:sessionId', auth, (req, res) => {
  const db = getDB();
  const rows = db.prepare(`
    SELECT att.*, a.first_name, a.last_name, a.position, a.photo,
      c.name as category_name
    FROM athletes a
    INNER JOIN athlete_trainer at2 ON a.id = at2.athlete_id
    LEFT JOIN attendance att ON att.session_id = ? AND att.athlete_id = a.id
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE at2.trainer_id = (SELECT trainer_id FROM training_sessions WHERE id = ?)
    ORDER BY a.last_name, a.first_name
  `).all(req.params.sessionId, req.params.sessionId);
  res.json(rows);
});

// POST /api/attendance/bulk — save all attendance at once
router.post('/bulk', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const { session_id, records } = req.body;
  if (!session_id || !records?.length) return res.status(400).json({ error: 'Datos incompletos' });

  const upsert = db.prepare(`
    INSERT INTO attendance (session_id, athlete_id, status, notes, checkin_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(session_id, athlete_id) DO UPDATE SET status=excluded.status, notes=excluded.notes, checkin_at=excluded.checkin_at
  `);

  const tx = db.transaction(() => {
    records.forEach(r => {
      upsert.run(session_id, r.athlete_id, r.status, r.notes||null, r.checkin_at||null);
    });
  });
  tx();
  res.json({ ok: true, saved: records.length });
});

// PATCH /api/attendance/:sessionId/:athleteId — update single record
router.patch('/:sessionId/:athleteId', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const { status, notes } = req.body;
  db.prepare(`
    INSERT INTO attendance (session_id, athlete_id, status, notes, checkin_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(session_id, athlete_id) DO UPDATE SET status=excluded.status, notes=excluded.notes, checkin_at=excluded.checkin_at
  `).run(req.params.sessionId, req.params.athleteId, status, notes||null);
  res.json({ ok: true });
});

// GET /api/attendance/athlete/:athleteId — history for one athlete
router.get('/athlete/:athleteId', auth, (req, res) => {
  const db = getDB();
  const { days = 30 } = req.query;
  const rows = db.prepare(`
    SELECT att.*, ts.session_date, ts.title, ts.type
    FROM attendance att
    JOIN training_sessions ts ON att.session_id = ts.id
    WHERE att.athlete_id = ? AND ts.session_date >= date('now', '-' || ? || ' days')
    ORDER BY ts.session_date DESC
  `).all(req.params.athleteId, days);
  res.json(rows);
});

module.exports = router;
