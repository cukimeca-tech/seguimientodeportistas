import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { PageHeader } from '../components/ui'
import { Send, Zap } from 'lucide-react'

const COACH_Q = ['Quien tiene peor wellness?','Plan optimo para manana','Estado de lesionados','Rendimiento del mes']
const ATHLETE_Q = ['Estoy nervioso antes del partido','Me siento cansado hoy','Necesito motivacion','Quiero relajarme']

function getAIReply(msg, isAthlete) {
  const m = msg.toLowerCase()
  if (isAthlete) {
    if (m.includes('nervios') || m.includes('ansioso')) return 'Es normal sentir nervios, son energia. Proba: inhala 4s, retene 7s, exhala 8s. Repeti 3 veces. Esos nervios son tu cuerpo preparandose.'
    if (m.includes('cansado') || m.includes('agotado')) return 'Escucho que estas cansado. Tomatelos 5 minutos para respirar antes de entrenar. Si persiste, commentaselo al profe o al medico.'
    if (m.includes('motivacion') || m.includes('ganas')) return 'La motivacion sube y baja en todos los atletas. Lo importante es el habito. Pensa en por que empezaste a practicar este deporte.'
    if (m.includes('relajar') || m.includes('calmar')) return 'Proba el escaneo corporal: cierra los ojos, respira profundo 3 veces. Lleva la atencion a los pies, sube lentamente por las piernas, el abdomen, los hombros. Solta la tension.'
    return 'Gracias por compartirlo. Estoy aqui para acompanarte. Si sentis que necesitas apoyo mas profundo, el psicologo del club esta disponible para vos.'
  }
  if (m.includes('asistencia') || m.includes('falta')) return 'Revisando datos de asistencia... Rodrigo Mendez tiene el indice mas bajo (65%) seguido de Mateo Albornoz (72%). Se recomienda una charla individual con ambos.'
  if (m.includes('lesion') || m.includes('rodrigo') || m.includes('baja')) return 'Rodrigo Mendez esta en baja (dia 6/21, desgarro isquiotibial). Mateo en seguimiento por sobrecarga. Sugerido: reducir carga de Mateo 20% esta semana.'
  if (m.includes('plan') || m.includes('manana') || m.includes('sesion')) return 'Basado en carga reciente (alta intensidad) y wellness promedio 7.1/10: recomiendo sesion de recuperacion activa 60 min manana. Evitar cargas maximas.'
  if (m.includes('rendimiento') || m.includes('partido') || m.includes('resultado')) return 'Ultimos 4 partidos: 2 victorias, 1 empate, 1 derrota. Lucia Ramirez y Camila Torres en su mejor nivel. El equipo rinde mejor descansando el dia previo.'
  if (m.includes('wellness') || m.includes('estado') || m.includes('fatiga')) return 'Wellness promedio hoy: motivacion 7.1/10, fatiga 3.8/10 — buenos indicadores para entrenar duro. Atencion con Rodrigo y Mateo que siguen bajos.'
  return 'Analice los datos del plantel. Asistencia promedio 87%, 1 deportista en baja, 1 en seguimiento. Consulta sobre asistencia, lesiones, rendimiento o planificacion para un analisis detallado.'
}

export default function AIAssistant() {
  const { user } = useAuth()
  const isAthlete = user?.role === 'deportista'
  const [msgs, setMsgs] = useState([{ role: 'ai', text: isAthlete ? 'Hola! Soy tu asistente de bienestar. Contame como te sentis hoy.' : 'Hola! Soy el asistente IA del club. Analizo datos de asistencia, wellness, rendimiento y lesiones. Que queres consultar?' }])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [insights, setInsights] = useState([])
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, typing])

  useEffect(() => {
    if (!isAthlete) {
      api.get('/dashboard').catch(() => {}).then(r => {
        if (!r) return
        setInsights((r.data.alerts || []).slice(0, 3).map(a => ({
          text: a.first_name + ' ' + a.last_name + ': ' + (a.status === 'injured' ? 'en baja medica' : a.avg_rpe > 8 ? 'RPE alto' : 'sueno bajo'),
          type: a.status === 'injured' ? 'red' : 'amber'
        })))
      })
    }
  }, [])

  const send = (text) => {
    const m = (text || input).trim()
    if (!m) return
    setInput('')
    setMsgs(p => [...p, { role: 'user', text: m }])
    setTyping(true)
    setTimeout(() => {
      setMsgs(p => [...p, { role: 'ai', text: getAIReply(m, isAthlete) }])
      setTyping(false)
    }, 1100 + Math.random() * 700)
  }

  const quickReplies = msgs.length <= 1 ? (isAthlete ? ATHLETE_Q : COACH_Q) : []

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', maxHeight:'100vh' }}>
      <PageHeader title={isAthlete ? 'Asistente de bienestar' : 'Asistente IA'} />

      <div className={"px-4 py-2 text-xs text-center " + (isAthlete ? 'bg-amber-50 text-amber-700' : 'bg-primary-50 text-primary-700')}>
        {isAthlete ? 'Apoyo emocional entre sesiones. No reemplaza al psicologo del club.' : 'Analisis basado en datos del sistema.'}
      </div>

      {!isAthlete && insights.length > 0 && (
        <div className="mx-4 mt-3 mb-1">
          <div className="flex items-center gap-1 mb-2"><Zap size={12} className="text-amber-500"/><p className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Alertas activas</p></div>
          {insights.map((ins, i) => (
            <div key={i} className={"text-xs px-3 py-2 rounded-xl mb-1.5 " + (ins.type === 'red' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700')}>{ins.text}</div>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ paddingBottom:'150px' }}>
        {msgs.map((msg, i) => (
          <div key={i} className={"flex " + (msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'ai' && <div className="w-7 h-7 rounded-full bg-primary-700 flex items-center justify-center text-white text-xs mr-2 flex-shrink-0 mt-0.5">IA</div>}
            <div className={"max-w-xs px-4 py-2.5 rounded-2xl text-sm leading-relaxed " + (msg.role === 'user' ? 'bg-primary-700 text-white rounded-br-sm' : 'bg-white border border-slate-100 text-slate-800 shadow-sm rounded-bl-sm')}>
              {msg.text}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-700 flex items-center justify-center text-white text-xs flex-shrink-0">IA</div>
            <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3 shadow-sm flex gap-1">
              {[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-slate-300 rounded-full" style={{animation:`bounce 1s ease ${i*0.2}s infinite`}}/>)}
            </div>
          </div>
        )}
        <div ref={endRef}/>
      </div>

      {quickReplies.length > 0 && (
        <div className="fixed left-0 right-0 max-w-lg mx-auto px-4 pb-2" style={{bottom:'72px'}}>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {quickReplies.map(q => (
              <button key={q} onClick={() => send(q)} className="flex-shrink-0 text-xs px-3 py-2 bg-white border border-slate-200 rounded-full text-slate-600 hover:border-primary-300 hover:bg-primary-50 transition whitespace-nowrap">{q}</button>
            ))}
          </div>
        </div>
      )}

      <div className="fixed left-1/2 -translate-x-1/2 w-full max-w-lg px-4 py-3 bg-white border-t border-slate-100" style={{bottom:'64px'}}>
        <div className="flex gap-2 items-center">
          <input className="input flex-1 py-2.5" placeholder={isAthlete ? 'Como te sentis hoy...' : 'Consulta al asistente...'} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()}/>
          <button onClick={() => send()} disabled={!input.trim() || typing} className="w-10 h-10 bg-primary-700 rounded-xl flex items-center justify-center text-white disabled:opacity-40 active:scale-95 transition flex-shrink-0">
            <Send size={16}/>
          </button>
        </div>
      </div>
      <style>{`@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}`}</style>
    </div>
  )
}
