import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../services/api.js'
import PageHeading from '../../components/common/PageHeading.jsx'
import Metric from '../../components/common/MetricCard.jsx'
import Status from '../../components/common/StatusBadge.jsx'
import Empty from '../../components/common/EmptyState.jsx'
import Loading from '../../components/common/LoadingState.jsx'
import { showDate } from '../../utils/appointment.js'
import RoleAccessDenied from '../../components/auth/RoleAccessDenied.jsx'

const money = amount => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(amount) || 0)
const previewShare = price => Math.round(Math.round(Number(price || 0) * 100) * 30 / 100) / 100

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
  const [closing, setClosing] = useState(null)
  const [closingMode, setClosingMode] = useState('service')
  const [finalPrice, setFinalPrice] = useState('')
  const [serviceDetail, setServiceDetail] = useState('')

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

  async function completeService(event) {
    event.preventDefault()
    if (!closing) return
    setBusyId(closing.id); setError(''); setNotice('')
    try {
      await api(`/api/staff/appointments/${closing.id}/${closingMode === 'service' ? 'complete' : 'close-without-service'}`, {
        method: 'POST', headers,
        body: JSON.stringify(closingMode === 'service'
          ? { final_price: Number(finalPrice), service_detail: serviceDetail.trim() }
          : { reason: serviceDetail.trim() }),
      })
      setClosing(null); setFinalPrice(''); setServiceDetail('')
      await refresh()
      setNotice(closingMode === 'service'
        ? 'Servicio cerrado. El 30 % del precio final se registró como parte del técnico.'
        : 'Cita cerrada sin reparación. No genera ingreso ni comisión.')
    } catch (err) { setError(err.message) }
    finally { setBusyId(null) }
  }

  function openServiceClose(appointment, mode = 'service') {
    setClosing(appointment); setClosingMode(mode); setFinalPrice(''); setServiceDetail(''); setError(''); setNotice('')
  }

  if (!accountAccess) return <RoleAccessDenied role="staff" onLogout={onAccountLogout} />

  const available = appointments.filter(a => a.status === 'requested' && !a.technician_id)
  const mine = appointments.filter(a => a.technician_id === account.id)
  const minePending = mine.filter(a => a.status === 'requested')
  const mineConfirmed = mine.filter(a => a.status === 'confirmed')
  const mineCompleted = mine.filter(a => a.status === 'completed' && a.final_price != null)
  const mineNoService = mine.filter(a => a.status === 'no_service')
  const myShare = mineCompleted.reduce((sum, a) => sum + Number(a.technician_share || 0), 0)

  return <section className="dashboard-view technician-workspace flex flex-col gap-5">
    <PageHeading eyebrow="ÁREA TÉCNICA" title="Solicitudes del taller" description="Toma una solicitud disponible y confirma su horario desde tus solicitudes." icon="⌁" />
    <nav className="workspace-tabs flex flex-nowrap gap-2 overflow-x-auto min-[621px]:flex-wrap min-[621px]:overflow-visible" aria-label="Secciones del técnico">
      {[
        ['available', 'Disponibles', available.length],
        ['mine', 'Mis solicitudes', minePending.length],
        ['services', 'Servicios', mineConfirmed.length],
        ['agenda', 'Mi agenda', null],
      ].map(([id, label, count]) => <button key={id} type="button" className={`workspace-tab ${section === id ? 'active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>{label}{count > 0 && <b>{count}</b>}</button>)}
    </nav>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {notice && <div className="success-banner" role="status">{notice}</div>}

    {section === 'available' && <section className="card decision-card">
      <div className="section-heading"><div><span className="eyebrow">COLA COMPARTIDA</span><h2>Solicitudes disponibles</h2><p>Cualquier técnico puede tomar una solicitud. Al tomarla, dejará de aparecer aquí para los demás.</p></div></div>
      {loading ? <Loading /> : available.length === 0 ? <Empty text="No hay solicitudes disponibles por ahora." /> : <div className="decision-list flex flex-col">{available.map(a =>
        <article className="decision-item flex flex-col items-start justify-between gap-[15px] min-[621px]:flex-row min-[621px]:items-center" key={a.id}>
          <div className="decision-info"><span className="appointment-id">CITA #{a.id}</span><h3>{a.customer_name}</h3><p>{a.brand} {a.model} · {a.issue}</p><small>{showDate(a.scheduled_at)} · {a.customer_phone}</small></div>
          <div className="decision-actions flex flex-wrap gap-2"><button className="button button-primary" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '/claim', 'POST', null, 'Solicitud asignada a ti. Confirma el horario o libérala para otro técnico.', 'mine')}>{busyId === a.id ? 'Tomando…' : 'Tomar solicitud'}</button></div>
        </article>)}</div>}
    </section>}

    {section === 'services' && <>
      <div className="metric-grid grid grid-cols-1 gap-[9px] min-[621px]:grid-cols-3 min-[621px]:gap-[15px]"><Metric label="Servicios por cerrar" value={mineConfirmed.length} icon="◷" /><Metric label="Servicios cerrados" value={mineCompleted.length} icon="✓" /><Metric label="Mi parte acumulada (30 %)" value={money(myShare)} icon="S/" /></div>
      <section className="card decision-card"><div className="section-heading"><div><span className="eyebrow">SERVICIOS CONFIRMADOS</span><h2>Registrar servicio realizado</h2><p>Indica el precio final y el detalle cuando termines el trabajo. Solo entonces se sumará a los ingresos.</p></div></div>
        {loading ? <Loading /> : mineConfirmed.length === 0 ? <Empty text="No tienes citas confirmadas pendientes de cierre." /> : <div className="decision-list flex flex-col">{mineConfirmed.map(a => <article className="decision-item flex flex-col items-start justify-between gap-[15px] min-[621px]:flex-row min-[621px]:items-center" key={a.id}><div className="decision-info"><span className="appointment-id">CITA #{a.id}</span><h3>{a.customer_name}</h3><p>{a.brand} {a.model} · {a.issue}</p><small>{showDate(a.scheduled_at)}</small></div><div className="decision-actions flex flex-wrap gap-2"><button className="button button-primary" type="button" onClick={() => openServiceClose(a)}>Registrar precio final</button><button className="button button-quiet" type="button" onClick={() => openServiceClose(a, 'no-service')}>Sin reparación</button></div></article>)}</div>}
      </section>
      <section className="card table-card"><div className="section-heading"><div><span className="eyebrow">TRABAJOS TERMINADOS</span><h2>Mis servicios cerrados</h2><p>Tu parte es el 30 % de cada precio final registrado.</p></div></div>
        {mineCompleted.length === 0 ? <Empty text="Aún no tienes servicios cerrados." /> : <div className="table-scroll w-full overflow-x-auto"><table><thead><tr><th>Cita</th><th>Cliente</th><th>Servicio</th><th>Precio final</th><th>Mi parte (30 %)</th><th>Detalle</th></tr></thead><tbody>{mineCompleted.map(a => <tr key={a.id}><td>#{a.id}</td><td>{a.customer_name}</td><td>{a.brand} {a.model}<small>{a.issue}</small></td><td>{money(a.final_price)}</td><td><strong>{money(a.technician_share)}</strong></td><td>{a.service_detail}</td></tr>)}</tbody></table></div>}
      </section>
      {mineNoService.length > 0 && <section className="card table-card"><div className="section-heading"><div><span className="eyebrow">SIN TRANSACCIÓN</span><h2>Citas cerradas sin reparación</h2><p>Estos casos no generan ingresos ni comisión.</p></div></div><div className="table-scroll w-full overflow-x-auto"><table><thead><tr><th>Cita</th><th>Cliente</th><th>Equipo</th><th>Motivo</th></tr></thead><tbody>{mineNoService.map(a => <tr key={a.id}><td>#{a.id}</td><td>{a.customer_name}</td><td>{a.brand} {a.model}</td><td>{a.service_detail}</td></tr>)}</tbody></table></div></section>}
    </>}

    {section === 'mine' && <section className="card decision-card">
      <div className="section-heading"><div><span className="eyebrow">A TU CARGO</span><h2>Mis solicitudes pendientes</h2><p>Confirma la disponibilidad, rechaza la cita o libérala para otro técnico.</p></div></div>
      {loading ? <Loading /> : minePending.length === 0 ? <Empty text="No tienes solicitudes pendientes. Puedes tomar una de la cola compartida." /> : <div className="decision-list flex flex-col">{minePending.map(a =>
        <article className="decision-item flex flex-col items-start justify-between gap-[15px] min-[621px]:flex-row min-[621px]:items-center" key={a.id}>
          <div className="decision-info"><span className="appointment-id">CITA #{a.id}</span><h3>{a.customer_name}</h3><p>{a.brand} {a.model} · {a.issue}</p><small>{showDate(a.scheduled_at)} · {a.customer_phone}</small></div>
          <div className="decision-actions flex flex-wrap gap-2">
            <button className="button button-primary" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '', 'PATCH', { status: 'confirmed' }, 'Disponibilidad confirmada.')}>✓ Confirmar</button>
            <button className="button button-danger" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '', 'PATCH', { status: 'cancelled' }, 'Cita marcada como no disponible.')}>No disponible</button>
            <button className="button button-quiet" type="button" disabled={busyId === a.id} onClick={() => act(a.id, '/release', 'POST', null, 'Solicitud liberada. Otro técnico puede tomarla.', 'available')}>Liberar</button>
          </div>
        </article>)}</div>}
    </section>}

    {section === 'agenda' && <>
      <div className="metric-grid grid grid-cols-1 gap-[9px] min-[621px]:grid-cols-3 min-[621px]:gap-[15px]"><Metric label="Solicitudes a mi cargo" value={mine.length} icon="▤" /><Metric label="Pendientes de decisión" value={minePending.length} icon="◷" /><Metric label="Horarios confirmados" value={mine.filter(a => a.status === 'confirmed').length} icon="✓" /></div>
      <section className="card table-card"><div className="section-heading"><div><span className="eyebrow">MI AGENDA</span><h2>Citas que tomé</h2><p>Historial y estado de las solicitudes que están a tu cargo.</p></div></div>
        {loading ? <Loading /> : mine.length === 0 ? <Empty text="Aún no has tomado solicitudes." /> : <div className="table-scroll w-full overflow-x-auto"><table><thead><tr><th>Cita</th><th>Fecha y hora</th><th>Estado</th><th>Cliente</th><th>Celular</th><th>Equipo y reparación</th><th>Precio final</th></tr></thead><tbody>{mine.map(a => <tr key={a.id}><td>#{a.id}</td><td>{showDate(a.scheduled_at)}</td><td><Status value={a.status} /></td><td>{a.customer_name}</td><td>{a.customer_phone}</td><td>{a.brand} {a.model}<small>{a.issue}</small></td><td>{a.final_price == null ? 'Pendiente' : money(a.final_price)}</td></tr>)}</tbody></table></div>}
      </section>
    </>}
    {closing && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && busyId !== closing.id) setClosing(null) }}><div className="price-modal service-close-modal" role="dialog" aria-modal="true" aria-labelledby="service-close-title"><div className="price-modal-heading"><div><span className="eyebrow">CIERRE DE CITA</span><h2 id="service-close-title">{closingMode === 'service' ? 'Registrar precio final' : 'Cerrar sin reparación'}</h2><p className="modal-subtitle">{closing.brand} {closing.model} · {closing.issue}</p></div><button type="button" className="icon-button" aria-label="Cerrar" disabled={busyId === closing.id} onClick={() => setClosing(null)}>×</button></div><form className="modal-form" onSubmit={completeService}>{closingMode === 'service' && <label>Precio final cobrado (S/)<input required type="number" min="0.01" max="99999999.99" step="0.01" value={finalPrice} onChange={event => setFinalPrice(event.target.value)} placeholder="0.00" /></label>}<label>{closingMode === 'service' ? 'Detalle del servicio realizado' : 'Motivo por el que no se realizó la reparación'}<textarea required minLength={5} maxLength={1000} rows={5} value={serviceDetail} onChange={event => setServiceDetail(event.target.value)} placeholder={closingMode === 'service' ? 'Describe la reparación y los repuestos utilizados' : 'Ej.: cliente no asistió o no aprobó el trabajo'} /></label>{closingMode === 'service' ? <p className="service-share-preview">Lo que te toca: <strong>{money(previewShare(finalPrice))}</strong></p> : <p className="service-share-preview">Sin reparación ni cobro: <strong>{money(0)}</strong> de ingreso y comisión.</p>}<div className="price-modal-actions"><button type="button" className="button button-quiet" disabled={busyId === closing.id} onClick={() => setClosing(null)}>Cancelar</button><button type="submit" className="button button-primary" disabled={busyId === closing.id}>{busyId === closing.id ? 'Guardando…' : closingMode === 'service' ? 'Cerrar servicio' : 'Cerrar sin reparación'}</button></div></form></div></div>}
  </section>
}

export default StaffView
