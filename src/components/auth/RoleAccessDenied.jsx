export default function RoleAccessDenied({ role, onLogout }) {
  return <div className="login-wrap"><div className="login-card card">
    <span className="eyebrow">ACCESO RESTRINGIDO</span>
    <h1>{role === 'admin' ? 'Administración' : 'Área técnica'}</h1>
    <p>Tu cuenta no tiene permiso para esta sección. Un administrador debe asignarte el rol correspondiente.</p>
    <p>Para usar una clave provisional del taller, primero cierra tu sesión personal.</p>
    <button className="button button-quiet" type="button" onClick={onLogout}>Cerrar sesión</button>
  </div></div>
}
