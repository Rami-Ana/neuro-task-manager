# language: es

Característica: HU 1.1 - Sincronización de usuarios

  Escenario: Sincronizar un usuario por primera vez
    Dado que el usuario está autenticado en Firebase
    Y no existe un registro asociado a su UID en PostgreSQL
    Cuando solicita POST /api/auth/sync
    Entonces la API responde con código 200
    Y se crea un usuario utilizando el UID de Firebase como identificador
    Y devuelve los datos del perfil creado

  Escenario: Sincronizar un usuario existente
    Dado que el usuario está autenticado en Firebase
    Y existe un registro asociado a su UID en PostgreSQL
    Cuando solicita nuevamente POST /api/auth/sync
    Entonces la API responde con código 200
    Y devuelve el perfil existente
    Y no se crean registros duplicados

  Escenario: Conservar el perfil y las preferencias existentes
    Dado que el usuario tiene un perfil almacenado en PostgreSQL
    Y ha personalizado su nombre y sus preferencias
    Cuando solicita nuevamente la sincronización
    Entonces se conserva su nombre almacenado
    Y se conservan sus preferencias existentes

  Escenario: Crear un usuario con un nombre proporcionado
    Dado que el usuario está autenticado en Firebase
    Y no existe en PostgreSQL
    Cuando solicita POST /api/auth/sync con un displayName válido
    Entonces la API responde con código 200
    Y almacena el nombre sin espacios iniciales ni finales

  Escenario: Utilizar el nombre proporcionado por Firebase
    Dado que el usuario está autenticado en Firebase
    Y no existe en PostgreSQL
    Y Firebase proporciona un nombre válido
    Cuando solicita POST /api/auth/sync sin displayName
    Entonces la API responde con código 200
    Y utiliza el nombre proporcionado por Firebase

  Escenario: Crear un usuario sin nombre disponible
    Dado que el usuario está autenticado en Firebase
    Y no existe en PostgreSQL
    Y Firebase no proporciona un nombre válido
    Cuando solicita POST /api/auth/sync sin displayName
    Entonces la API responde con código 200
    Y asigna Usuario como nombre predeterminado

  Esquema del escenario: Rechazar un nombre inválido
    Dado que el usuario está autenticado en Firebase
    Cuando solicita POST /api/auth/sync con un nombre <tipo>
    Entonces la API responde con código 400
    Y devuelve INVALID_INPUT

    Ejemplos:
      | tipo                              |
      | vacío                             |
      | compuesto únicamente por espacios |
      | superior a 50 caracteres          |
      | de tipo numérico                  |
      | con valor null                    |

  Escenario: Rechazar un identificador proporcionado por el cliente
    Dado que el usuario está autenticado en Firebase
    Cuando solicita POST /api/auth/sync incluyendo un identificador en el cuerpo de la petición
    Entonces la API responde con código 400
    Y devuelve INVALID_INPUT

  Escenario: Solicitar la sincronización sin token
    Dado que el usuario no proporciona un token
    Cuando solicita POST /api/auth/sync
    Entonces la API responde con código 401
    Y devuelve AUTH_REQUIRED

  Escenario: Solicitar la sincronización con un token inválido
    Dado que Firebase rechaza el token de autenticación
    Cuando el usuario solicita POST /api/auth/sync
    Entonces la API responde con código 401
    Y devuelve INVALID_TOKEN

  Escenario: Error durante la sincronización
    Dado que el usuario está autenticado en Firebase
    Y PostgreSQL no está disponible
    Cuando solicita POST /api/auth/sync
    Entonces la API responde con código 500
    Y devuelve USER_SYNC_FAILED
    Y permite volver a intentar la sincronización posteriormente

  Escenario: Sincronizar un usuario mediante operaciones concurrentes
    Dado que no existe un registro asociado al UID del usuario en PostgreSQL
    Cuando se ejecutan tres operaciones de sincronización simultáneas para el mismo UID
    Entonces todas las operaciones devuelven el mismo usuario
    Y únicamente existe un registro asociado a dicho UID en PostgreSQL
