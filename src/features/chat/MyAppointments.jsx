import { useCallback, useEffect, useState } from 'react'
import { api } from '../../services/api.js'
import { showDate } from '../../utils/appointment.js'
import StatusBadge from '../../components/common/StatusBadge.jsx'

export default function MyAppointments({ token, refreshKey }) {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    try {
      const result = await api('/api/me/appointments', { headers: { Authorization: `Bearer ${token}` } })
      setItems(result); setError('')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }, [token])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, 30000)
    return () => window.clearInterval(timer)
  }, [refresh, refreshKey])

  return <section className="my-appointments card">
    <div className="section-heading"><div><span className="eyebrow">MI CUENTA</span><h1>Mis citas</h1><p>Consulta las solicitudes hechas mientras tenías tu sesión iniciada.</p></div></div>
    {error && <p className="error-banner" role="alert">{error}</p>}
    {loading ? <p>Cargando tus citas…</p> : items.length === 0 ? <p>Aún no tienes citas vinculadas a tu cuenta.</p> :
      <div className="my-appointments-list grid gap-3 mt-5">{items.map(item => <article className="my-appointment flex flex-col items-start gap-5 min-[621px]:flex-row min-[621px]:justify-between" key={item.id}>
        <div><strong>{item.brand} {item.model}</strong><p>{item.issue}</p><small>{showDate(item.scheduled_at)}</small></div>
        <StatusBadge value={item.status} />
      </article>)}</div>}
  </section>
}
