import { useEffect, useRef, useState } from 'react'
import { api } from '../../services/api.js'

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
let googleScript
let initializedClientId
let credentialHandler

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!googleScript) {
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = resolve
      script.onerror = () => reject(new Error('No se pudo cargar el acceso de Google.'))
      document.head.appendChild(script)
    }).catch(error => { googleScript = null; throw error })
  }
  return googleScript
}

export default function AccountDialog({ initialMode, resetToken, onClose, onLogin, onResetComplete }) {
  const [mode, setMode] = useState(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const buttonRef = useRef(null)

  useEffect(() => {
    const onKeyDown = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (!clientId || mode === 'forgot' || mode === 'reset') return
    let active = true
    loadGoogle().then(() => {
      if (!active || !buttonRef.current) return
      credentialHandler = async ({ credential }) => {
        if (!active) return
        setBusy(true); setError('')
        try {
          const session = await api('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) })
          if (active) await onLogin(session)
        } catch (err) {
          if (active) setError(err.message)
        } finally { if (active) setBusy(false) }
      }
      if (initializedClientId !== clientId) {
        window.google.accounts.id.initialize({ client_id: clientId, callback: response => credentialHandler?.(response) })
        initializedClientId = clientId
      }
      buttonRef.current.replaceChildren()
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard', theme: 'outline', size: 'large', text: mode === 'register' ? 'signup_with' : 'signin_with',
        shape: 'rectangular', width: 290, locale: 'es',
      })
    }).catch(err => { if (active) setError(err.message) })
    return () => { active = false; credentialHandler = null }
  }, [mode, onLogin])

  async function submitEmail(event) {
    event.preventDefault()
    if ((mode === 'register' || mode === 'reset') && password !== passwordConfirmation) {
      setError('Las contraseñas no coinciden.'); return
    }
    setBusy(true); setError('')
    try {
      if (mode === 'forgot') {
        const result = await api('/api/auth/password/forgot', {
          method: 'POST', body: JSON.stringify({ email: email.trim() }),
        })
        setNotice(result.message)
        return
      }
      if (mode === 'reset') {
        await api('/api/auth/password/reset', {
          method: 'POST', body: JSON.stringify({ token: resetToken, password }),
        })
        changeMode('login')
        setNotice('Contraseña actualizada. Ya puedes iniciar sesión.')
        return
      }
      const session = await api(mode === 'register' ? '/api/auth/register' : '/api/auth/email', {
        method: 'POST', body: JSON.stringify(mode === 'register' ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password }),
      })
      await onLogin(session)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  function changeMode(nextMode) {
    if (mode === 'reset' && nextMode !== 'reset') onResetComplete()
    setMode(nextMode); setError(''); setNotice(''); setPassword(''); setPasswordConfirmation('')
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="google-login-dialog card w-[min(430px,calc(100vw-32px))] max-h-[calc(100dvh-32px)] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title">
      <button className="icon-button google-login-close" type="button" aria-label="Cerrar" onClick={onClose}>×</button>
      <span className="eyebrow">CUENTA TECFAST</span>
      <h2 id="account-dialog-title">{mode === 'register' ? 'Crear cuenta' : mode === 'forgot' ? 'Recuperar contraseña' : mode === 'reset' ? 'Nueva contraseña' : 'Iniciar sesión'}</h2>
      <p>{mode === 'register' ? 'Regístrate para consultar las citas vinculadas a tu cuenta y seguir sus cambios.' : mode === 'forgot' ? 'Te enviaremos un enlace si tienes una cuenta registrada con correo y contraseña.' : mode === 'reset' ? 'Crea una contraseña nueva para tu cuenta.' : 'Entra para consultar tus citas. También puedes cotizar sin una cuenta.'}</p>
      <form className="account-form grid gap-3 mt-[18px]" onSubmit={submitEmail}>
        {mode === 'register' && <label>Nombre<input required minLength="2" maxLength="160" autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>}
        {mode !== 'reset' && <label>Correo electrónico<input required type="email" maxLength="320" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>}
        {mode !== 'forgot' && <label>Contraseña{mode === 'reset' ? ' nueva' : ''}<input required type="password" minLength={mode === 'register' || mode === 'reset' ? 12 : undefined} maxLength="128" autoComplete={mode === 'register' || mode === 'reset' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>}
        {(mode === 'register' || mode === 'reset') && <label>Confirmar contraseña<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} /></label>}
        {(mode === 'register' || mode === 'reset') && <small>Usa una contraseña de al menos 12 caracteres.</small>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Espera…' : mode === 'register' ? 'Crear cuenta con correo' : mode === 'forgot' ? 'Enviar enlace' : mode === 'reset' ? 'Guardar contraseña' : 'Entrar con correo'}</button>
      </form>
      {mode === 'login' && <p className="account-switch"><button type="button" onClick={() => changeMode('forgot')}>¿Olvidaste tu contraseña?</button></p>}
      {(mode === 'login' || mode === 'register') && <><div className="account-divider"><span>o continúa con Google</span></div>
        {clientId ? <div className="google-login-button" ref={buttonRef} /> : <p>El acceso con Google todavía no está configurado.</p>}</>}
      {notice && <p className="success-banner" role="status">{notice}</p>}
      {error && <p className="error-banner" role="alert">{error}</p>}
      <p className="account-switch">{mode === 'register' ? '¿Ya tienes una cuenta?' : mode === 'login' ? '¿Aún no tienes una cuenta?' : '¿Recordaste tu contraseña?'} <button type="button" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Regístrate' : 'Inicia sesión'}</button></p>
    </section>
  </div>
}
