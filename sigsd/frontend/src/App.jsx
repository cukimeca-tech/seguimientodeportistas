import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import Athletes from './pages/Athletes'
import AthleteDetail from './pages/AthleteDetail'
import Planning from './pages/Planning'
import SessionForm from './pages/SessionForm'
import Attendance from './pages/Attendance'
import { Matches } from './pages/Matches'
import { MatchForm } from './pages/Matches'
import Wellness from './pages/Wellness'
import Health from './pages/Health'
import AIAssistant from './pages/AIAssistant'
import Profile from './pages/Profile'

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Home />} />
        <Route path="athletes" element={<Athletes />} />
        <Route path="athletes/:id" element={<AthleteDetail />} />
        <Route path="planning" element={<Planning />} />
        <Route path="planning/new" element={<SessionForm />} />
        <Route path="planning/:id/edit" element={<SessionForm />} />
        <Route path="planning/:id/attendance" element={<Attendance />} />
        <Route path="matches" element={<Matches />} />
        <Route path="matches/new" element={<MatchForm />} />
        <Route path="matches/:id/edit" element={<MatchForm />} />
        <Route path="wellness" element={<Wellness />} />
        <Route path="health" element={<Health />} />
        <Route path="ai" element={<AIAssistant />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: { borderRadius: '12px', fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif', fontSize: '14px' }
        }}
      />
    </AuthProvider>
  )
}
