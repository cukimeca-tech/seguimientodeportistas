import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Home, Users, Calendar, Target, Brain, Shield } from 'lucide-react'

export default function Layout() {
  const { user } = useAuth()
  const role = user?.role

  const navItems = [
    { to: '/', icon: Home, label: 'Inicio', exact: true },
    ...(role !== 'deportista' ? [{ to: '/athletes', icon: Users, label: 'Equipo' }] : []),
    { to: '/planning', icon: Calendar, label: 'Plan' },
    ...(role !== 'deportista' ? [{ to: '/matches', icon: Target, label: 'Partidos' }] : []),
    ...(role === 'medico' || role === 'admin' ? [{ to: '/health', icon: Shield, label: 'Salud' }] : []),
    { to: '/ai', icon: Brain, label: 'IA' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 max-w-lg mx-auto relative">
      <div className="safe-bottom">
        <Outlet />
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-slate-100 z-50"
           style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className={`grid h-16`} style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)` }}>
          {navItems.map(({ to, icon: Icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-primary-700' : 'text-slate-400 hover:text-slate-600'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={`p-1 rounded-lg transition-colors ${isActive ? 'bg-primary-50' : ''}`}>
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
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
