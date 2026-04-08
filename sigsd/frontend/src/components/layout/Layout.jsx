import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useState, useEffect } from 'react'
import api from '../../lib/api'
import { Home, Users, Calendar, Target, Brain, Shield, User } from 'lucide-react'

export default function Layout() {
  const { user } = useAuth()
  const role = user?.role
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    api.get('/notifications').then(r => {
      setUnread(r.data.filter(n => !n.read).length)
    }).catch(() => {})
  }, [])

  const navItems = [
    { to: '/', icon: Home, label: 'Inicio', exact: true },
    ...(role !== 'deportista' ? [{ to: '/athletes', icon: Users, label: 'Equipo' }] : []),
    { to: '/planning', icon: Calendar, label: 'Plan' },
    ...(role !== 'deportista' ? [{ to: '/matches', icon: Target, label: 'Partidos' }] : []),
    ...(role === 'medico' || role === 'admin' ? [{ to: '/health', icon: Shield, label: 'Salud' }] : []),
    { to: '/ai', icon: Brain, label: 'IA' },
    { to: '/profile', icon: User, label: 'Perfil', badge: unread > 0 ? unread : null },
  ]

  return (
    <div className="min-h-screen bg-slate-50 max-w-lg mx-auto relative">
      <div className="safe-bottom">
        <Outlet />
      </div>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-slate-100 z-50"
           style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)` }}>
          {navItems.map(({ to, icon: Icon, label, exact, badge }) => (
            <NavLink key={to} to={to} end={exact}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors relative ${
                  isActive ? 'text-primary-700' : 'text-slate-400 hover:text-slate-600'
                }`}>
              {({ isActive }) => (
                <>
                  <div className={`p-1 rounded-lg transition-colors relative ${isActive ? 'bg-primary-50' : ''}`}>
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                    {badge && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[8px] flex items-center justify-center font-bold">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </div>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
