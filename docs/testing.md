# Neuro Task Manager — Testing

## 1. Herramientas

### Framework de testing

- Vitest 5: pruebas automatizadas de frontend y backend.

### Frontend

- jsdom: simulación del entorno del navegador.
- Angular TestBed: pruebas de componentes y servicios.
- HttpTestingController: simulación de peticiones HTTP.

### Backend

- Supertest: pruebas de integración HTTP con Express.
- Vitest: pruebas unitarias de middlewares, servicios y lógica de negocio.
- Prisma Client: pruebas de persistencia real.
- PostgreSQL (Neon): base de datos independiente para las pruebas de persistencia.

### Cobertura de código

- Coverage V8: medición de cobertura en frontend y backend.

### Documentación y validación

- Gherkin: descripción de escenarios funcionales.
- curl: validación manual de endpoints HTTP.
- Git: control de versiones y trazabilidad de las pruebas.
- Trello: registro de criterios de aceptación y evidencias de testing.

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
- En backend, las pruebas se organizarán en `tests/unit/`, `tests/integration/` y `tests/persistence/`.
- Los archivos auxiliares de configuración de testing se ubicarán en `tests/setup/`.
- Las pruebas de persistencia utilizarán la extensión `.persistence.spec.ts` para distinguirlas de las pruebas unitarias.
- Los nombres de las pruebas se escribirán en inglés.
- Los escenarios Gherkin se documentarán en español mediante archivos `.feature` dentro de `docs/scenarios/`.
- Se utilizarán mocks para evitar depender de servicios externos en pruebas aisladas.
- No se utilizarán datos personales reales en las pruebas automatizadas.
- Las credenciales necesarias para las pruebas de persistencia se gestionarán mediante archivos privados de entorno.
- Los archivos de pruebas se versionarán en Git.
- Los informes generados de cobertura y archivos de configuración privada no se subirán al repositorio.

## 3. Estrategia

### Frontend

Pruebas unitarias de componentes, servicios, formularios, interceptores, validaciones y lógica de negocio.

Se utiliza Angular TestBed para configurar dependencias y sustituir servicios externos. La configuración de Firebase Auth utiliza InjectionToken para permitir su simulación durante las pruebas.

### Backend

Pruebas unitarias de middlewares, servicios y reglas de negocio.

Pruebas de integración HTTP mediante Supertest sobre la aplicación Express, sin necesidad de ejecutar manualmente el servidor de desarrollo.

Los servicios externos de Firebase y Prisma se simulan mediante mocks en las pruebas unitarias y de integración HTTP.

### Integración con servicios reales

Validación de la comunicación entre Angular, Express, Firebase Authentication y PostgreSQL.

Las pruebas automatizadas de integración HTTP utilizan dependencias externas simuladas y se complementan con validaciones manuales y pruebas de persistencia real.

La validación completa del flujo de autenticación y sincronización desde la interfaz de usuario se realizará progresivamente durante la implementación de las funcionalidades correspondientes.

### Pruebas de persistencia real

Incorporadas durante la HU 1.1 — Sincronización de usuarios.

Se utiliza Prisma Client para ejecutar operaciones reales sobre PostgreSQL en un proyecto independiente de Neon, aislado de desarrollo y producción.

Las pruebas permiten verificar comportamientos que no pueden garantizarse únicamente mediante mocks:

- Creación y almacenamiento de registros.
- Restricciones de unicidad de la base de datos.
- Idempotencia de las operaciones.
- Conservación de los datos existentes.
- Comportamiento ante operaciones concurrentes.

Cada prueba genera identificadores ficticios únicos mediante `randomUUID()`.

Los registros creados se eliminan mediante `afterEach()`, utilizando exclusivamente los identificadores generados durante las pruebas.

La conexión de Prisma se cierra mediante `afterAll()`.

Las pruebas E2E se valorarán posteriormente.

## 4. Entornos

| Entorno | Configuración |
|---|---|
| Desarrollo | Backend local conectado a la base de datos de desarrollo de Neon |
| Producción | Backend desplegado en Render conectado a la base de datos de producción de Neon |
| Testing aislado | Servicios externos simulados mediante mocks y datos ficticios |
| Testing de persistencia | Proyecto independiente de Neon con PostgreSQL real |

### Entorno de persistencia

Se ha creado un proyecto independiente en Neon denominado `Neuro Task Manager Test`, con una base de datos denominada `neuro-task-manager-test`.

Esta separación permite ejecutar pruebas automatizadas de persistencia sin utilizar las bases de datos de desarrollo y producción.

### Configuración

Las conexiones se gestionan mediante el archivo privado `backend/.env.test`:

```dotenv
DATABASE_URL="URL_CON_POOLER_TEST"
DIRECT_URL="URL_SIN_POOLER_TEST"
```

- `DATABASE_URL`: conexión pooled utilizada por Prisma Client.
- `DIRECT_URL`: conexión directa utilizada para aplicar migraciones.

El archivo `.env.test` está excluido del control de versiones mediante `.gitignore`.

### Medidas de seguridad

- Proyecto de Neon independiente.
- Validación del nombre de la base de datos.
- Validación de los hosts autorizados para testing.
- Comprobación de las variables de entorno antes de ejecutar pruebas o migraciones.
- Interrupción de la ejecución si la configuración no coincide con el entorno autorizado.
- Generación de identificadores ficticios únicos.
- Eliminación selectiva de los registros creados durante las pruebas.
- Exclusión de las credenciales privadas del repositorio.

La validación de las conexiones se centraliza en `backend/tests/setup/test-database.ts`.

Si se modifica el proyecto de Neon destinado a testing, deberán actualizarse los hosts autorizados en este archivo.

Las pruebas automatizadas no deben modificar datos de desarrollo ni de producción.

## 5. Ejecución

### Frontend

Desde `frontend/`:

| Comando | Descripción |
|---|---|
| `npm test` | Ejecución en modo interactivo |
| `npm test -- --watch=false` | Ejecución única |
| `npm run test:coverage` | Generación del informe de cobertura |
| `npm run build` | Compilación de la aplicación |

La configuración del testing de Angular se encuentra en `frontend/angular.json`.

### Backend

Desde `backend/`:

| Comando | Descripción |
|---|---|
| `npm test` | Ejecución de pruebas unitarias e integración HTTP |
| `npm run test:watch` | Ejecución en modo interactivo |
| `npm run test:coverage` | Generación del informe de cobertura |
| `npm run test:persistence` | Ejecución de pruebas de persistencia real |
| `npm run db:migrate:test` | Aplicación de migraciones al entorno de testing |
| `npm run build` | Compilación de TypeScript |

### Configuración de Vitest en backend

| Archivo | Responsabilidad |
|---|---|
| `vitest.config.ts` | Configuración de pruebas unitarias e integración HTTP |
| `vitest.persistence.config.ts` | Configuración independiente de pruebas de persistencia |
| `tests/setup/test-database.ts` | Carga y validación del entorno de testing |
| `tests/setup/persistence-setup.ts` | Inicialización del entorno antes de ejecutar las pruebas |
| `tests/setup/migrate-test-database.ts` | Ejecución de migraciones previa validación de la conexión |

Las pruebas de persistencia quedan excluidas de la ejecución habitual de `npm test` y del informe de cobertura habitual del backend.

De esta forma, las pruebas unitarias y de integración HTTP pueden ejecutarse sin depender de una conexión real con Firebase o PostgreSQL.

### Preparación del entorno de persistencia

Desde `backend/`:

1. Configurar el archivo privado `.env.test` con las conexiones autorizadas.
2. Generar Prisma Client.
3. Aplicar las migraciones a la base de datos de testing.
4. Ejecutar las pruebas de persistencia.

```bash
npx prisma generate
npm run db:migrate:test
npm run test:persistence
```

La generación de Prisma Client requiere disponer de la configuración de Prisma y de las variables de entorno necesarias para cargarla.

El comando `npm run db:migrate:test` valida las conexiones antes de aplicar las migraciones.

### Validación completa del backend

```bash
npm test && npm run test:persistence && npm run build
```

### Informes de cobertura

Los informes HTML de cobertura se generan dentro del directorio `coverage/` de cada proyecto y quedan excluidos del control de versiones.

La cobertura de frontend y backend se mide de forma independiente.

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

Durante esta validación, el middleware de autenticación alcanzó el 100 % de cobertura de líneas y el 94,44 % de ramas.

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

Los escenarios automatizados de esta fase utilizan datos ficticios y dependencias simuladas. No sustituyen la validación real de Firebase ni las pruebas de persistencia.

## 8. Resultados de la HU 1.1 — Sincronización de usuarios

Fecha: 21/12/2026.

Rama: `feature/hu-1-1-auth-sync`.

### Objetivo

Validar la sincronización idempotente de usuarios entre Firebase Authentication y PostgreSQL mediante el endpoint protegido `POST /api/auth/sync`.

La sincronización debe permitir crear o recuperar el perfil del usuario autenticado, evitar registros duplicados y conservar los datos existentes.

### Resultados de las pruebas automatizadas

| Archivo | Tipo de prueba | Tests superados |
|---|---|---:|
| auth-middleware.spec.ts | Unitaria | 4/4 |
| user-service.spec.ts | Unitaria | 4/4 |
| health-routes.spec.ts | Integración HTTP | 3/3 |
| auth-routes.spec.ts | Integración HTTP | 23/23 |
| user-service.persistence.spec.ts | Persistencia real | 4/4 |
| **Total backend** | | **38/38** |

- Archivos de pruebas: 5/5 superados.
- Pruebas unitarias: 8/8 superadas.
- Pruebas de integración HTTP: 26/26 superadas.
- Pruebas de persistencia real: 4/4 superadas.
- Pruebas fallidas en la validación final: 0.
- Compilación del backend: correcta.

### Evolución de las pruebas del backend

| Tipo de prueba | Setup de testing | HU 1.1 | Incremento |
|---|---:|---:|---:|
| Unitarias | 3 | 8 | +5 |
| Integración HTTP | 13 | 26 | +13 |
| Persistencia real | 0 | 4 | +4 |
| **Total** | **16** | **38** | **+22** |

Se han incorporado 22 nuevas pruebas automatizadas al backend.

El frontend mantiene como referencia los 14 tests superados durante el setup de testing. No se ha modificado su código durante esta historia de usuario ni se han vuelto a ejecutar sus pruebas en esta validación.

### Escenarios validados

#### Middleware de autenticación

- Obtención del UID desde el token verificado.
- Obtención del nombre del usuario desde Firebase.
- Gestión de tokens sin nombre asociado.
- Conservación del comportamiento de autenticación existente.

#### Servicio de sincronización

- Creación o recuperación del usuario mediante Prisma.
- Utilización del UID de Firebase como identificador único.
- Conservación de los datos existentes.
- Propagación de errores inesperados.
- Reintento ante conflictos de unicidad.

#### Integración HTTP

- Sincronización de usuarios autenticados.
- Validación del nombre recibido.
- Normalización del nombre mediante eliminación de espacios iniciales y finales.
- Rechazo de nombres vacíos, demasiado largos o con tipos de datos incorrectos.
- Utilización del nombre de Firebase cuando no se proporciona uno.
- Utilización de un nombre predeterminado cuando no existe un nombre válido.
- Rechazo de identificadores de usuario proporcionados en el cuerpo de la petición.
- Rechazo de peticiones sin autenticación o con tokens inválidos.
- Conservación del perfil y las preferencias existentes.
- Respuesta de error recuperable ante fallos de persistencia.

#### Persistencia real

| Escenario | Resultado |
|---|---|
| Creación y recuperación de un usuario almacenado en PostgreSQL | Superado |
| Sincronización repetida sin duplicación de registros | Superado |
| Conservación del perfil y las preferencias existentes | Superado |
| Sincronización concurrente sin duplicación de usuarios | Superado |

### Incidencia detectada: sincronización concurrente

Durante las pruebas de persistencia real se detectó un conflicto de unicidad al ejecutar varias operaciones de sincronización simultáneas para un mismo UID.

Prisma devolvió el error `P2002`, correspondiente a una restricción de unicidad.

Aunque la sincronización secuencial funcionaba correctamente mediante `upsert()`, las operaciones concurrentes podían provocar un conflicto durante la creación del registro.

Este comportamiento no había sido detectado mediante las pruebas con mocks.

#### Solución aplicada

Se incorporó un mecanismo de reintento controlado en `backend/src/services/user-service.ts`:

- Captura específica del error `P2002`.
- Reintento de la operación `upsert()` una única vez.
- Conservación de los datos existentes mediante `update: {}`.
- Propagación de los demás errores.

Se añadió una prueba unitaria específica para verificar el comportamiento del reintento.

#### Resultado

Las cuatro pruebas de persistencia se superaron tras aplicar la corrección, incluyendo la ejecución concurrente de tres operaciones de sincronización para un mismo UID.

Se comprobó que únicamente existía un registro en PostgreSQL y que las tres operaciones devolvían el mismo usuario.

La incidencia demuestra la importancia de complementar las pruebas unitarias y de integración HTTP con pruebas sobre una base de datos real.

### Migraciones aplicadas al entorno de testing

- `20261211141015_init`
- `20261221114933_expand_user_model`

Ambas migraciones se aplicaron correctamente al proyecto independiente de Neon destinado a testing.

### Validación final

Comando ejecutado desde `backend/`:

```bash
npm test && npm run test:persistence && npm run build
```

Resultados:

- Pruebas unitarias e integración HTTP: 34/34 superadas.
- Pruebas de persistencia real: 4/4 superadas.
- Total backend: 38/38 superadas.
- Compilación TypeScript: correcta.

Durante las pruebas de integración HTTP pueden aparecer mensajes de error en consola correspondientes a escenarios de fallo simulados intencionadamente. Estos mensajes forman parte de la validación del tratamiento de errores y no representan pruebas fallidas cuando las aserciones se superan correctamente.

### Cobertura de código

Los porcentajes registrados durante el setup de testing se mantienen como referencia histórica.

La cobertura correspondiente a la HU 1.1 está pendiente de una nueva medición.

### Commits asociados

| Commit | Descripción |
|---|---|
| `2fb24c1` | feat(auth): expose Firebase display name in auth middleware |
| `e3a41d2` | feat(users): add user synchronization service with Prisma |
| `cf703e7` | feat(auth): add protected user synchronization endpoint |
| `bbce53e` | fix(users): handle concurrent user synchronization |
| `fa0f19c` | test(users): add isolated Neon persistence tests |

### Estado de validación

| Validación                                | Estado    |
|-------------------------------------------|-----------|
| Pruebas unitarias                         | Superadas |
| Pruebas de integración HTTP               | Superadas |
| Pruebas de persistencia real              | Superadas |
| Compilación del backend                   | Correcta  |
| Cobertura actualizada                     | Pendiente |
| Escenarios Gherkin de la HU 1.1           | Hecho     |
| Validación del flujo completo frontend    | Pendiente |
| Integración mediante Pull Request         | Pendiente |

## 9. Registro de pruebas y trazabilidad

Cada historia de usuario tendrá:

- Criterios de aceptación.
- Resumen de las validaciones realizadas.
- Escenarios Gherkin cuando corresponda.
- Pruebas automatizadas asociadas.
- Evidencias detalladas en la columna TESTING de Trello.

Se conservarán los resultados de ejecución y las referencias a los commits correspondientes.

Los escenarios Gherkin se almacenarán en `docs/scenarios/`.

Escenarios documentados:

- HU 1.0: `docs/scenarios/hu-1-0.feature`.
- HU 1.1: `docs/scenarios/hu-1-1.feature`.


## 10. Criterios de calidad

Antes de cerrar una historia de usuario que modifique código:

- Ejecutar las pruebas relevantes.
- Verificar que no existen regresiones.
- Comprobar la compilación.
- Añadir pruebas de las nuevas reglas de negocio.
- Revisar la cobertura.
- Registrar las evidencias.
- Revisar los criterios de aceptación.
- Versionar los cambios y realizar la Pull Request.

Se priorizarán los escenarios de éxito, error, autenticación, propiedad de datos, validaciones, CRUD, estados y filtros.

Las pruebas que requieran operaciones reales sobre PostgreSQL deberán utilizar exclusivamente el entorno independiente de persistencia.

Los cambios se integrarán mediante Pull Request desde la rama de la historia de usuario hacia `develop`.

## 11. Pendientes

### Testing y documentación

- Actualizar la medición de cobertura tras la HU 1.1.
- Registrar las evidencias finales de la HU 1.1 en Trello.
- Incorporar pruebas de las funcionalidades de negocio de forma incremental.
- Valorar la incorporación de pruebas E2E.

### Autenticación

- Integrar la sincronización de usuarios en el flujo de autenticación del frontend.
- Probar registro, login y cierre de sesión mediante los formularios definitivos.
- Validar la integración real de autenticación tras el refactor del servicio Auth.
- Verificar la autenticación en producción.

### Mejoras técnicas

- Valorar el uso de `Promise.allSettled()` en las pruebas de concurrencia para garantizar que todas las operaciones finalizan antes de ejecutar la limpieza de registros, incluso cuando alguna falla.
- Revisar la incorporación de ESLint en función de las necesidades y disponibilidad del proyecto.

---

Última actualización: 21/12/2026.