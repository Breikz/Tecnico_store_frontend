import { useCallback, useEffect, useState } from 'react'
import { api } from '../../services/api.js'
import { useFeedback } from '../../components/common/FeedbackPopup.jsx'

const roleNames = { client: 'Cliente', staff: 'Técnico', admin: 'Administrador' }

export default function UserManagement({ headers, onUserChanged }) {
  const feedback = useFeedback()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 10 })
  const [draftRoles, setDraftRoles] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const result = await api(`/api/admin/users?search=${encodeURIComponent(search)}&role=${encodeURIComponent(roleFilter)}&page=${page}&pageSize=10`, { headers })
      setData(result)
      setError('')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }, [headers, search, roleFilter, page])

  useEffect(() => {
    setLoading(true); refresh()
    const timer = window.setInterval(refresh, 30000)
    return () => window.clearInterval(timer)
  }, [refresh])

  async function updateUser(user, path, body, success) {
    setBusyId(user.id); setError('')
    try {
      const updated = await api(`/api/admin/users/${user.id}/${path}`, {
        method: 'PATCH', headers, body: JSON.stringify(body),
      })
      onUserChanged(updated)
      setDraftRoles(current => { const next = { ...current }; delete next[user.id]; return next })
      feedback.success(success)
      await refresh()
    } catch (err) { setError(err.message) }
    finally { setBusyId(null) }
  }

  const pages = Math.max(1, Math.ceil(data.total / data.page_size))

  return <section className="card admin-section users-section flex flex-col gap-[14px]">
    <div className="section-heading"><div><span className="eyebrow">CUENTAS TECFAST</span><h2>Usuarios y permisos</h2><p>Las cuentas nuevas son clientes. Asigna funciones o bloquea el acceso cuando sea necesario.</p></div></div>
    <form className="users-search flex flex-col items-stretch gap-3 min-[621px]:flex-row min-[621px]:items-end" onSubmit={event => { event.preventDefault(); setPage(1); setSearch(query.trim()) }}>
      <label>Buscar por nombre o correo<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Nombre o correo" maxLength="100" /></label>
      <label className="users-role-filter">Filtrar por rol<select value={roleFilter} onChange={event => { setPage(1); setRoleFilter(event.target.value) }}><option value="">Todos los roles</option>{Object.entries(roleNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="button button-quiet" type="submit">Buscar</button>
    </form>
    {error && <p className="error-banner" role="alert">{error}</p>}
    {loading ? <p>Cargando usuarios…</p> : data.items.length === 0 ? <p>No se encontraron usuarios.</p> :
      <div className="table-scroll w-full overflow-x-auto"><table><thead><tr><th>Usuario</th><th>Acceso</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
        {data.items.map(user => <tr key={user.id}>
          <td><strong>{user.name}</strong><small>{user.email}</small></td>
          <td>{user.provider === 'google' ? 'Google' : 'Correo sin verificar'}</td>
          <td><label className="sr-only" htmlFor={`role-${user.id}`}>Rol de {user.name}</label><select id={`role-${user.id}`} value={draftRoles[user.id] || user.role} disabled={busyId === user.id} onChange={event => setDraftRoles(current => ({ ...current, [user.id]: event.target.value }))}>
            {Object.entries(roleNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></td>
          <td><span className={user.is_blocked ? 'user-status blocked' : 'user-status active'}>{user.is_blocked ? 'Bloqueado' : 'Activo'}</span></td>
          <td><div className="user-actions"><button className="button button-quiet" type="button" disabled={busyId === user.id || (draftRoles[user.id] || user.role) === user.role} onClick={() => updateUser(user, 'role', { role: draftRoles[user.id] }, `Rol actualizado para ${user.name}.`)}>Guardar rol</button><button className={user.is_blocked ? 'button button-quiet' : 'button button-danger'} type="button" disabled={busyId === user.id} onClick={() => updateUser(user, 'block', { is_blocked: !user.is_blocked }, `${user.name}: ${user.is_blocked ? 'acceso restablecido' : 'acceso bloqueado'}.`)}>{user.is_blocked ? 'Desbloquear' : 'Bloquear'}</button></div></td>
        </tr>)}
      </tbody></table></div>}
    <div className="pagination"><button className="button button-quiet" type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Anterior</button><span>Página {page} de {pages} · {data.total} usuarios</span><button className="button button-quiet" type="button" disabled={page >= pages} onClick={() => setPage(value => value + 1)}>Siguiente</button></div>
  </section>
}
