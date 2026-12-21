# Neuro Task Manager — Testing

## 1. Herramientas

### Framework de testing

- Vitest 5.1.2: pruebas automatizadas de frontend y backend.

### Frontend

- jsdom: simulación del entorno del navegador.
- Angular TestBed: pruebas de componentes y servicios.
- HttpTestingController: simulación de peticiones HTTP.

### Backend

- Supertest: pruebas de integración HTTP con Express.
- Vitest: pruebas unitarias de middlewares, servicios y lógica de negocio.

### Cobertura de código

- Coverage V8: medición de cobertura en frontend y backend.

### Documentación y validación

- Gherkin: descripción de escenarios funcionales.
- curl: validación manual de endpoints HTTP.
- Git: control de versiones y trazabilidad de las pruebas.

### Calidad de código

- Prettier: formato uniforme del código.
- ESLint: incorporación aplazada.

### Herramientas no incorporadas

- Jest: se utiliza Vitest como alternativa.
- Cucumber: Gherkin se utiliza únicamente como documentación.
- Testing E2E: se valorará posteriormente.

## 2. Convenciones

- Los archivos de pruebas utilizarán la extensión `.spec.ts`.
- En frontend, las pruebas se ubicarán junto al componente, servicio o archivo correspondiente.
- En backend, las pruebas se organizarán en `tests/unit/` y `tests/integration/`.
- Los nombres de las pruebas se escribirán en inglés.
- Los escenarios Gherkin se documentarán en español mediante archivos `.feature` dentro de `docs/scenarios/`.
- Se utilizarán mocks para evitar depender de servicios externos en pruebas aisladas.
- No se utilizarán credenciales ni datos personales reales en las pruebas automatizadas.
- Los archivos de pruebas se versionarán en Git.
- Los informes generados de cobertura y archivos de configuración privada no se subirán al repositorio.

## 3. Estrategia

### Frontend

Pruebas unitarias de componentes, servicios, formularios, interceptores, validaciones y lógica de negocio.

Se utiliza Angular TestBed para configurar dependencias y sustituir servicios externos. La configuración de Firebase Auth utiliza InjectionToken para permitir su simulación durante las pruebas.

### Backend

Pruebas unitarias de middlewares, servicios y reglas de negocio.

Pruebas de integración HTTP mediante Supertest sobre la aplicación Express, sin necesidad de ejecutar manualmente el servidor de desarrollo.

Los servicios externos de Firebase y Prisma se simulan mediante mocks en las pruebas iniciales.

### Integración con servicios reales

Validación de la comunicación entre Angular, Express, Firebase Authentication y PostgreSQL.

Las pruebas automatizadas actuales de integración HTTP utilizan dependencias externas simuladas.

Las pruebas de persistencia real deberán utilizar un entorno de testing aislado de desarrollo y producción. Se incorporarán durante la implementación de la sincronización de usuarios y las posteriores funcionalidades de negocio.

Las pruebas E2E se valorarán posteriormente.

## 4. Entornos

- Desarrollo: backend local conectado a la rama development de Neon.
- Producción: backend desplegado en Render conectado a la rama production de Neon.
- Testing aislado inicial: servicios externos simulados y datos ficticios.
- Testing de persistencia: entorno específico pendiente de preparar antes de ejecutar pruebas con datos almacenados.

Las pruebas automatizadas no deben modificar datos de producción.

## 5. Ejecución

### Frontend

Desde `frontend/`:

- Modo interactivo: `npm test`
- Ejecución única: `npm test -- --watch=false`
- Cobertura: `npm run test:coverage`
- Compilación: `npm run build`

### Backend

Desde `backend/`:

- Ejecución única: `npm test`
- Modo interactivo: `npm run test:watch`
- Cobertura: `npm run test:coverage`
- Compilación: `npm run build`

La configuración de Vitest del backend se encuentra en `backend/vitest.config.ts`.

La configuración del testing de Angular se encuentra en `frontend/angular.json`.

Tras ejecutar la cobertura, se genera un informe HTML en `coverage/index.html` dentro de cada proyecto.

## 6. Resultados de la Épica 0

Fecha: 20/12/2026.

- Framework: Vitest 5.1.2.
- Archivos de testing: 5/5 superados.
- Tests frontend: 10/10 superados.
- Duración registrada: 1,14 segundos.

### Validaciones manuales

- Conexión con Express: 200 OK.
- Conexión con PostgreSQL: 200 OK en local y Render.
- Inicio y cierre de sesión con Google: correcto en local.
- Endpoint protegido sin token: 401 Unauthorized.
- Endpoint protegido con token falso: 401 Unauthorized.
- Endpoint protegido con token válido: 200 OK e identidad verificada.

## 7. Resultados de la Épica 1 — Setup de testing

Fecha: 21/12/2026.

| Archivo | Entorno | Tests superados |
|---|---|---:|
| app.spec.ts | Frontend | 2/2 |
| api.spec.ts | Frontend | 3/3 |
| auth.spec.ts | Frontend | 5/5 |
| auth-interceptor.spec.ts | Frontend | 3/3 |
| routine-list-page.spec.ts | Frontend | 1/1 |
| health-routes.spec.ts | Backend | 3/3 |
| auth-routes.spec.ts | Backend | 10/10 |
| auth-middleware.spec.ts | Backend | 3/3 |
| **Total** | **Frontend y backend** | **30/30** |

- Archivos de pruebas: 8/8 superados.
- Pruebas frontend: 14/14 superadas.
- Pruebas backend: 16/16 superadas.
- Pruebas fallidas: 0.

### Cobertura de código

| Métrica | Frontend | Backend |
|---|---:|---:|
| Statements | 44,04 % | 74,07 % |
| Branches | 94,73 % | 69,23 % |
| Functions | 32,14 % | 80,00 % |
| Lines | 37,31 % | 74,07 % |

La cobertura se mide de forma independiente para frontend y backend.

En frontend se incluyen los archivos TypeScript del código fuente, incluso aquellos que todavía no tienen pruebas. En backend se incluye el código fuente, excluyendo el cliente generado de Prisma.

El middleware de autenticación alcanza el 100 % de cobertura de líneas y el 94,44 % de ramas.

El objetivo académico es mantener una cobertura superior al 20 %, priorizando las reglas de negocio y los comportamientos relevantes. No se calcula la cobertura global del proyecto mediante la media simple de ambos porcentajes.

### Escenarios validados

- Obtención del token de autenticación.
- Actualización del estado de autenticación.
- Interceptor HTTP.
- Token válido, ausente, vacío, inválido y caducado.
- Sesión revocada y usuario deshabilitado o inexistente.
- Errores internos de autenticación.
- Disponibilidad del backend.
- Conexión satisfactoria y fallida a PostgreSQL mediante simulación.
- Control de acceso a rutas protegidas.

Los escenarios automatizados utilizan datos ficticios y dependencias simuladas. No sustituyen la validación real de Firebase ni las pruebas de persistencia.

## 8. Registro de pruebas y trazabilidad

Cada historia de usuario tendrá:

- Criterios de aceptación.
- Resumen de las validaciones realizadas.
- Escenarios Gherkin cuando corresponda.
- Pruebas automatizadas asociadas.
- Evidencias detalladas en la columna TESTING de Trello.

Se conservarán los resultados de ejecución y las referencias a los commits correspondientes.

Los escenarios de la HU 1.0 se encuentran en `docs/scenarios/hu-1-0.feature`.

## 9. Criterios de calidad

Antes de cerrar una historia de usuario que modifique código:

- Ejecutar las pruebas relevantes.
- Verificar que no existen regresiones.
- Comprobar la compilación.
- Añadir pruebas de las nuevas reglas de negocio.
- Revisar la cobertura.
- Registrar las evidencias.
- Versionar los cambios y realizar la Pull Request.

Se priorizarán los escenarios de éxito, error, autenticación, propiedad de datos, validaciones, CRUD, estados y filtros.

## 10. Pendientes

- Preparar un entorno aislado para las pruebas de persistencia.
- Incorporar pruebas de sincronización de usuarios con PostgreSQL.
- Probar registro, login y cierre de sesión mediante los formularios definitivos.
- Validar la integración real de autenticación tras el refactor del servicio Auth.
- Verificar la autenticación en producción.
- Incorporar pruebas de las funcionalidades de negocio de forma incremental.