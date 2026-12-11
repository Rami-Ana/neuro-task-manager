# Neuro Task Manager

Gamified productivity app for tasks, challenges and personal growth.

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
frontend/neuro-task-manager-app/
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