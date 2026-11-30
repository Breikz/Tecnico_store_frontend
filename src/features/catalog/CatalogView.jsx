import { useEffect, useMemo, useState } from 'react'
import { api } from '../../services/api.js'

export default function CatalogView() {
  const [services, setServices] = useState([])
  const [models, setModels] = useState([])
  const [search, setSearch] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([api('/api/services'), api('/api/models')])
      .then(([servicesRes, modelsRes]) => {
        if (!active) return
        setServices(Array.isArray(servicesRes) ? servicesRes : servicesRes?.items || servicesRes?.services || [])
        setModels(Array.isArray(modelsRes) ? modelsRes : modelsRes?.items || modelsRes?.models || [])
        setError('')
      })
      .catch(err => {
        if (!active) return
        setError(err?.message || 'No se pudo cargar el catálogo desde la base de datos.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const brands = useMemo(() => {
    const set = new Set(models.map(m => m.brand || m.Brand || m.marca).filter(Boolean))
    return ['ALL', ...Array.from(set).sort()]
  }, [models])

  const filteredModels = useMemo(() => {
    const term = search.trim().toLowerCase()
    return models.filter(m => {
      const brand = (m.brand || m.Brand || m.marca || '').toString()
      const modelName = (m.model || m.Model || m.modelo || m.name || m.Name || '').toString()
      const matchesBrand = selectedBrand === 'ALL' || brand === selectedBrand
      const matchesTerm = !term || `${brand} ${modelName}`.toLowerCase().includes(term)
      return matchesBrand && matchesTerm
    })
  }, [models, search, selectedBrand])

  if (loading) {
    return <section className="panel"><p>Cargando catálogo de servicios y modelos desde BD…</p></section>
  }

  if (error) {
    return <section className="panel"><p role="alert">{error}</p></section>
  }

  return (
    <section className="catalog-view" style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="panel">
        <h2>Catálogo de Reparaciones y Modelos Soportados</h2>
        <p>Consulta en tiempo real los servicios registrados y equipos compatibles en TecFast.</p>
      </header>

      <div className="panel">
        <h3>Servicios de Reparación ({services.length})</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.85rem', marginTop: '0.75rem' }}>
          {services.map((srv, idx) => {
            const title = srv.name || srv.Name || srv.nombre || srv.serviceName || `Servicio #${idx + 1}`
            const needsDiag = Boolean(srv.requiresDiagnosis ?? srv.RequiresDiagnosis ?? srv.requiereDiagnostico)
            return (
              <article key={srv.id || srv.Id || idx} style={{ padding: '0.9rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.03)' }}>
                <strong>{title}</strong>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem', opacity: 0.8 }}>
                  {needsDiag ? 'Requiere diagnóstico técnico previo' : 'Cotización directa disponible'}
                </p>
              </article>
            )
          })}
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0 }}>Equipos Compatibles ({filteredModels.length})</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              aria-label="Filtrar por marca"
              value={selectedBrand}
              onChange={e => setSelectedBrand(e.target.value)}
              style={{ padding: '0.45rem 0.75rem', borderRadius: '8px' }}
            >
              {brands.map(b => (
                <option key={b} value={b}>{b === 'ALL' ? 'Todas las marcas' : b}</option>
              ))}
            </select>
            <input
              type="search"
              placeholder="Buscar modelo (ej. Galaxy, iPhone)..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ padding: '0.45rem 0.75rem', borderRadius: '8px' }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.65rem', maxHeight: '360px', overflowY: 'auto' }}>
          {filteredModels.map((item, idx) => (
            <div key={item.id || item.Id || idx} style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
              <small style={{ opacity: 0.7, display: 'block' }}>{item.brand || item.Brand || item.marca}</small>
              <strong>{item.model || item.Model || item.modelo || item.name || item.Name}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}