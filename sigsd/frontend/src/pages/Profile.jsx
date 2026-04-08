import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { PageHeader, Avatar, SectionCard } from '../components/ui'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { Bell, LogOut, Lock, User, ChevronRight } from 'lucide-react'

export default function Profile() {
  const { user, athlete, logout } = useAuth()
  const navigate = useNavigate()
  const [notifs, setNotifs] = useState([])
  const [showPwdForm, setShowPwdForm] = useState(false)
  const [pwd, setPwd] = useState({ current: '', next: '' })

  useEffect(() => {
    api.get('/notifications').then(r => setNotifs(r.data)).catch(() => {})
  }, [])

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`)
    setNotifs(p => p.map(n => n.id === id ? { ...n, read: true } : n))
  }

  const changePwd = async () => {
    if (pwd.next.length < 6) return toast.error('La nueva contraseña debe tener al menos 6 caracteres')
    try {
      await api.post('/auth/change-password', { currentPassword: pwd.current, newPassword: pwd.next })
      toast.success('Contraseña actualizada')
      setShowPwdForm(false)
      setPwd({ current: '', next: '' })
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error al cambiar contraseña')
    }
  }

  const unread = notifs.filter(n => !n.read).length

  const notifTypeIcon = { session: '📅', alert: '⚠️', injury: '🩺', wellness: '💚', health: '🏥' }

  return (
    <div>
      <PageHeader title="Mi perfil" />

      {/* Hero */}
      <div className="bg-gradient-to-br from-primary-700 to-primary-900 text-white px-4 pt-6 pb-8">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name || ''} size="lg" color="bg-white/20 text-white" />
          <div>
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <p className="text-primary-200 text-sm">{user?.email}</p>
            <div className="mt-2">
              <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full capitalize">{user?.role}</span>
              {athlete && <span className="ml-2 text-xs text-primary-200">{athlete.discipline_name} · {athlete.category_name}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <p className="section-title flex items-center gap-2">
        Notificaciones
        {unread > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{unread}</span>}
      </p>
      {notifs.length === 0 ? (
        <div className="mx-4 card p-4 text-center text-sm text-slate-400">Sin notificaciones</div>
      ) : (
        <div className="mx-4 card overflow-hidden mb-2">
          {notifs.slice(0, 5).map(n => (
            <div key={n.id}
              onClick={() => markRead(n.id)}
              className={`flex items-start gap-3 px-4 py-3 border-b border-slate-50 last:border-0 cursor-pointer transition ${!n.read ? 'bg-primary-50/50' : ''}`}>
              <span className="text-lg flex-shrink-0 mt-0.5">{notifTypeIcon[n.type] || '🔔'}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`text-sm ${!n.read ? 'font-semibold' : 'font-medium text-slate-600'}`}>{n.title}</p>
                  {!n.read && <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0" />}
                </div>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{n.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {unread > 0 && (
        <div className="px-4 mb-2">
          <button className="btn-secondary w-full py-2 text-xs" onClick={async () => {
            await api.post('/notifications/mark-all-read')
            setNotifs(p => p.map(n => ({ ...n, read: true })))
          }}>Marcar todas como leídas</button>
        </div>
      )}

      {/* Account */}
      <p className="section-title">Cuenta</p>
      <div className="mx-4 card overflow-hidden mb-4">
        <button className="list-item w-full text-left" onClick={() => setShowPwdForm(p => !p)}>
          <Lock size={16} className="text-slate-400" />
          <span className="flex-1 text-sm">Cambiar contraseña</span>
          <ChevronRight size={14} className="text-slate-300" />
        </button>
        {showPwdForm && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-50 space-y-2">
            <input className="input" type="password" placeholder="Contraseña actual" value={pwd.current} onChange={e => setPwd(p => ({...p, current: e.target.value}))} />
            <input className="input" type="password" placeholder="Nueva contraseña (mín. 6 caracteres)" value={pwd.next} onChange={e => setPwd(p => ({...p, next: e.target.value}))} />
            <button className="btn-primary w-full py-2" onClick={changePwd}>Guardar nueva contraseña</button>
          </div>
        )}
        <button className="list-item w-full text-left text-red-500" onClick={() => { logout(); navigate('/login') }}>
          <LogOut size={16} />
          <span className="flex-1 text-sm">Cerrar sesión</span>
        </button>
      </div>

      {/* App info */}
      <div className="mx-4 mb-8 text-center">
        <p className="text-xs text-slate-300">SIGSD v1.0 · Sistema Integral de Gestión Deportiva</p>
        <p className="text-xs text-slate-300 mt-0.5">Club Deportivo · Todos los derechos reservados</p>
      </div>
    </div>
  )
}
