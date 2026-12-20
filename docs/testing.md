# Neuro Task Manager — Testing

## 1. Herramientas

- Vitest: pruebas automatizadas del frontend.
- jsdom: simulación del entorno del navegador.
- Angular TestBed: pruebas de componentes y servicios.
- HttpTestingController: simulación de peticiones HTTP.
- Prettier: formato uniforme del código.
- ESLint: incorporación aplazada.

## 2. Convenciones

- Los archivos de pruebas utilizarán la extensión `.spec.ts`.
- Se ubicarán junto al archivo que se está comprobando.
- Los nombres de las pruebas se escribirán en inglés.
- Se utilizarán mocks para evitar depender de servicios externos en pruebas unitarias.
- No se utilizarán credenciales ni datos personales reales en las pruebas automatizadas.

## 3. Estrategia

### Frontend

Pruebas unitarias de componentes, servicios, formularios, interceptores, validaciones y lógica de negocio.

### Backend

Durante la Épica 0 se han comprobado manualmente los endpoints mediante curl. Las pruebas automatizadas del backend se incorporarán conforme se desarrollen las funcionalidades de negocio.

### Integración

Comprobación de la comunicación entre Angular, Express, Firebase Authentication y PostgreSQL.

Las herramientas adicionales de testing y las pruebas E2E se valorarán posteriormente, según las necesidades del proyecto.

## 4. Ejecución

Desde la carpeta frontend:

`npm test`

Ejecutar todas las pruebas una sola vez:

`npm test -- --watch=false`

## 5. Resultados de la Épica 0

Fecha: 20/12/2026.

- Framework: Vitest 5.1.2.
- Archivos de testing: 5/5 superados.
- Tests: 10/10 superados.
- Duración registrada: 1,14 segundos.

Pruebas manuales:

- Conexión con Express: 200 OK.
- Conexión con PostgreSQL: 200 OK en local y Render.
- Inicio y cierre de sesión con Google: correcto en local.
- Endpoint protegido sin token: 401 Unauthorized.
- Endpoint protegido con token falso: 401 Unauthorized.
- Endpoint protegido con token válido: 200 OK e identidad verificada.

Pendientes: pruebas de autenticación en producción, pruebas específicas de registro con correo y contraseña, aislamiento completo del servicio Auth en tests unitarios y pruebas automatizadas de las futuras reglas de negocio.

## 6. Registro de pruebas

Las evidencias se documentarán mediante resultados de terminal, registros de ejecución y, cuando sea útil, capturas de pantalla en las historias de usuario correspondientes de Trello.

Se ejecutarán las pruebas existentes antes de cerrar cada historia de usuario que modifique código.