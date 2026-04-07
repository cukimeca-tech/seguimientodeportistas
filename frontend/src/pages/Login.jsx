import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const DEMO_USERS = [
  { label: 'Director / Admin', email: 'admin@club.com', password: 'admin123', icon: '📊' },
  { label: 'Entrenador', email: 'profe@club.com', password: 'profe123', icon: '🏃' },
  { label: 'Médico', email: 'medico@club.com', password: 'medico123', icon: '🩺' },
  { label: 'Deportista', email: 'gonzalo@club.com', password: 'dep123', icon: '⚽' },
]

export default function Login() {
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [err, setErr] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await login(form.email, form.password)
      navigate('/')
    } catch (e) {
      setErr(e.response?.data?.error || 'Error de conexión')
    }
  }

  const quickLogin = async (u) => {
    try {
      await login(u.email, u.password)
      navigate('/')
    } catch (e) {
      toast.error('Error: ' + (e.response?.data?.error || 'Sin conexión al servidor'))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-700 to-primary-900 flex flex-col">
      {/* Header */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-16 pb-8 text-white text-center">
        <div className="w-20 h-20 bg-white/15 rounded-3xl flex items-center justify-center mb-5 text-4xl">⚽</div>
        <h1 className="text-3xl font-bold tracking-tight">Club Deportivo</h1>
        <p className="text-primary-200 mt-2 text-sm">Sistema Integral de Gestión Deportiva</p>
      </div>

      {/* Card */}
      <div className="bg-white rounded-t-3xl px-5 pt-6 pb-10 shadow-xl">
        <h2 className="text-lg font-semibold mb-5 text-center">Iniciar sesión</h2>
        <form onSubmit={handleSubmit} className="space-y-3 mb-6">
          <div>
            <label className="label">Correo electrónico</label>
            <input className="input" type="email" placeholder="usuario@club.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Contraseña</label>
            <input className="input" type="password" placeholder="••••••••"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
          </div>
          {err && <p className="text-sm text-red-500 text-center">{err}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-1">
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-400 text-center mb-3 font-medium uppercase tracking-wider">Acceso rápido demo</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_USERS.map(u => (
              <button key={u.email} onClick={() => quickLogin(u)}
                className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition text-left">
                <span className="text-xl">{u.icon}</span>
                <div>
                  <p className="text-xs font-semibold text-slate-700">{u.label}</p>
                  <p className="text-[10px] text-slate-400">{u.email}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
