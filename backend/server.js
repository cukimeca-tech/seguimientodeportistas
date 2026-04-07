require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Init DB ─────────────────────────────────────────────────
const { initDB } = require('./db/database');
initDB();

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/athletes',   require('./routes/athletes'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/sessions',   require('./routes/sessions'));
app.use('/api/matches',    require('./routes/matches'));
app.use('/api/wellness',   require('./routes/wellness'));
app.use('/api/health',     require('./routes/health'));
app.use('/api/objectives', require('./routes/objectives'));
app.use('/api/planning',   require('./routes/planning'));
app.use('/api/dashboard',  require('./routes/dashboard'));

// ── Serve frontend in production ────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

// ── Health check ────────────────────────────────────────────
app.get('/api/ping', (req, res) => res.json({ ok: true, version: '1.0.0' }));

app.listen(PORT, () => {
  console.log(`\n🏃 SIGSD Backend corriendo en http://localhost:${PORT}`);
  console.log(`📊 Modo: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = app;
