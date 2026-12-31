# Neuro Task Manager

Organiza tus tareas, supera pequeños retos y celebra tu progreso.

## Descripción

Neuro Task Manager es una aplicación web de productividad gamificada, diseñada para ayudar a personas que tienen dificultades para organizarse, gestionar sus tareas y evitar la procrastinación, con especial atención a las necesidades de las personas neurodivergentes.

El proyecto busca ofrecer una experiencia intuitiva, accesible y amable, basada en el refuerzo positivo y en la organización sin culpa.

Desarrollado como proyecto final de especialización en desarrollo frontend con Angular en IT Academy.

## Estado del proyecto

Actualmente en desarrollo.

- Épica 0 — Configuración y arquitectura base: completada.
- Épica 1 — Autenticación y usuarios: en desarrollo.
- Infraestructura de testing: implementada.
- Sincronización de usuarios con PostgreSQL: implementada y validada en la rama de desarrollo de la HU 1.1, pendiente de integración.

La arquitectura base, la comunicación entre frontend y backend, la conexión con PostgreSQL y la infraestructura de despliegue están operativas.

## Demo

- Aplicación: https://neuro-task-manager-frontend.netlify.app
- API: https://neuro-task-manager-backend.onrender.com/api

Las funcionalidades en desarrollo pueden no estar disponibles todavía en producción.

## Funcionalidades

### Implementadas

- Arquitectura base y navegación entre secciones.
- Comunicación entre Angular y Express mediante API REST.
- Conexión con PostgreSQL mediante Prisma.
- Integración técnica de Firebase Authentication.
- Servicio de autenticación e interceptor HTTP.
- Verificación de tokens de Firebase en el backend.
- Protección de endpoints mediante middleware de autenticación.
- Sincronización idempotente de usuarios entre Firebase y PostgreSQL.
- Infraestructura de pruebas unitarias, integración HTTP y persistencia real.

### Previstas

- Autenticación: formularios de registro e inicio de sesión, cierre de sesión y acceso privado a los datos.
- Tareas: creación, edición, eliminación, finalización y aplazamiento.
- Rutinas: gestión de hábitos y tareas recurrentes.
- Retos personales: pequeños desafíos para fomentar nuevos intereses y hábitos.
- Calendario: organización de tareas, eventos y agenda personal.
- Gamificación: puntos de experiencia (XP), niveles, rachas e insignias.
- Progreso personal: seguimiento de actividad, logros y estadísticas.
- Inteligencia artificial: generación de propuestas de retos y asistencia en la creación de eventos.

## Diseño y experiencia de usuario

- Diseño mobile first y responsive.
- Interfaz sencilla, intuitiva y con baja carga visual.
- Navegación inferior entre las secciones principales.
- Accesibilidad tomando como referencia las directrices WCAG.
- Comunicación amable y refuerzo positivo.

## Stack tecnológico

| Área                 | Tecnologías                                    |
| -------------------- | ---------------------------------------------- |
| Frontend             | Angular 22, TypeScript, Angular Material, SCSS |
| Reactividad          | Angular Signals, RxJS                          |
| Backend              | Node.js 24, Express 5, TypeScript              |
| Base de datos        | PostgreSQL, Neon                               |
| ORM                  | Prisma 7                                       |
| Autenticación        | Firebase Authentication, Firebase Admin SDK    |
| Comunicación         | API REST mediante HTTP/JSON                    |
| Testing              | Vitest, Angular TestBed, Supertest, jsdom      |
| Cobertura            | Coverage V8                                    |
| Calidad de código    | Prettier                                       |
| Control de versiones | Git, GitHub                                    |
| Despliegue           | Netlify, Render                                |

## Arquitectura

El proyecto utiliza un único repositorio con frontend y backend independientes.

### Estructura del repositorio

```text
neuro-task-manager/
├── docs/
│   ├── database/
│   │   ├── data-model.md
│   │   ├── erd-conceptual.svg
│   │   ├── 201226-erd.svg
│   │   ├── 221226-erd.svg
│   │   └── sitemap.svg
│   ├── scenarios/
│   │   └── hu-1-0.feature
│   └── testing.md
│
├── frontend/
│   ├── public/
│   │   ├── _redirects
│   │   └── favicon.ico
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── guards/
│   │   │   │   │   ├── auth-guard.ts
│   │   │   │   │   └── guest-guard.spec.ts
│   │   │   │   ├── config/
│   │   │   │   │   ├── tag-model.ts
│   │   │   │   │   └── firebase.ts
│   │   │   │   ├── models/
│   │   │   │   │   └── user-model.ts
│   │   │   │   ├── interceptors/
│   │   │   │   │   ├── auth-interceptor.ts
│   │   │   │   │   └── auth-interceptor.spec.ts
│   │   │   │   ├── layout/
│   │   │   │   │   ├── bottom-nav/
│   │   │   │   │   ├── header/
│   │   │   │   │   └── main-layout/
│   │   │   │   └── services/
│   │   │   │       ├── session.ts
│   │   │   │       ├── session.spec.ts
│   │   │   │       ├── api.ts
│   │   │   │       ├── api.spec.ts
│   │   │   │       ├── auth.ts
│   │   │   │       └── auth.spec.ts
│   │   │   ├── shared/
│   │   │   │   ├── components/
│   │   │   │   │   ├── time-picker/
│   │   │   │   │   ├── date-picker/
│   │   │   │   │   ├── calendar-header/
│   │   │   │   │   ├── switch-button/
│   │   │   │   │   ├── confirm-dialog/
│   │   │   │   │   └── close-button/
│   │   │   │   └── utils/
│   │   │   │       ├── date-utils.ts
│   │   │   │       └── user-initials.ts
│   │   │   ├── features/
│   │   │   │   ├── calendar/
│   │   │   │   ├── challenges/
│   │   │   │   ├── not-found/pages/
│   │   │   │   │   └── pages/
│   │   │   │   ├── home/
│   │   │   │   ├── profile/
│   │   │   │   ├── routines/
│   │   │   │   ├── tasks/
│   │   │   │   │   ├── components/
│   │   │   │   │   │   ├── task-detail/
│   │   │   │   │   │   ├── task-card/
│   │   │   │   │   │   └── task-form/
│   │   │   │   │   ├── models/
│   │   │   │   │   │   ├── checklist-item-model.ts
│   │   │   │   │   │   ├── task-dto.ts
│   │   │   │   │   │   └── task-model.ts
│   │   │   │   │   └── pages/
│   │   │   │   │       └── task-list-page/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── pages/
│   │   │   │   │   │   ├── login-page/
│   │   │   │   │   │   ├── welcome-page/
│   │   │   │   │   │   └── register-page/
│   │   │   │   │   └── styles/
│   │   │   │   │       └── _auth.scss
│   │   │   │   └── profile/
│   │   │   │       └── pages/
│   │   │   │           └── profile-page/
│   │   │   ├── app.config.ts
│   │   │   ├── app.routes.ts
│   │   │   ├── app.html
│   │   │   ├── app.scss
│   │   │   ├── app.spec.ts
│   │   │   └── app.ts
│   │   ├── environments/
│   │   │   ├── environment.ts
│   │   │   └── environment.development.ts
│   │   ├── index.html
│   │   ├── main.ts
│   │   ├── styles.scss
│   │   └── styles/
│   │       ├── _tags.scss
│   │       ├── _status.scss
│   │       ├── _select.scss
│   │       ├── _calendar.scss
│   │       ├── _forms.scss
│   │       └── _buttons.scss
│   ├── angular.json
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   └── tsconfig.spec.json
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   │   ├── firebase.ts
│   │   │   └── prisma.ts
│   │   ├── middlewares/
│   │   │   └── auth-middleware.ts
│   │   ├── routes/
│   │   │   ├── tag-routes.ts
│   │   │   ├── task-routes.ts
│   │   │   ├── auth-routes.ts
│   │   │   └── health-routes.ts
│   │   ├── services/
│   │   │   ├── tag-service.ts
│   │   │   ├── task-service.ts
│   │   │   └── user-service.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── tsconfig.json
│   │   ├── integration/
│   │   │   ├── tag-routes.spec.ts
│   │   │   ├── task-routes.spec.ts
│   │   │   ├── auth-routes.spec.ts
│   │   │   └── health-routes.spec.ts
│   │   ├── persistence/
│   │   │   ├── tag-service.persistence.spec.ts
│   │   │   ├── task-routes.spec.ts
│   │   │   └── user-service.persistence.spec.ts
│   │   ├── setup/
│   │   │   ├── migrate-test-database.ts
│   │   │   ├── persistence-setup.ts
│   │   │   └── test-database.ts
│   │   └── unit/
│   │       ├── auth-middleware.spec.ts
│   │       └── user-service.spec.ts
│   │
│   ├── tsconfig.json
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma7.config.ts
│   ├── vitest.config.ts
│   └── vitest.persistence.config.ts
│
├── .github
│    └── workflows
│        └──ci.yml
├── firebase.json
├── .gitignore
├── .nvmrc
└── README.md
```

Los archivos de entorno privados, el cliente generado de Prisma, las compilaciones y los informes de cobertura no forman parte del código fuente versionado.

### Frontend

Arquitectura organizada por funcionalidades (feature-based architecture), utilizando componentes standalone y carga diferida (lazy loading).

**Estructura actual:**

- `core/config/`: configuración de Firebase Authentication.
- `core/interceptors/`: interceptores HTTP.
- `core/layout/`: estructura visual y navegación de la aplicación.
- `core/services/`: servicios transversales de API y autenticación.
- `features/`: funcionalidades de negocio independientes.
- `environments/`: configuración de desarrollo y producción.

**Dominios actualmente presentes:**

- `home/`: inicio.
- `tasks/`: tareas.
- `routines/`: rutinas, hábitos y tareas recurrentes.
- `challenges/`: retos personales.
- `calendar/`: calendario.

Actualmente, estos dominios disponen de páginas base cuya lógica de negocio se implementará progresivamente.

**Ampliaciones previstas:**

- `core/guards/`: protección de rutas.
- `core/models/`: modelos compartidos.
- `shared/`: componentes y utilidades reutilizables.
- `features/auth/`: páginas de autenticación.
- `features/rewards/`: recompensas y gamificación.

Cada funcionalidad incorporará sus propias páginas, componentes, servicios y modelos según sus necesidades.

### Backend

API REST desarrollada con Express y TypeScript.

- `config/`: configuración de Firebase Admin y Prisma Client.
- `middlewares/`: autenticación y procesamiento transversal de peticiones.
- `routes/`: definición de endpoints y gestión de peticiones HTTP.
- `services/`: lógica de negocio y operaciones de persistencia.
- `prisma/`: esquema de datos y migraciones.
- `tests/`: pruebas automatizadas y configuración del entorno de testing.
- `app.ts`: configuración de Express, middlewares y rutas.
- `server.ts`: arranque del servidor.

La arquitectura se amplía progresivamente según las necesidades de cada funcionalidad, evitando introducir capas innecesarias.

### Comunicación entre capas

```text
Angular
   ↕ HTTP / JSON + Firebase ID Token
Express API
   ├── Firebase Admin SDK
   │       └── Verificación de identidad
   │
   └── Servicios de negocio
           ↕
       Prisma ORM
           ↕
       PostgreSQL (Neon)
```

Firebase Authentication gestiona la identidad y las sesiones de los usuarios.

PostgreSQL almacena el perfil de usuario y los datos de negocio de la aplicación.

El UID de Firebase se utiliza como identificador único del usuario en PostgreSQL, evitando mantener dos sistemas independientes de identidad.

## Instalación y configuración

### Requisitos previos

- Node.js 24.18.0.
- npm 11.16.0 (versión utilizada durante el desarrollo).
- Git.
- Base de datos PostgreSQL en Neon.
- Proyecto de Firebase con Authentication configurado.
- Credenciales de Firebase Admin para el backend.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Rami-Ana/neuro-task-manager.git
cd neuro-task-manager
```

### 2. Configurar el backend

```bash
cd backend
npm ci
```

Crear un archivo `.env` a partir de `.env.example` y configurar las variables de entorno:

```dotenv
PORT=3000
CORS_ORIGIN="http://localhost:4200"

DATABASE_URL="URL_CON_POOLER"
DIRECT_URL="URL_SIN_POOLER"

FIREBASE_PROJECT_ID="YOUR_FIREBASE_PROJECT_ID"
GOOGLE_APPLICATION_CREDENTIALS="PATH_TO_SERVICE_ACCOUNT_JSON"
```

- `DATABASE_URL`: conexión pooled utilizada por Prisma Client.
- `DIRECT_URL`: conexión directa utilizada por las migraciones.
- `FIREBASE_PROJECT_ID`: identificador del proyecto de Firebase.
- `GOOGLE_APPLICATION_CREDENTIALS`: ruta al archivo privado de credenciales de Firebase Admin.

Generar Prisma Client:

```bash
npx prisma generate
```

Comprobar el estado de las migraciones:

```bash
npx prisma migrate status --config prisma7.config.ts
```

Si existen migraciones pendientes, comprobar previamente que la conexión corresponde al entorno deseado y ejecutar:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Arrancar el servidor en modo desarrollo:

```bash
npm run dev
```

Backend disponible en: http://localhost:3000

### 3. Configurar el frontend

Desde una segunda terminal, situada en la raíz del proyecto:

```bash
cd frontend
npm ci
```

Revisar la configuración de la API y del proyecto Firebase en los archivos de `src/environments/`.

Arrancar la aplicación:

```bash
npm start
```

Frontend disponible en: http://localhost:4200

## Scripts disponibles

### Frontend

| Comando                     | Descripción                              |
| --------------------------- | ---------------------------------------- |
| `npm start`                 | Arrancar el servidor de desarrollo       |
| `npm run build`             | Compilar la aplicación                   |
| `npm test`                  | Ejecutar las pruebas en modo interactivo |
| `npm test -- --watch=false` | Ejecutar las pruebas una sola vez        |
| `npm run test:coverage`     | Generar el informe de cobertura          |

### Backend

| Comando                    | Descripción                                       |
| -------------------------- | ------------------------------------------------- |
| `npm run dev`              | Arrancar el servidor en desarrollo                |
| `npm run build`            | Compilar TypeScript                               |
| `npm start`                | Ejecutar el backend compilado                     |
| `npm test`                 | Ejecutar pruebas unitarias e integración HTTP     |
| `npm run test:watch`       | Ejecutar las pruebas en modo interactivo          |
| `npm run test:coverage`    | Generar el informe de cobertura                   |
| `npm run test:persistence` | Ejecutar pruebas de persistencia real             |
| `npm run db:migrate:test`  | Aplicar migraciones a la base de datos de testing |
| `npx prisma generate`      | Generar Prisma Client                             |
| `npx prisma validate`      | Validar el esquema de Prisma                      |

## API REST

### Endpoints de diagnóstico

| Método | Endpoint         | Descripción                             |
| ------ | ---------------- | --------------------------------------- |
| GET    | `/api/health`    | Comprobar la disponibilidad del backend |
| GET    | `/api/health/db` | Comprobar la conexión con PostgreSQL    |

### Endpoints de autenticación

| Método | Endpoint         | Descripción                                                       |
| ------ | ---------------- | ----------------------------------------------------------------- |
| GET    | `/api/auth/me`   | Obtener el UID del usuario autenticado                            |
| POST   | `/api/auth/sync` | Crear o recuperar el perfil del usuario autenticado en PostgreSQL |

Los endpoints de autenticación requieren un token válido de Firebase mediante la cabecera:

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

### Sincronización de usuarios

`POST /api/auth/sync`

El endpoint permite crear el perfil de un usuario en PostgreSQL tras su autenticación con Firebase o recuperar su perfil si ya existe.

El cuerpo de la petición puede incluir opcionalmente un nombre:

```json
{
  "displayName": "Test User"
}
```

El identificador del usuario se obtiene exclusivamente del token verificado por el backend.

La sincronización:

- Utiliza el UID de Firebase como clave primaria.
- Valida el nombre recibido.
- Utiliza el nombre de Firebase o un valor predeterminado si no se proporciona un nombre válido desde Firebase.
- Evita duplicar usuarios.
- Conserva el perfil y las preferencias existentes.
- Gestiona conflictos de unicidad producidos por solicitudes concurrentes.
- Permite reintentar la sincronización ante errores.

Respuesta satisfactoria: `200 OK`.

```json
{
  "id": "firebase-user-uid",
  "displayName": "Test User",
  "showRecurringInCalendar": true,
  "createdAt": "2026-12-21T10:00:00.000Z",
  "updatedAt": "2026-12-21T10:00:00.000Z"
}
```

Principales respuestas de error:

| Estado | Código                |
| ------ | --------------------- |
| 400    | `INVALID_INPUT`       |
| 401    | `AUTH_REQUIRED`       |
| 401    | `INVALID_TOKEN`       |
| 401    | `TOKEN_EXPIRED`       |
| 500    | `AUTH_INTERNAL_ERROR` |
| 500    | `USER_SYNC_FAILED`    |

## Testing

El proyecto utiliza Vitest como framework de pruebas automatizadas.

### Frontend

- Pruebas unitarias de componentes, servicios e interceptores.
- Angular TestBed para configurar dependencias.
- HttpTestingController para simular peticiones HTTP.
- jsdom para simular el entorno del navegador.

### Backend

- Pruebas unitarias de middlewares y servicios.
- Pruebas de integración HTTP mediante Supertest.
- Mocks de Firebase y Prisma en las pruebas aisladas.
- Pruebas de persistencia real mediante Prisma y PostgreSQL.

Las pruebas de persistencia utilizan un proyecto independiente de Neon, aislado de desarrollo y producción.

Se ejecutan mediante una configuración específica de Vitest y requieren un archivo privado `backend/.env.test`.

### Últimas validaciones registradas

Fecha: 21/12/2026.

| Tipo de prueba                 | Resultado |
| ------------------------------ | --------: |
| Frontend — baseline de testing |     14/14 |
| Backend — unitarias            |       8/8 |
| Backend — integración HTTP     |     26/26 |
| Backend — persistencia real    |       4/4 |
| Total backend                  |     38/38 |

La compilación del backend tras la implementación de la HU 1.1 se ha completado correctamente.

Los resultados del frontend corresponden a la validación previa de la infraestructura de testing.

Para más información sobre la estrategia, configuración, cobertura y resultados de las pruebas, consultar [Testing](docs/testing.md).

## Despliegue

La infraestructura de despliegue está conectada a GitHub.

- Frontend: Netlify.
- Backend: Render.
- Base de datos: Neon.

### Backend — Render

- Root Directory: `backend`
- Node Version: `24.18.0`
- Build Command: `npm install --include=dev && npx prisma generate && npm run build`
- Start Command: `npm start`
- Health Check Path: `/api/health`

Las credenciales de Neon y la configuración CORS se gestionan mediante variables de entorno.

La configuración y validación de Firebase Admin en producción están pendientes de revisión.

### Frontend — Netlify

- Base Directory: `frontend`
- Node Version: `24.18.0`
- Build Command: `npm run build`
- Publish Directory: `frontend/dist/neuro-task-manager-frontend/browser` (ruta relativa a la raíz del repositorio).

Se utiliza una regla de redirección SPA para permitir el acceso directo y la recarga de las rutas de Angular.

## Configuración de entornos

| Entorno              | Configuración                                                        |
| -------------------- | -------------------------------------------------------------------- |
| Desarrollo           | Backend local y base de datos de desarrollo                          |
| Producción           | Backend en Render, frontend en Netlify y base de datos de producción |
| Testing aislado      | Dependencias simuladas mediante mocks                                |
| Test de persistencia | Proyecto independiente de PostgreSQL en Neon                         |

El entorno de persistencia dispone de validaciones específicas para comprobar el host y el nombre de la base de datos antes de ejecutar pruebas o migraciones.

## Seguridad

- Las credenciales privadas se gestionan mediante variables de entorno.
- Los archivos `.env` y `.env.test` están excluidos del control de versiones.
- `.env.example` documenta las variables necesarias sin incluir credenciales reales.
- Las credenciales privadas de Firebase Admin no deben versionarse.
- CORS se configura según el entorno.
- Firebase Admin verifica los tokens de autenticación en el backend.
- La identidad del usuario se obtiene del token verificado, no del cuerpo de la petición.
- PostgreSQL garantiza la unicidad del identificador de usuario.
- Las pruebas de persistencia utilizan datos ficticios y una base de datos independiente.

## Metodología de desarrollo

- Desarrollo incremental mediante épicas e historias de usuario.
- Organización de tareas mediante Kanban y Trello.
- Control de versiones mediante Git y GitHub.
- Ramas `main`, `develop` y `feature/*`.
- Commits siguiendo la convención Conventional Commits.
- Integración mediante Pull Requests.
- Desarrollo vertical de funcionalidades, desde la base de datos hasta la interfaz de usuario.
- Pruebas automatizadas durante la implementación de cada historia de usuario.
- Documentación de criterios de aceptación, escenarios y evidencias de testing.

## Capturas de pantalla

Pendientes de incorporar conforme avance el desarrollo de las funcionalidades.

## Autoría

Desarrollado por Ana Ramírez Moreno como proyecto final de especialización en desarrollo frontend en IT Academy, 2026.
