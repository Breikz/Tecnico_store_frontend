# Frontend React

Interfaz React 19 con Vite y Tailwind CSS 4. Incluye cotización para clientes y paneles de técnico y administración.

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

Tailwind se integra mediante el plugin de Vite. `src/styles.css` define el orden de las capas: los estilos existentes van en `base` y `components`, y las utilidades de Tailwind se aplican al final. Se omite Preflight durante la migración para conservar los estilos actuales de formularios y tipografía. Las clases de estructura se usan en el chat, la cuenta, Mis citas y los paneles de administración y técnico.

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

El diálogo de cuenta también permite crear una cuenta con correo y contraseña o entrar con ella, sin necesidad de tener una cita. Tras una reserva como invitado, la pantalla ofrece registrarse o entrar; al hacerlo vincula esa reserva mediante un token de un solo uso. La cuenta muestra sus citas al volver a iniciar sesión. «¿Olvidaste tu contraseña?» solicita un código de seis dígitos por correo para cuentas con contraseña; el usuario escribe el código, su correo y la nueva contraseña en el mismo diálogo. Las cuentas que usan solo Google deben entrar con Google. El formulario de reserva pide un correo a los invitados para enviarles avisos de confirmación, finalización y un recordatorio una hora antes; las cuentas registradas usan el correo de su perfil. El backend envía esos mensajes mediante Brevo cuando Render tiene las variables de correo configuradas. La clave de Brevo permanece solo en Render.

Las cuentas empiezan como clientes. Al iniciar sesión, la navegación muestra la sección de Técnico o Administración únicamente si la API devuelve ese rol para la cuenta. Un administrador puede buscar usuarios, cambiar su rol y bloquearlos o desbloquearlos. La interfaz ya no solicita claves compartidas. Para asignar el primer administrador, configura `BOOTSTRAP_ADMIN_EMAIL` en el backend con un correo de Google verificado; los roles restantes se asignan en el panel.

Las confirmaciones de acciones aparecen en un aviso emergente compartido, con cierre manual y ocultación automática; los errores de los formularios permanecen junto a sus campos. En «Usuarios y permisos», el filtro por rol se combina con la búsqueda y se aplica a toda la lista antes de paginar.
