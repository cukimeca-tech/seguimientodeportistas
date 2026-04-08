require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()
const PORT = process.env.PORT || 3001

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? '*' : (process.env.CLIENT_URL || 'http://localhost:5173'),
  credentials: true
}))
app.use(express.json())

if (process.env.NODE_ENV !== 'production') {
  const morgan = require('morgan')
  app.use(morgan('dev'))
}

// ── Health check — PRIMERO para que Railway lo encuentre ────
app.get('/api/ping', (req, res) => res.json({ ok: true, version: '2.0.0' }))
app.get('/health',   (req, res) => res.json({ ok: true }))

// ── Init DB ─────────────────────────────────────────────────
const { initDB } = require('./db/database')
initDB()

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'))
app.use('/api/athletes',      require('./routes/athletes'))
app.use('/api/attendance',    require('./routes/attendance'))
app.use('/api/sessions',      require('./routes/sessions'))
app.use('/api/matches',       require('./routes/matches'))
app.use('/api/wellness',      require('./routes/wellness'))
app.use('/api/health',        require('./routes/health'))
app.use('/api/objectives',    require('./routes/objectives'))
app.use('/api/planning',      require('./routes/planning'))
app.use('/api/dashboard',     require('./routes/dashboard'))
app.use('/api/ai',            require('./routes/ai'))
app.use('/api/reports',       require('./routes/reports'))
app.use('/api/notifications', require('./routes/notifications'))

// ── Serve frontend build in production ──────────────────────
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../frontend/dist')
  app.use(express.static(distPath))
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SIGSD backend corriendo en puerto ${PORT}`)
  console.log(`Modo: ${process.env.NODE_ENV || 'development'}`)
})

module.exports = app
