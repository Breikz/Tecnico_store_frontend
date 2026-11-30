export function validateReleaseEnv(env) {
  let apiUrl
  try { apiUrl = new URL(env.VITE_API_URL) } catch { /* Report a safe configuration error below. */ }
  if (!apiUrl || apiUrl.protocol !== 'https:' || apiUrl.pathname !== '/' || apiUrl.search || apiUrl.hash ||
      apiUrl.username || apiUrl.password)
    throw new Error('VITE_API_URL debe ser el origen HTTPS de la API, sin ruta ni parámetros.')
  if (!env.VITE_GOOGLE_CLIENT_ID?.endsWith('.apps.googleusercontent.com'))
    throw new Error('Configura VITE_GOOGLE_CLIENT_ID antes de compilar para producción.')
}
