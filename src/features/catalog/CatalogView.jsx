import { useEffect, useMemo, useState } from 'react'
import { api } from '../../services/api.js'
import PageHeading from '../../components/common/PageHeading.jsx'
import Loading from '../../components/common/LoadingState.jsx'
import Empty from '../../components/common/EmptyState.jsx'

export default function CatalogView({ onQuoteSelect }) {
  const [services, setServices] = useState([])
  const [models, setModels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedBrand, setSelectedBrand] = useState('all')
  const [selectedModel, setSelectedModel] = useState('all')
  const [selectedService, setSelectedService] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  const [servicePrices, setServicePrices] = useState({})
  const [loadingPrices, setLoadingPrices] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([api('/api/services'), api('/api/models')])
      .then(([servicesData, modelsData]) => {
        if (!active) return
        setServices(Array.isArray(servicesData) ? servicesData : [])
        setModels(Array.isArray(modelsData) ? modelsData : [])
        setError('')
      })
      .catch(err => {
        if (active) setError(err.message || 'No se pudo cargar el catálogo desde la base de datos.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const activeDeviceObj = useMemo(() => {
    if (selectedModel === 'all') return null
    const [b, m] = selectedModel.split('|')
    return models.find(item => item.brand === b && item.model === m) || null
  }, [models, selectedModel])

  useEffect(() => {
    if (!activeDeviceObj || services.length === 0) {
      setServicePrices({})
      setLoadingPrices(false)
      return
    }

    let active = true
    setLoadingPrices(true)

    Promise.all(
      services.map(async service => {
        try {
          const res = await api('/api/chat', {
            method: 'POST',
            body: JSON.stringify({
              brand: activeDeviceObj.brand,
              model: activeDeviceObj.model,
              messages: [{ role: 'user', content: `${service.name} para ${activeDeviceObj.brand} ${activeDeviceObj.model}` }],
            }),
          })
          return [service.code, res?.min_price != null ? Number(res.min_price) : null]
        } catch {
          return [service.code, null]
        }
      })
    ).then(entries => {
      if (!active) return
      setServicePrices(Object.fromEntries(entries))
      setLoadingPrices(false)
    })

    return () => { active = false }
  }, [activeDeviceObj, services])

  const brands = useMemo(() => {
    const unique = Array.from(new Set(models.map(m => m.brand).filter(Boolean)))
    return unique.sort((a, b) => a.localeCompare(b, 'es'))
  }, [models])

  const filteredModels = useMemo(() => {
    return models
      .filter(m => selectedBrand === 'all' || m.brand === selectedBrand)
      .filter(m => selectedModel === 'all' || `${m.brand}|${m.model}` === selectedModel)
      .filter(m => {
        const q = searchTerm.trim().toLocaleLowerCase('es')
        if (!q) return true
        return `${m.brand} ${m.model}`.toLocaleLowerCase('es').includes(q)
      })
      .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'es'))
  }, [models, selectedBrand, selectedModel, searchTerm])

  const modelsForDropdown = useMemo(() => {
    return models
      .filter(m => selectedBrand === 'all' || m.brand === selectedBrand)
      .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'es'))
  }, [models, selectedBrand])

  const filteredServices = useMemo(() => {
    return services
      .filter(s => selectedService === 'all' || s.code === selectedService)
      .filter(s => {
        const q = searchTerm.trim().toLocaleLowerCase('es')
        if (!q) return true
        return `${s.name} ${s.description || ''}`.toLocaleLowerCase('es').includes(q)
      })
  }, [services, selectedService, searchTerm])

  const activeServiceObj = useMemo(() => {
    if (selectedService === 'all') return null
    return services.find(item => item.code === selectedService) || null
  }, [services, selectedService])

  function handleBrandChange(value) {
    setSelectedBrand(value)
    setSelectedModel('all')
  }

  function resetFilters() {
    setSelectedBrand('all')
    setSelectedModel('all')
    setSelectedService('all')
    setSearchTerm('')
  }

  return (
    <section className="dashboard-view flex flex-col gap-5">
      <div className="dashboard-heading">
        <PageHeading
          eyebrow="CATÁLOGO EN LÍNEA"
          title="Servicios y equipos compatibles"
          description="Filtra por marca, modelo de celular y tipo de reparación para conocer las tarifas referenciales del taller."
          icon="☰"
        />
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <Loading />
      ) : (
        <>
          {/* Panel interactivo de filtros para el cliente */}
          <section className="card flex flex-col gap-5" style={{ padding: '22px 24px' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="eyebrow">CONFIGURA TU CONSULTA</span>
                <h2 className="text-lg font-semibold">Encuentra el servicio y precio para tu equipo</h2>
              </div>
              {(selectedBrand !== 'all' || selectedModel !== 'all' || selectedService !== 'all' || searchTerm) && (
                <button type="button" className="button button-quiet" onClick={resetFilters}>
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-4">
              <label className="flex flex-col gap-1.5 text-sm">
                <span>1. Marca del celular</span>
                <select value={selectedBrand} onChange={e => handleBrandChange(e.target.value)}>
                  <option value="all">Todas las marcas ({brands.length})</option>
                  {brands.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span>2. Modelo específico</span>
                <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)}>
                  <option value="all">Todos los modelos ({modelsForDropdown.length})</option>
                  {modelsForDropdown.map(m => (
                    <option key={`${m.brand}-${m.model}`} value={`${m.brand}|${m.model}`}>
                      {m.brand} {m.model}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span>3. Tipo de servicio</span>
                <select value={selectedService} onChange={e => setSelectedService(e.target.value)}>
                  <option value="all">Todos los servicios ({services.length})</option>
                  {services.map(s => (
                    <option key={s.code} value={s.code}>{s.name}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span>Búsqueda rápida</span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Ej.: iPhone 15, batería, pantalla..."
                />
              </label>
            </div>

            {/* Tarjeta de resumen cuando el cliente selecciona modelo o servicio */}
            {(activeDeviceObj || activeServiceObj) && (
              <div
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-400/30 bg-sky-500/10"
                style={{ padding: '16px 20px' }}
              >
                <div className="flex flex-col gap-1">
                  <span className="eyebrow">SELECCIÓN ACTUAL</span>
                  <strong className="text-base">
                    {activeDeviceObj ? `${activeDeviceObj.brand} ${activeDeviceObj.model}` : 'Cualquier modelo compatible'}
                    {' · '}
                    {activeServiceObj ? activeServiceObj.name : 'Todos los servicios disponibles'}
                  </strong>
                  <small className="opacity-80">
                    {activeDeviceObj
                      ? 'Tarifas referenciales cargadas desde el catálogo del taller. Agenda tu cita desde Cotizar reparación.'
                      : 'Selecciona un modelo específico para visualizar el precio referencial en cada tarjeta.'}
                  </small>
                </div>
                {onQuoteSelect && (
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => onQuoteSelect({ device: activeDeviceObj, service: activeServiceObj })}
                  >
                    Agendar cita →
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Dos columnas: Catálogo de servicios a la izquierda y Equipos compatibles a la derecha */}
          <div className="grid grid-cols-1 gap-5 min-[900px]:grid-cols-12">
            {/* Servicios disponibles */}
            <section className="card flex flex-col gap-4 min-[900px]:col-span-7" style={{ padding: '22px 24px' }}>
              <div className="flex flex-col gap-1">
                <span className="eyebrow">CATÁLOGO DE REPARACIONES</span>
                <h2>Servicios disponibles ({filteredServices.length})</h2>
                <p>
                  {activeDeviceObj
                    ? `Precios referenciales para ${activeDeviceObj.brand} ${activeDeviceObj.model}.`
                    : 'Elige un modelo de celular para ver su precio referencial en cada tarjeta.'}
                </p>
              </div>

              {filteredServices.length === 0 ? (
                <Empty text="No hay servicios que coincidan con los filtros seleccionados." />
              ) : (
                <div className="grid grid-cols-1 gap-4 min-[620px]:grid-cols-2">
                  {filteredServices.map(service => {
                    const isSelected = selectedService === service.code
                    const priceAmount = servicePrices[service.code]
                    return (
                      <article
                        key={service.code}
                        style={{ padding: '18px 20px' }}
                        className={`flex flex-col justify-between gap-4 rounded-xl border transition ${
                          isSelected
                            ? 'border-sky-400 bg-sky-500/10'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="rounded-md bg-white/10 text-xs font-medium uppercase tracking-wider opacity-80"
                              style={{ padding: '3px 8px' }}
                            >
                              {service.code}
                            </span>
                            <span className="text-xs text-emerald-400">● Disponible</span>
                          </div>
                          <h3 className="text-base font-semibold">{service.name}</h3>
                          <p className="text-sm opacity-75">
                            {service.description || 'Diagnóstico técnico especializado y repuestos con garantía del taller.'}
                          </p>
                        </div>

                        <div
                          className="flex items-center justify-between gap-3 border-t border-white/10"
                          style={{ paddingTop: '12px' }}
                        >
                          <button
                            type="button"
                            className="button button-quiet text-xs"
                            onClick={() => setSelectedService(isSelected ? 'all' : service.code)}
                          >
                            {isSelected ? 'Quitar selección' : 'Seleccionar'}
                          </button>

                          <div className="text-right">
                            {!activeDeviceObj ? (
                              <span className="text-xs opacity-65">Elige un modelo</span>
                            ) : loadingPrices ? (
                              <span className="text-xs opacity-65">Consultando…</span>
                            ) : priceAmount != null ? (
                              <div className="flex flex-col items-end">
                                <span className="text-[10px] uppercase tracking-wider opacity-60">Precio ref.</span>
                                <strong className="text-base font-bold text-sky-300">
                                  S/ {priceAmount.toFixed(2)}
                                </strong>
                              </div>
                            ) : (
                              <span className="text-xs text-amber-300/90">Sujeto a revisión</span>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Modelos compatibles */}
            <section className="card flex flex-col gap-4 min-[900px]:col-span-5" style={{ padding: '22px 24px' }}>
              <div className="flex flex-col gap-1">
                <span className="eyebrow">DISPOSITIVOS SOPORTADOS</span>
                <h2>Modelos compatibles ({filteredModels.length})</h2>
                <p>Haz clic sobre un modelo para consultar sus precios referenciales.</p>
              </div>

              {filteredModels.length === 0 ? (
                <Empty text="No hay modelos que coincidan con tu búsqueda." />
              ) : (
                <div className="flex max-h-[540px] flex-col gap-2.5 overflow-y-auto pr-1">
                  {filteredModels.map(item => {
                    const key = `${item.brand}|${item.model}`
                    const isSelected = selectedModel === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedModel(isSelected ? 'all' : key)}
                        style={{ padding: '12px 16px' }}
                        className={`flex items-center justify-between rounded-xl border text-left transition ${
                          isSelected
                            ? 'border-sky-400 bg-sky-500/15'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="block text-xs uppercase tracking-wider opacity-60">{item.brand}</span>
                          <strong className="text-sm">{item.model}</strong>
                        </div>
                        <span className="text-xs opacity-75">
                          {isSelected ? '✓ Elegido' : 'Elegir'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  )
}