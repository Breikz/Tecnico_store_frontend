import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../services/api.js'
import PageHeading from '../../components/common/PageHeading.jsx'
import Metric from '../../components/common/MetricCard.jsx'
import Status from '../../components/common/StatusBadge.jsx'
import Empty from '../../components/common/EmptyState.jsx'
import Loading from '../../components/common/LoadingState.jsx'
import { showDate } from '../../utils/appointment.js'
import RoleAccessDenied from '../../components/auth/RoleAccessDenied.jsx'

function StaffView({ account, accountToken, onAccountLogout }) {
  const accountAccess = account?.role === 'staff' && Boolean(accountToken)
  const token = accountAccess ? accountToken : ''
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const [appointments, setAppointments] = useState([])
  const [section, setSection] = useState('available')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refresh = useCallback(async () => {
    if (!token) return
    try {
      const data = await api('/api/staff/appointments', { headers })
      setAppointments(data)
      setError('')
    } catch (err) {
      setError(err.message)
      if (err.message.includes('401') || err.message.includes('403')) onAccountLogout()
    }
  }, [token, headers, onAccountLogout])

  useEffect(() => {
    if (!token) return
    setLoading(true)
    refresh().finally(() => setLoading(false))
    const timer = window.setInterval(refresh, 5000)
    return () => window.clearInterval(timer)
  }, [token, refresh])

  async function act(id, path, method, body, message, nextSection) {
    setBusyId(id); setError(''); setNotice('')
    try {
      await api(`/api/staff/appointments/${id}${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) })
      await refresh()
      if (nextSection) setSection(nextSection)
      setNotice(message)
    } catch (err) {
      await refresh()
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  if (!accountAccess) return <RoleAccessDenied role="staff" onLogout={onAccountLogout} />

  const available = appointments.filter(a => a.status === 'requested' && !a.technician_id)
  const mine = appointments.filter(a => a.technician_id === account.id)
  const minePending = mine.filter(a => a.status === 'requested')

  return <section className="dashboard-view technician-workspace">
    <PageHeading eyebrow="ÁREA TÉCNICA" title="Solicitudes del taller" description="Toma una solicitud disponible y confirma su horario desde tus solicitudes." icon="⌁" />
    <nav className="workspace-tabs" aria-label="Secciones del técnico">
      {[
        ['available', 'Disponibles', available.length],
        ['mine', 'Mis solicitudes', minePending.length],
        ['agenda', 'Mi agenda', null],
      ].map(([id, label, count]) => <button key={id} type="button" className={`workspace-tab ${section === id ? 'active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>{label}{count > 0 && <b>{count}</b>}</button>)}
    </nav>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {notice && <div className="success-banner" role="status">{notice}</div>}

    {section === 'available' && <section className="card decision-card">
      <div className="section-heading"><div><span className="eyebrow">COLA COMPARTIDA</span><h2>Solicitudes disponibles</h2><p>Cualquier técnico puede tomar una solicitud. Al tomarla, dejará de aparecer aquí para los demás.</p></div></div>
      {loading ? <Loading /> : available.length === 0 ? <Empty text="No hay solicitudes disponibles por ahora." /> : <div className="decision-list">{available.map(a =>
        <article className="decision-item" key={a.id}>
          <div className="decision-info"><span className="appointment-id">CITA #{a.id}</span><h3>{a.customer_name}</h3><p>{a.brand} {a.model} · {a.issue}</p><small>{showDate(a.scheduled_at)} · {a.customer_phone}</small></div>
          <div className="decision-actions"><button className="button button-primary" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '/claim', 'POST', null, 'Solicitud asignada a ti. Confirma el horario o libérala para otro técnico.', 'mine')}>{busyId === a.id ? 'Tomando…' : 'Tomar solicitud'}</button></div>
        </article>)}</div>}
    </section>}

    {section === 'mine' && <section className="card decision-card">
      <div className="section-heading"><div><span className="eyebrow">A TU CARGO</span><h2>Mis solicitudes pendientes</h2><p>Confirma la disponibilidad, rechaza la cita o libérala para otro técnico.</p></div></div>
      {loading ? <Loading /> : minePending.length === 0 ? <Empty text="No tienes solicitudes pendientes. Puedes tomar una de la cola compartida." /> : <div className="decision-list">{minePending.map(a =>
        <article className="decision-item" key={a.id}>
          <div className="decision-info"><span className="appointment-id">CITA #{a.id}</span><h3>{a.customer_name}</h3><p>{a.brand} {a.model} · {a.issue}</p><small>{showDate(a.scheduled_at)} · {a.customer_phone}</small></div>
          <div className="decision-actions">
            <button className="button button-primary" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '', 'PATCH', { status: 'confirmed' }, 'Disponibilidad confirmada.')}>✓ Confirmar</button>
            <button className="button button-danger" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '', 'PATCH', { status: 'cancelled' }, 'Cita marcada como no disponible.')}>No disponible</button>
            <button className="button button-quiet" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '/release', 'POST', null, 'Solicitud liberada. Otro técnico puede tomarla.', 'available')}>Liberar</button>
          </div>
        </article>)}</div>}
    </section>}

    {section === 'agenda' && <>
      <div className="metric-grid"><Metric label="Solicitudes a mi cargo" value={mine.length} icon="▤" /><Metric label="Pendientes de decisión" value={minePending.length} icon="◷" /><Metric label="Horarios confirmados" value={mine.filter(a => a.status === 'confirmed').length} icon="✓" /></div>
      <section className="card table-card"><div className="section-heading"><div><span className="eyebrow">MI AGENDA</span><h2>Citas que tomé</h2><p>Historial y estado de las solicitudes que están a tu cargo.</p></div></div>
        {loading ? <Loading /> : mine.length === 0 ? <Empty text="Aún no has tomado solicitudes." /> : <div className="table-scroll"><table><thead><tr><th>Cita</th><th>Fecha y hora</th><th>Estado</th><th>Cliente</th><th>Celular</th><th>Equipo y reparación</th></tr></thead><tbody>{mine.map(a => <tr key={a.id}><td>#{a.id}</td><td>{showDate(a.scheduled_at)}</td><td><Status value={a.status} /></td><td>{a.customer_name}</td><td>{a.customer_phone}</td><td>{a.brand} {a.model}<small>{a.issue}</small></td></tr>)}</tbody></table></div>}
      </section>
    </>}
  </section>
}

export default StaffView
