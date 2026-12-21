# language: es

Característica: HU 1.0 - Preparar autenticación y modelo User

  Escenario: Ampliar el modelo de usuario
    Dado que existe el esquema inicial de PostgreSQL
    Cuando se aplica la migración del modelo User
    Entonces el identificador de usuario es una clave primaria
    Y existen los campos displayName, showRecurringInCalendar, createdAt y updatedAt

  Escenario: Acceder a una ruta protegida con un token válido
    Dado que Firebase devuelve un token válido
    Cuando el usuario solicita GET /api/auth/me
    Entonces la API responde con código 200
    Y devuelve el UID del usuario autenticado

  Escenario: Acceder a una ruta protegida sin token
    Dado que el usuario no proporciona un token
    Cuando solicita GET /api/auth/me
    Entonces la API responde con código 401
    Y devuelve AUTH_REQUIRED

  Escenario: Acceder a una ruta protegida con un token inválido
    Dado que Firebase rechaza el token de autenticación
    Cuando el usuario solicita GET /api/auth/me
    Entonces la API responde con código 401
    Y devuelve INVALID_TOKEN

  Escenario: Acceder con un token caducado
    Dado que Firebase indica que el token ha caducado
    Cuando el usuario solicita GET /api/auth/me
    Entonces la API responde con código 401
    Y devuelve TOKEN_EXPIRED

  Escenario: Acceder con una sesión revocada
    Dado que Firebase indica que el token ha sido revocado
    Cuando el usuario solicita GET /api/auth/me
    Entonces la API responde con código 401
    Y no permite acceder al recurso protegido

  Escenario: Error interno del servicio de autenticación
    Dado que se produce un error interno al verificar el token
    Cuando el usuario solicita GET /api/auth/me
    Entonces la API responde con código 500
    Y devuelve AUTH_INTERNAL_ERROR

  Escenario: Obtener el token desde Angular
    Dado que existe un usuario autenticado
    Cuando el servicio Auth solicita el token
    Entonces devuelve el token de ID del usuario

  Escenario: Obtener el token sin una sesión activa
    Dado que no existe un usuario autenticado
    Cuando el servicio Auth solicita el token
    Entonces devuelve null