# Frontend React

Interfaz React 19 con Vite. Incluye cotización para clientes y paneles de técnico y administración.

## Organización del código

```text
src/
├── app/                  # composición de la aplicación y navegación
├── components/
│   ├── auth/             # acceso por rol y sesión local
│   └── common/           # encabezados, métricas, estados vacíos y carga
├── features/
│   ├── chat/              # chat de cotización y solicitud de cita
│   ├── technician/        # disponibilidad y decisiones del técnico
│   └── admin/             # citas, precios específicos y bloqueos
├── services/              # comunicación HTTP con el backend
├── styles/                # base, chat, paneles, responsive y tema oscuro
└── utils/                  # etiquetas y formatos compartidos
```

Cada vista de negocio está aislada en `features/`; `app/App.jsx` solo controla navegación y estado de conexión. Los componentes compartidos no hacen llamadas a la API y el cliente HTTP está centralizado en `services/api.js`.

```powershell
npm ci
$env:VITE_API_URL="http://localhost:8000"
$env:VITE_GOOGLE_CLIENT_ID="925921163479-s4j855g8ql34pbt3dnqd663r5gfuvnnf.apps.googleusercontent.com"
npm run dev
```

Abre `http://localhost:5173`. La API ASP.NET Core debe estar iniciada en el puerto 8000.

Para generar el sitio estático que se despliega en Vercel:

```powershell
npm ci
npm run build
```

Vercel publica `dist/`. El backend de Render puede tardar unos segundos en despertar si está en un plan que escala a cero.

## Despliegue en Vercel

Importa este repositorio como un proyecto Vercel. Vercel detectará Vite y usará `npm run build`, publicando `dist/`. Configura esta variable de entorno en Production, Preview y Development:

```text
VITE_API_URL=https://tecfast-api-5n76.onrender.com
VITE_GOOGLE_CLIENT_ID=925921163479-s4j855g8ql34pbt3dnqd663r5gfuvnnf.apps.googleusercontent.com
```

Después de desplegar, copia la URL de Vercel en `FRONTEND_ORIGIN` dentro del servicio del backend en Render para permitir las llamadas CORS.

Configura el mismo ID como `GOOGLE_CLIENT_ID` en Render. En Google Cloud, añade `http://localhost:5173` y `https://fastectecfrontend.vercel.app` como orígenes de JavaScript autorizados. Esta integración usa el botón de Google con callback en el navegador; no necesita URI de redirección. El chat sigue siendo público. Solo aparecen en «Mis citas» las reservas solicitadas mientras la cuenta estaba abierta.

El diálogo de cuenta también permite crear una cuenta con correo y contraseña o entrar con ella, sin necesidad de tener una cita. Tras una reserva como invitado, la pantalla ofrece registrarse o entrar; al hacerlo vincula esa reserva mediante un token de un solo uso. La cuenta muestra sus citas al volver a iniciar sesión. Aún no se envían correos automáticos ni se ofrece recuperación de contraseña.

Las cuentas empiezan como clientes. Un administrador puede buscar usuarios, cambiar su rol y bloquearlos o desbloquearlos desde el panel de Administración. Las cuentas con rol técnico o administrador usan su sesión personal para acceder a los paneles. La clave administrativa compartida sigue disponible para asignar el primer administrador: cierra la sesión personal, entra al panel con `ADMIN_TOKEN`, asigna el rol y luego vuelve a iniciar sesión con la cuenta personal. Las claves provisionales se limpian al entrar o salir de una cuenta.
