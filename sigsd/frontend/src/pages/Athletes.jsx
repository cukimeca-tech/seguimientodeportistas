import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, Avatar, Semaforo, LoadingScreen, EmptyState } from '../components/ui'
import { Users, Search, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Athletes() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [athletes, setAthletes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.get('/athletes').then(r => setAthletes(r.data)).finally(() => setLoading(false))
  }, [])

  const filtered = athletes.filter(a =>
    `${a.first_name} ${a.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
    (a.position || '').toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <LoadingScreen />

  return (
    <div>
      <PageHeader title="Equipo"
        action={user?.role !== 'medico' && (
          <button className="btn-primary py-1.5 px-3 text-xs" onClick={() => navigate('/athletes/new')}>
            <Plus size={14} /> Agregar
          </button>
        )} />

      <div className="px-4 py-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Buscar por nombre o posición..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex gap-2 px-4 pb-3 overflow-x-auto scrollbar-hide">
        {[
          ['Todos', athletes.length, 'bg-primary-50 text-primary-700'],
          ['Activos', athletes.filter(a => a.status === 'active').length, 'bg-emerald-50 text-emerald-700'],
          ['Lesionados', athletes.filter(a => a.status === 'injured').length, 'bg-red-50 text-red-700'],
        ].map(([l, n, cls]) => (
          <div key={l} className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${cls}`}>
            {l} · {n}
          </div>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No hay deportistas" subtitle={search ? 'Probá con otro nombre' : 'Agregá el primer deportista'} />
      ) : (
        <div className="mx-4 card overflow-hidden">
          {filtered.map(a => (
            <div key={a.id} className="list-item cursor-pointer" onClick={() => navigate(`/athletes/${a.id}`)}>
              <Semaforo status={a.status} />
              <Avatar name={`${a.first_name} ${a.last_name}`} size="md" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{a.first_name} {a.last_name}</p>
                <p className="text-xs text-slate-400 truncate">{a.position} · {a.category_name} · {a.discipline_name}</p>
              </div>
              <div className="text-right flex-shrink-0">
                {a.injury_status && <span className="badge-red text-[10px]">Lesión activa</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
