import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

const FeedbackContext = createContext(null)

export function FeedbackProvider({ children }) {
  const [notice, setNotice] = useState(null)
  const dismiss = useCallback(() => setNotice(null), [])
  const success = useCallback((message, options = {}) => {
    setNotice({ id: Date.now() + Math.random(), message, type: 'success', ...options })
  }, [])
  const error = useCallback((message, options = {}) => {
    setNotice({ id: Date.now() + Math.random(), message, type: 'error', ...options })
  }, [])
  const feedback = useMemo(() => ({ success, error, dismiss }), [success, error, dismiss])

  useEffect(() => {
    if (!notice || notice.type === 'error') return
    const timeout = window.setTimeout(dismiss, 7000)
    return () => window.clearTimeout(timeout)
  }, [notice, dismiss])

  return <FeedbackContext.Provider value={feedback}>
    {children}
    {notice && createPortal(<div className={`feedback-popup ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-atomic="true" key={notice.id}>
      <span className="feedback-popup-icon" aria-hidden="true">{notice.type === 'error' ? '!' : '✓'}</span>
      <div className="feedback-popup-content"><strong>{notice.type === 'error' ? 'No se pudo completar' : 'Listo'}</strong><p>{notice.message}</p>
        {notice.actionLabel && <button className="feedback-popup-action" type="button" onClick={() => { dismiss(); notice.onAction?.() }}>{notice.actionLabel} →</button>}
      </div>
      <button className="feedback-popup-close" type="button" aria-label="Cerrar notificación" onClick={dismiss}>×</button>
    </div>, document.body)}
  </FeedbackContext.Provider>
}

export function useFeedback() {
  const context = useContext(FeedbackContext)
  if (!context) throw new Error('FeedbackProvider no está disponible')
  return context
}
