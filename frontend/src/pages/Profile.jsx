import { useAuth } from '../context/AuthContext'
import { PageHeader, Avatar } from '../components/ui'
import { useNavigate } from 'react-router-dom'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader title="Mi perfil" back/>
      <div className="p-4">
        <div className="card p-6 flex flex-col items-center text-center mb-4">
          <Avatar name={user?.name || ''} size="lg"/>
          <h2 className="text-lg font-bold mt-3">{user?.name}</h2>
          <p className="text-sm text-slate-400">{user?.email}</p>
          <span className="badge-blue mt-2 capitalize">{user?.role}</span>
        </div>
        <button className="btn-danger w-full py-3" onClick={() => { logout(); navigate('/login') }}>Cerrar sesion</button>
      </div>
    </div>
  )
}
