# SIGSD — Sistema Integral de Gestion y Seguimiento Deportivo

## Stack
- Backend: Node.js + Express + SQLite
- Frontend: React + Vite + Tailwind CSS
- Auth: JWT

---

## Instalacion local (5 minutos)

### Requisitos
- Node.js 18+: https://nodejs.org

### Pasos

cd sigsd

# Backend
cd backend
cp .env.example .env
npm install
cd ..

# Frontend
cd frontend
cp .env.example .env
npm install
cd ..

# Levantar todo
npm install
npm run dev

Abri el navegador en: http://localhost:5173

### Usuarios demo
admin@club.com  / admin123  (Director)
profe@club.com  / profe123  (Entrenador)
medico@club.com / medico123 (Medico)
gonzalo@club.com / dep123   (Deportista)

---

## Deploy en produccion

### Railway.app (recomendado, gratis)
1. Crear cuenta en railway.app
2. New Project -> Deploy from GitHub
3. Subir el codigo a GitHub
4. Variables de entorno:
   NODE_ENV=production
   JWT_SECRET=tu-secreto-largo
   PORT=3001

### Render.com (alternativa gratuita)
1. New Web Service -> conectar GitHub
2. Build command: cd frontend && npm install && npm run build && cd ../backend && npm install
3. Start command: cd backend && node server.js
4. Variables: NODE_ENV=production, JWT_SECRET=...

### VPS propio
npm install -g pm2
pm2 start backend/server.js --name sigsd
pm2 startup && pm2 save

---

## Acceso movil

El sistema funciona como PWA. Para instalarlo en el celular:
- Android: Chrome -> menu -> "Agregar a pantalla de inicio"
- iOS: Safari -> compartir -> "Agregar a inicio"

---

## Estructura del proyecto

sigsd/
- backend/
  - server.js         # Servidor Express
  - db/database.js    # Schema SQLite
  - db/seed.js        # Datos demo
  - middleware/auth.js # JWT
  - routes/           # API endpoints
- frontend/
  - src/pages/        # Pantallas
  - src/components/   # UI reutilizables
  - src/context/      # Auth

---

## API Endpoints principales

POST /api/auth/login
GET  /api/athletes
POST /api/sessions
POST /api/attendance/bulk
POST /api/matches
POST /api/wellness
POST /api/health/injuries
GET  /api/dashboard

---

Version 1.0 — MVP Funcional
