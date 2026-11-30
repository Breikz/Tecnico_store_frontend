import { useEffect, useRef, useState } from 'react'
import { api } from '../../services/api.js'

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
let loadingGoogle
let initializedClientId
let credentialHandler

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!loadingGoogle) {
    loadingGoogle = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = resolve
      script.onerror = () => reject(new Error('No se pudo cargar el acceso de Google.'))
      document.head.appendChild(script)
    }).catch(error => { loadingGoogle = null; throw error })
  }
  return loadingGoogle
}

export default function GoogleLoginDialog({ onClose, onLogin }) {
  const buttonRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!clientId) return
    let active = true
    loadGoogle().then(() => {
      if (!active || !buttonRef.current) return
      credentialHandler = async ({ credential }) => {
          if (!active) return
          setBusy(true); setError('')
          try {
            const session = await api('/api/auth/google', {
              method: 'POST', body: JSON.stringify({ credential }),
            })
            if (active) onLogin(session)
          } catch (err) {
            if (active) setError(err.message)
          } finally {
            if (active) setBusy(false)
          }
      }
      if (initializedClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: response => credentialHandler?.(response),
        })
        initializedClientId = clientId
      }
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard', theme: 'outline', size: 'large', text: 'signin_with',
        shape: 'rectangular', width: 290, locale: 'es',
      })
    }).catch(err => { if (active) setError(err.message) })
    return () => { active = false; credentialHandler = null }
  }, [onLogin])

  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="google-login-dialog card" role="dialog" aria-modal="true" aria-labelledby="google-login-title">
      <button className="icon-button google-login-close" type="button" aria-label="Cerrar" onClick={onClose}>×</button>
      <span className="eyebrow">CUENTA TECFAST</span>
      <h2 id="google-login-title">Inicia sesión con Google</h2>
      <p>Podrás consultar las citas que solicites mientras tengas tu cuenta abierta. También puedes seguir cotizando sin iniciar sesión.</p>
      {clientId ? <div className="google-login-button" ref={buttonRef} /> : <p className="error-banner">El acceso con Google todavía no está configurado.</p>}
      {busy && <p>Preparando tu cuenta…</p>}
      {error && <p className="error-banner" role="alert">{error}</p>}
    </section>
  </div>
}
