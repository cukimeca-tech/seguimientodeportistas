import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'

export function PageHeader({ title, back, action }) {
  const navigate = useNavigate()
  return (
    <div className="page-header">
      {back && (
        <button onClick={() => navigate(-1)} className="btn-ghost p-1.5 -ml-1">
          <ArrowLeft size={20} />
        </button>
      )}
      <h1 className="text-base font-semibold flex-1">{title}</h1>
      {action}
    </div>
  )
}

export function Spinner({ size = 20 }) {
  return <Loader2 size={size} className="animate-spin text-primary-500" />
}

export function LoadingScreen() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <Spinner size={32} />
        <p className="text-sm text-slate-400 mt-3">Cargando...</p>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {Icon && <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-4"><Icon size={24} className="text-slate-400" /></div>}
      <p className="font-medium text-slate-700">{title}</p>
      {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Avatar({ name = '', size = 'md', color }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const colors = ['bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700',
    'bg-violet-100 text-violet-700', 'bg-rose-100 text-rose-700', 'bg-teal-100 text-teal-700']
  const bg = color || colors[initials.charCodeAt(0) % colors.length]
  const sz = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg' }[size]
  return <div className={`${sz} ${bg} rounded-full flex items-center justify-center font-semibold flex-shrink-0`}>{initials}</div>
}

export function Semaforo({ status }) {
  const colors = { active: 'semaforo-green', injured: 'semaforo-red', suspended: 'semaforo-yellow', inactive: 'bg-slate-300 w-2.5 h-2.5 rounded-full flex-shrink-0' }
  return <span className={colors[status] || 'semaforo-gray'} />
}

export function StatusBadge({ status }) {
  const map = {
    active: ['badge-green', 'Activo'],
    injured: ['badge-red', 'Lesionado'],
    suspended: ['badge-yellow', 'Suspendido'],
    inactive: ['badge-gray', 'Inactivo'],
    win: ['badge-green', 'Victoria'],
    loss: ['badge-red', 'Derrota'],
    draw: ['badge-gray', 'Empate'],
    present: ['badge-green', 'Presente'],
    absent: ['badge-red', 'Ausente'],
    late: ['badge-yellow', 'Tarde'],
    justified: ['badge-blue', 'Justificado'],
    planned: ['badge-blue', 'Planificado'],
    completed: ['badge-green', 'Completado'],
    cancelled: ['badge-red', 'Cancelado'],
  }
  const [cls, label] = map[status] || ['badge-gray', status]
  return <span className={cls}>{label}</span>
}

export function IntensityBadge({ intensity }) {
  const map = { baja: 'badge-green', media: 'badge-blue', alta: 'badge-yellow', maxima: 'badge-red' }
  const labels = { baja: 'Baja', media: 'Media', alta: 'Alta', maxima: 'Máxima' }
  return <span className={map[intensity] || 'badge-gray'}>{labels[intensity] || intensity}</span>
}

export function StatCard({ label, value, sub, color = 'text-slate-800' }) {
  return (
    <div className="stat-card">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  )
}

export function SectionCard({ title, children, action }) {
  return (
    <div className="mx-4 mb-4">
      {(title || action) && (
        <div className="flex items-center justify-between mb-2 px-0.5">
          {title && <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</p>}
          {action}
        </div>
      )}
      <div className="card overflow-hidden">{children}</div>
    </div>
  )
}

export function ProgressBar({ value, max = 100, color = 'bg-primary-500' }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className="intensity-bar">
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function FormGroup({ label, children, error }) {
  return (
    <div className="mb-3">
      {label && <label className="label">{label}</label>}
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
