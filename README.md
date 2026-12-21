# Neuro Task Manager

Organiza tus tareas, supera pequeños retos y celebra tu progreso.

## Descripción 

Neuro Task Manager es una aplicación web de productividad gamificada, diseñada para ayudar a personas que tienen dificultades para organizarse, gestionar sus tareas y evitar la procrastinación, con especial atención a las necesidades de las personas neurodivergentes.

El proyecto busca ofrecer una experiencia intuitiva, accesible y amable, basada en el refuerzo positivo y en la organización sin culpa.

Desarrollado como proyecto final de formación en desarrollo web con Angular.


## Estado del proyecto

Actualmente en desarrollo.

La arquitectura base, la conexión entre frontend y backend, la integración con la base de datos y el despliegue en producción están operativos.


## Demo

Aplicación: https://neuro-task-manager-frontend.netlify.app
API: https://neuro-task-manager-backend.onrender.com/api


## Funcionalidades previstas

- Tareas: creación, edición, eliminación, finalización y aplazamiento de tareas.

- Retos personales: pequeños desafíos para fomentar nuevos intereses y hábitos.

- Calendario: organización de tareas, eventos y agenda personal.

- Gamificación: puntos de experiencia (XP), niveles, rachas e insignias.

- Progreso personal: seguimiento de actividad, logros y estadísticas.

- Autenticación: registro, inicio de sesión y acceso privado a los datos.

- Inteligencia artificial: generación de propuestas de retos y asistencia en la creación de eventos.

- Diseño y experiencia de usuario

- Diseño mobile first y responsive.

- Interfaz sencilla, intuitiva y con baja carga visual.

- Navegación inferior entre las secciones principales.

- Accesibilidad siguiendo las directrices WCAG.

- Comunicación amable y refuerzo positivo.

## Stack tecnológico

### Frontend:
- Angular 22
- TypeScript
- Angular Material
- SCSS

### Backend: 
- Node.js 24
- Express 5
- TypeScript

### Base de datos
- PostgreSQL, Neon
- ORM
- Prisma 7

### Comunicación
- API REST mediante HTTP/JSON

### Autenticación
- Firebase Authentication (prevista)

### Control de versiones
Git, GitHub

### Despliegue 
- Frontend: Netlify
- Backend: Render


## Arquitectura

El proyecto utiliza un único repositorio con frontend y backend independientes.

```
neuro-task-manager/
├── docs/
│   ├── database
│   │    ├── data-model.md
│   │    ├── erd-conceptual.svg
│   │    ├── erd.svg
│   │    └── sidemap.svg
│   ├── scenarios/
│   │    └── hu-1-0.feature
│   └── testing.md
│   
├── frontend/
│   ├── public/
│   ├── coverage/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── config/
│   │   │   │   │   └── firebase.ts
│   │   │   │   ├── guards/
│   │   │   │   ├── interceptors/
│   │   │   │   ├── layout/
│   │   │   │   ├── models/
│   │   │   │   └── services/
│   │   │   │        ├── api.ts
│   │   │   │        └── auth.ts
│   │   │   │ 
│   │   │   ├── shared/
│   │   │   └── features/
│   │   │
│   │   ├── environments/
│   │   │  ├── environment.ts
│   │   │  └── environment.development.ts
│   │   │
│   │   ├── index.html
│   │   ├── main.ts
│   │   └── styles.scss
│   │
│   ├── angular.json
│   └── package.json
│
├── backend/
│   ├── coverage/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   │           ├── 20261211141015_init/
│   │           │   └── migration.sql
│   │           ├── 20261221114933_expand_user_model/
│   │           │   └── migration.sql
│   │           └── migration_lock.toml
│   │
│   ├── src/
│   │   ├── config/
│   │   │   ├── prisma.ts
│   │   │   └── firebase.ts
│   │   │
│   │   ├── generated/
│   │   │   └── prisma/
│   │   │
│   │   ├── routes/
│   │   │   └── health-routes.ts
│   │   │
│   │   ├── app.ts
│   │   └── server.ts
│   │   
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── tsconfig.json
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma7.config.ts
│   └── tsconfig.json
│
├── .gitignore
├── .nvmrc
└── README.md
```

### Frontend

Arquitectura organizada por funcionalidades (feature-based architecture), utilizando componentes standalone y carga diferida (lazy loading).
- core/: servicios globales, layout, guards e interceptores.
- shared/: componentes, utilidades y elementos reutilizables.
- features/: funcionalidades de negocio independientes.
- environments/: configuración de los entornos de desarrollo y producción.

Las funcionalidades se organizan progresivamente en los siguientes dominios:
```
features/
├── auth/
├── home/
├── tasks/
├── challenges/
├── calendar/
└── rewards/
```
Cada funcionalidad puede incorporar sus propias páginas, componentes, servicios y modelos según sus necesidades.


### Backend
- API REST desarrollada con Express y TypeScript.
- app.ts: configuración de Express, middlewares y rutas.
- server.ts: arranque del servidor.
- prisma.ts: inicialización de Prisma Client y conexión con Neon.
- routes/: definición de los endpoints.
- prisma/: esquema de datos y migraciones.

La arquitectura se amplía progresivamente según las necesidades de cada funcionalidad.

Comunicación entre capas

```
Angular
   ↕ HTTP / JSON
Express API
   ↕
Prisma ORM
   ↕
PostgreSQL (Neon)
```


## Instalación y configuración

### Requisitos previos
- Node.js 24.18.0
- npm 11.16.0 (versión utilizada durante el desarrollo)
- Git
- Base de datos PostgreSQL en Neon

#### 1. Clonar el repositorio

```
git clone https://github.com/Rami-Ana/neuro-task-manager.git
cd neuro-task-manager
```

#### 2. Configurar el backend
```
cd backend
npm ci
```

Crear un archivo .env a partir de .env.example y configurar las variables de entorno:
```
PORT=3000
CORS_ORIGIN=http://localhost:4200
DATABASE_URL="your-pooled-connection-string"
DIRECT_URL="your-direct-connection-string"
```

Generar Prisma Client:
`npx prisma generate`

Comprobar el estado de las migraciones:
`npx prisma migrate status`

Si existen migraciones pendientes que deban aplicarse a la base de datos configurada:
`npx prisma migrate deploy`

Arrancar el servidor en modo desarrollo:
`npm run dev`

Backend disponible en:
http://localhost:3000


#### 3. Configurar el frontend

Desde una segunda terminal, situada en la raíz del proyecto:

```
cd frontend
npm ci
npm start
```

Frontend disponible en:
http://localhost:4200


## Scripts disponibles
### Frontend
- npm start

- Arrancar el servidor de desarrollo

npm run build

- Compilar la aplicación

npm test

- Ejecutar las pruebas unitarias

```
backend/
├── coverage/
├── prisma/
├── src/
│   ├── config/
│   ├── generated/
│   ├── middlewares/
│   ├── routes/
│   ├── app.ts
│   └── server.ts
├── tests/                       
│   ├── unit/
│   │   └── auth-middleware.spec.ts
│   └── integration/
│       ├── health-routes.spec.ts
│       └── auth-routes.spec.ts
├── vitest.config.ts              
├── package.json
├── tsconfig.json
├── .env
└── .gitignore

frontend/
├── coverage/
├── src/
│   └── app/
│       ├── app.spec.ts
│       ├── core/
│       ├── app.spec.ts
│       ├── core/
│       │   ├── interceptors/
│       │   │   └── auth-interceptor.spec.ts
│       │   └── services/
│       │       ├── api.spec.ts
│       │       └── auth.spec.ts
│       └── features/
│           └── routines/
│               └── pages/
│                   └── routine-list-page/
│                       └── routine-list-page.spec.ts
├── .prettierrc              
├── package.json
├── angular.json
├── package-lock.json
├── package.json
├── tsconfig.app.json
├── tsconfig.json
├── .env
└── .gitignore
```
Para más información sobre la estrategia de pruebas,
consultar [Testing](docs/testing.md).

### Backend
- 
npm run dev

- Arrancar el servidor en modo desarrollo

npm run build

- Compilar TypeScript

npm start

- Ejecutar el backend compilado

npx prisma generate

- Generar Prisma Client

npx prisma validate

- Validar el esquema de Prisma

npx prisma migrate status

- Comprobar el estado de las migraciones


## API REST

### Endpoints de diagnóstico

#### Método GET
- `/api/health` Comprobar la disponibilidad del backend
- `/api/health/db` Comprobar la conexión con PostgreSQL mediante Prisma

Ambos endpoints están disponibles en local y producción.


## Despliegue

La aplicación dispone de despliegue automático desde GitHub.

- Frontend: Netlify
- Backend: Render
- Base de datos: Neon

### Backend — Render
- Root Directory: backend
- Node Version: 24.18.0
- Build Command: `npm install --include=dev && npx prisma generate && npm run build`
- Start Command: `npm start`
- Health Check Path: /api/health

Las credenciales de Neon y la configuración CORS se gestionan mediante variables de entorno.


### Frontend — Netlify
- Base Directory: frontend
- Node Version: 24.18.0
- Build Command: `npm run build`
- Publish Directory: frontend/dist/neuro-task-manager-frontend/browser (ruta relativa a la raíz del repositorio).

Se utiliza una regla de redirección SPA para permitir el acceso directo y la recarga de las rutas de Angular.


## Configuración de entornos
- Desarrollo: comunicación con el backend local.
- Producción: comunicación con el backend desplegado en Render.
- CORS: configurado mediante la variable de entorno CORS_ORIGIN.


## Seguridad
- Las credenciales privadas se gestionan mediante variables de entorno.
- El archivo .env está excluido del control de versiones.
- .env.example documenta las variables necesarias sin incluir credenciales reales.
- CORS se configura según el entorno.
- La autenticación y la autorización de usuarios se incorporarán mediante Firebase Authentication.


## Metodología de desarrollo
- Desarrollo incremental mediante historias de usuario.
- Organización de tareas mediante Kanban.
- Control de versiones con Git y GitHub.
- Ramas main, develop y feature/*.
- Desarrollo vertical de funcionalidades, desde la base de datos hasta la interfaz de usuario.


## Capturas de pantalla

Pendientes de incorporar conforme avance el desarrollo de las funcionalidades.


## Autoría

Desarrollado por Ana Ramíres Moreno como proyecto final de especialización en desarrollo frontend en IT Academy, 2026.

20-01-2027









## instalación, tecnologías, funcionalidades y capturas o demo.

## Stack


Frontend
- Angular
- Angular Material
- SCSS

Backend
- Node.js
- Express
- Typescript

Database
- PostgreSQL
- Prisma
- Neon

Comunication 
- API REST by HTTP/JSON

Authentication
- Firebase Authentication

## Architecture
frontend/
 └── src/
    ├── index.html
    ├── main.ts
    ├── styles.scss
    ├── environments/
    └── app/
        ├── core/ (Elementos globales de la aplicación)
        │   ├── guards/ (Controlar el acceso a determinadas rutas)
        │   ├── interceptors/ (	Intervenir en las peticiones HTTP)
        │   ├── layout/ (Estructura visual)
        │   │    ├── main-layout/ (componente organiza la estructura general.)
        │   │    ├── header/ (muestra la cabecera.)
        │   │    └── bottom-nav/ (Navegar entre secciones.)
        │   ├── services/ (Servicios transversales)
        │   └── models/ (compartidos entre funcionalidades)
        │        ├── user-model.ts
        │        ├── api-response-model.ts
        │        └── pagination-model.ts
        │
        ├── shared/ (Elementos visuales y utilidades reutilizables)
        │   ├── components/ (no saben nada de negocio)
        │   │   ├── confirm-dialog
        │   │   ├── toast
        │   │   ├── empty-state
        │   │   ├── loading-spinner
        │   │   └── tag-chip
        │   ├── pipes/
        │   └── utils/
        │
        └── features/ (Funcionalidades de negocio)
            ├── auth/
            │   ├── pages/ 
            │   ├── services/
            │   └── models/
            │
            ├── home/
            │   ├── pages/
            │   │    └── home-page/ (Representan una ruta)
            │   │         ├── home-page.ts
            │   │         ├── home-page.scss
            │   │         └── home-page.html
            │   │
            │   └── components/ (piezas viven dentro de pág)
            │        ├── header-summary
            │        ├── today-tasks-card
            │        ├── active-challenges-card
            │        ├── period-summary/
            │        ├── level-progress/
            │        └── badges-list/
            │
            ├── tasks/
            │   ├── pages/
            │   │    ├── task-list-page/
            │   │    │    ├── task-list-page.ts
            │   │    │    ├── task-list-page.scss
            │   │    │    └── task-list-page.html
            │   │    │    
            │   │    └── task-form-page/
            │   │    
            │   ├── components/
            │   │    ├── task-card/
            │   │    ├── task-filters/
            │   │    └── task-checklist/
            │   │    
            │   ├── services/
            │   └── models/
            │
            ├── challenges/
            │   ├── pages/
            │   │    ├── challenge-list-page/
            │   │    │    ├── challenge-list-page.ts
            │   │    │    ├── challenge-list-page.scss
            │   │    │    └── challenge-list-page.html
            │   │    │    
            │   │    └── challenge-form-page/
            │   │    
            │   ├── components/
            │   │    ├── challenge-card/
            │   │    └── challenge-filters/
            │   │    
            │   ├── services/
            │   └── models/
            │
            ├── calendar/
            │   ├── pages/
            │   │    └── calendar-page
            │   │         ├── calendar-page.ts
            │   │         ├── calendar-page.scss
            │   │         └── calendar-page.html
            │   │       
            │   ├── components/
            │   ├── services/
            │   └── models/
            │
            └── rewards/
                ├── pages/
                ├── components/
                ├── services/
                └── models/
            
Bakend/
├── prisma/
│   └── schema.prisma
├── prisma7.config.ts
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   │   ├── health-routes.ts
│   │   ├── auth-routes.ts
│   │   ├── tasks-routes.ts
│   │   └── challenges-routes.ts
│   ├── app.ts
│   └── server.ts
├── .env
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json