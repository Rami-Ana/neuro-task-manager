# Neuro Task Manager — Modelo de datos y reglas de negocio

**HU 0.13 · Épica 0 · revisión documental V2 · 22/12/2026**  
Rama documental: por decidir (no se modifica el repositorio).  
Tecnologías: PostgreSQL (Neon), Prisma, Express, Firebase Auth y Angular.

Documento de diseño lógico consolidado. No representa tablas ya migradas ni funcionalidades ya implementadas. Las decisiones más recientes de alcance de Ana prevalecen sobre las versiones anteriores del briefing y los mockups orientativos.

## 1. Objetivo y alcance

El modelo soporta una cuenta personal por usuario, tareas simples y con checklist, rutinas recurrentes y acumulativas, retos manuales o sugeridos por IA y una agenda que reúne actividades fechadas. Se planifica de forma flexible, sin XP, rachas ni penalizaciones gamificadas.

- **MVP:** User, Tag, Task, ChecklistItem, Routine, RoutineRule, RoutineOccurrence, RoutineLog y Challenge.
- **Bonus de alta prioridad:** Event (diseñado, no implementar ni migrar hasta completar el MVP y confirmar disponibilidad).
- **Sin tabla propia:** Calendar, Home y Progress; son vistas o agregados calculados a partir de datos originales. Tampoco se requiere RoutineWeekday, al guardar el patrón semanal como array validado.
- Fuera del MVP: pausa/reactivación de rutinas, intervalos, múltiples perfiles, administración, recompensas, eventos recurrentes, avisos y planificación avanzada de retos.
- La aceptación académica del calendario integrado como cuarta funcionalidad sigue pendiente de confirmación de la mentora.

## 2. Diagrama entidad-relación

![DER lógico de Neuro Task Manager V2](./DER-Neuro-Task-Manager-V2.svg)

### Fuente editable (Mermaid)

```mermaid
erDiagram
  USER {
    String id PK
    String displayName
    Boolean showRecurringInCalendar
    DateTime createdAt
    DateTime updatedAt
  }
  TAG {
    String id PK
    String userId FK
    String name
    String normalizedName
    String color "opcional"
    DateTime createdAt
  }
  TASK {
    String id PK
    String userId FK
    String tagId FK "opcional"
    String title
    String notes "opcional"
    TaskType type
    Date dueDate "opcional"
    String dueTime "opcional"
    DateTime completedAt "opcional"
    DateTime archivedAt "opcional"
    DateTime createdAt
    DateTime updatedAt
  }
  CHECKLIST_ITEM {
    String id PK
    String taskId FK
    String title
    Boolean isDone
    Int position
  }
  ROUTINE {
    String id PK
    String userId FK
    String tagId FK "opcional"
    String title
    String icon "opcional"
    RoutineType type
    RoutineUnit unit "opcional"
    RoutinePeriod period "opcional"
    Int quickStep "opcional"
    Date startedOn
    DateTime archivedAt "opcional"
    Date archivedOn "opcional"
    DateTime createdAt
    DateTime updatedAt
  }
  ROUTINE_RULE {
    String id PK
    String routineId FK
    Date validFrom
    Date validUntil "opcional"
    Int[] weekdays
    Int targetAmount "opcional"
  }
  ROUTINE_OCCURRENCE {
    String id PK
    String routineId FK
    String ruleId FK
    Date originalDate
    Date plannedDate
    OccurrenceState state
    DateTime completedAt "opcional"
  }
  ROUTINE_LOG {
    String id PK
    String routineId FK
    Date localDate
    Int amount
    String requestId
    DateTime createdAt
    DateTime undoneAt "opcional"
  }
  CHALLENGE {
    String id PK
    String userId FK
    String tagId FK "opcional"
    String title
    String description "opcional"
    ChallengeSource source
    Int durationMinutes "opcional"
    Date dueDate "opcional"
    DateTime completedAt "opcional"
    DateTime archivedAt "opcional"
    DateTime createdAt
    DateTime updatedAt
  }
  USER ||--o{ TAG : "posee"
  USER ||--o{ TASK : "posee"
  USER ||--o{ ROUTINE : "posee"
  USER ||--o{ CHALLENGE : "posee"
  TAG o|--o{ TASK : "clasifica"
  TAG o|--o{ ROUTINE : "clasifica"
  TAG o|--o{ CHALLENGE : "clasifica"
  TASK ||--o{ CHECKLIST_ITEM : "contiene"
  ROUTINE ||--|{ ROUTINE_RULE : "versiona"
  ROUTINE ||--o{ ROUTINE_OCCURRENCE : "registra"
  ROUTINE_RULE ||--o{ ROUTINE_OCCURRENCE : "origina"
  ROUTINE ||--o{ ROUTINE_LOG : "acumula"
```

### Lectura y cardinalidades

**PK**: clave primaria (identificador único). **FK**: clave foránea (referencia a otra entidad). **UQ**: restricción única. **?**: valor nullable. Las entidades tienen relaciones obligatorias u opcionales, según el extremo.

Los tipos del diagrama son lógicos, no una copia literal del esquema Prisma. `Date` significa fecha civil (PostgreSQL DATE); `DateTime`, instante registrado en UTC; `Int[]`, array de enteros. Los enums se definen en la sección 4.

| Relación | Cardinalidad | Interpretación |
|---|---|---|
| User — Tag | 1 : 0..N | Una etiqueta tiene un propietario; cada usuario puede tener varias. |
| User — Task | 1 : 0..N | Cada tarea es de un único usuario. |
| User — Routine | 1 : 0..N | Cada rutina es de un único usuario. |
| User — Challenge | 1 : 0..N | Cada reto es de un único usuario. |
| Tag — Task / Routine / Challenge | 0..1 : 0..N | Cada actividad tiene como máximo una etiqueta; una etiqueta se reutiliza. |
| Task — ChecklistItem | 1 : 0..N | Cada ítem pertenece a una tarea; si la tarea es checklist requiere al menos uno. |
| Routine — RoutineRule | 1 : 1..N | Una rutina tiene al menos una configuración y puede tener versiones históricas. |
| Routine — RoutineOccurrence | 1 : 0..N | Las recurrentes tienen cero o más excepciones o realizaciones persistidas. |
| RoutineRule — RoutineOccurrence | 1 : 0..N | Cada ocurrencia persistida referencia la regla que la originó. |
| Routine — RoutineLog | 1 : 0..N | Las acumulativas tienen cero o más registros de cantidades. |

Relaciones futuras, **fuera del DER del MVP**: User posee Event (1 : 0..N); Tag clasifica Event (0..1 : 0..N).

## 3. Diccionario de datos

Todos los campos son obligatorios salvo los marcados con `?`. Un campo nullable puede resultar obligatorio por regla de negocio (por ejemplo unit para rutinas acumulativas). Los identificadores internos son strings únicos; se propone UUID para las nuevas entidades, excepto User, que utiliza el UID de Firebase. Los valores automáticos e índices se revisarán contra el schema real al implementar.

### User

Único rol funcional: user, sin admin (confirmado por Ana el 22/12). No se añade campo role ni tabla Role. El acceso público/privado se resuelve por autenticación y propiedad.

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | UID de Firebase; no se genera otro ID. |
| `displayName` | `String` | — | Nombre visible y editable; iniciales para el avatar. |
| `showRecurringInCalendar` | `Boolean` | — | Preferencia persistente; true por defecto. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `updatedAt` | `DateTime` | — | Instante de última modificación. |

### Tag

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `userId` | `String` | FK | Usuario propietario. |
| `name` | `String` | — | Nombre visible y recortado. |
| `normalizedName` | `String` | — | Nombre recortado y en minúsculas, calculado por servidor. |
| `color` | `String?` | — | Color personalizable; formato hexadecimal validado o color neutro por defecto si null. |
| `createdAt` | `DateTime` | — | Instante de creación. |

### Task

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `userId` | `String` | FK | Usuario propietario. |
| `tagId` | `String?` | FK | Etiqueta del mismo propietario. |
| `title` | `String` | — | Título no vacío. |
| `notes` | `String?` | — | Notas opcionales. |
| `type` | `TaskType` | — | SIMPLE o CHECKLIST; inmutable. |
| `dueDate` | `Date?` | — | Día planificado opcional. |
| `dueTime` | `String?` | — | Hora local HH:mm; requiere dueDate. |
| `completedAt` | `DateTime?` | — | Instante de finalización; null si pendiente. |
| `archivedAt` | `DateTime?` | — | Instante de archivo; null si no archivada. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `updatedAt` | `DateTime` | — | Instante de última modificación. |

### ChecklistItem

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `taskId` | `String` | FK | Tarea checklist propietaria. |
| `title` | `String` | — | Texto no vacío. |
| `isDone` | `Boolean` | — | Estado del ítem; false por defecto. |
| `position` | `Int` | — | Orden entero no negativo. |

### Routine

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `userId` | `String` | FK | Usuario propietario. |
| `tagId` | `String?` | FK | Etiqueta del mismo propietario. |
| `title` | `String` | — | Nombre no vacío. |
| `icon` | `String?` | — | Identificador de icono de catálogo. |
| `type` | `RoutineType` | — | RECURRING o ACCUMULATIVE; inmutable. |
| `unit` | `RoutineUnit?` | — | Unidad acumulativa, obligatoria solo en ese tipo; inmutable. |
| `period` | `RoutinePeriod?` | — | Periodo acumulativo, obligatorio solo en ese tipo; inmutable. |
| `quickStep` | `Int?` | — | Incremento rápido, entero positivo; solo acumulativas; editable. |
| `startedOn` | `Date` | — | Día de inicio; hoy por defecto. |
| `archivedAt` | `DateTime?` | — | Momento de archivo. |
| `archivedOn` | `Date?` | — | Primer día excluido; día local siguiente al archivo. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `updatedAt` | `DateTime` | — | Instante de última modificación. |

### RoutineRule

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `routineId` | `String` | FK | Rutina a la que corresponde la versión. |
| `validFrom` | `Date` | — | Día de inicio inclusivo. |
| `validUntil` | `Date?` | — | Fin exclusivo; null si no tiene fin definido. |
| `weekdays` | `Int[]` | — | Días ISO 1–7 sin duplicados; [] para acumulativas. |
| `targetAmount` | `Int?` | — | Meta entera positiva solo para acumulativas; null para recurrentes. |

### RoutineOccurrence

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `routineId` | `String` | FK | Rutina recurrente. |
| `ruleId` | `String` | FK | Regla de esa rutina, vigente en originalDate. |
| `originalDate` | `Date` | — | Día previsto inicial; identidad estable. |
| `plannedDate` | `Date` | — | Día efectivo actual; cambia al replanificar. |
| `state` | `OccurrenceState` | — | DONE, SKIPPED o RESCHEDULED. |
| `completedAt` | `DateTime?` | — | Instante de realización; solo si DONE. |

### RoutineLog

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `routineId` | `String` | FK | Rutina acumulativa. |
| `localDate` | `Date` | — | Día local del registro, calculado por servidor. |
| `amount` | `Int` | — | Cantidad entera positiva en la unidad de Routine. |
| `requestId` | `String` | — | Identificador estable de la acción para evitar duplicados. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `undoneAt` | `DateTime?` | — | Instante de corrección; si presente, no sumar. |

### Challenge

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `userId` | `String` | FK | Usuario propietario. |
| `tagId` | `String?` | FK | Etiqueta del mismo propietario. |
| `title` | `String` | — | Título no vacío. |
| `description` | `String?` | — | Descripción y/o paso inicial revisado. |
| `source` | `ChallengeSource` | — | MANUAL o AI (origen de la creación). |
| `durationMinutes` | `Int?` | — | Estimación positiva; null si no aplica. |
| `dueDate` | `Date?` | — | Fecha civil opcional, sin hora en MVP. |
| `completedAt` | `DateTime?` | — | Instante de finalización. |
| `archivedAt` | `DateTime?` | — | Instante de archivo. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `updatedAt` | `DateTime` | — | Instante de última modificación. |

### Event — bonus, no migrar

| Campo | Tipo | Clave | Finalidad |
|---|---|---|---|
| `id` | `String` | PK | Identificador único. |
| `userId` | `String` | FK | Usuario propietario. |
| `tagId` | `String?` | FK | Etiqueta del mismo propietario. |
| `title` | `String` | — | Título no vacío. |
| `description` | `String?` | — | Descripción opcional. |
| `date` | `Date` | — | Fecha obligatoria. |
| `time` | `String?` | — | Hora local HH:mm opcional. |
| `createdAt` | `DateTime` | — | Instante de creación. |
| `updatedAt` | `DateTime` | — | Instante de última modificación. |

## 4. Enums y estados

| Enum | Valores |
|---|---|
| TaskType | SIMPLE, CHECKLIST |
| RoutineType | RECURRING, ACCUMULATIVE |
| RoutineUnit | MINUTES, COUNT, PAGES, ML |
| RoutinePeriod | DAILY, WEEKLY |
| OccurrenceState | DONE, SKIPPED, RESCHEDULED |
| ChallengeSource | MANUAL, AI |

### Tareas y retos

No se persisten booleanos redundantes de actividad/archivo, porcentajes ni un enum de estado. El estado visible se calcula en este orden:

1. Si `archivedAt != null`: ARCHIVED.
2. Si `completedAt != null`: COMPLETED.
3. Si `dueDate != null` y es anterior al día local de hoy: TO_RESCHEDULE.
4. Si no: ACTIVE.

TO_RESCHEDULE es una condición de una actividad pendiente, no otro estado persistido. Una actividad vencida sigue siendo completable; no se archiva automáticamente. El archivo conserva la información actual e historial disponible; no supone un registro de auditoría de todas las ediciones.

### Rutinas

ACTIVE/ARCHIVED se derivan de `archivedAt`, sin un estado global DONE. El cumplimiento es por ocurrencia o periodo. La ocurrencia sin fila persistida se considera pendiente (virtual); RESCHEDULED es pendiente con fecha modificada. DONE y SKIPPED son estados explícitos. Las futuras se muestran como previstas, no como incumplidas.

## 5. Reglas de negocio

### 5.1 Usuario y etiquetas

- Firebase Auth gestiona registro, login, email y sesión. PostgreSQL no almacena contraseñas, tokens ni roles ficticios. El perfil se sincroniza una sola vez por UID de forma idempotente.
- Avatar por iniciales de displayName, sin tabla ni fichero adicional de imagen.
- Una etiqueta opcional por actividad. La normalización de su nombre es trim + minúsculas, calculada en backend; no quitar acentos ni imponer que usuarios distintos tengan nombres distintos.
- Nombre no vacío, color configurable. UQ(userId, normalizedName).
- Al borrar una etiqueta se conservan todas las tareas, rutinas y retos asociados, quedando su tagId en null. La FK nullable usará SetNull. Lo mismo aplicará a eventos si se implementan.
- Una FK existente no demuestra propiedad: validar que la etiqueta pertenece al UID autenticado.

### 5.2 Tareas simples y checklist

- Título obligatorio, notas y etiqueta opcionales. Fecha opcional, una única hora opcional si hay fecha. Si se quita la fecha, quitar también la hora en la misma operación.
- SIMPLE: no admite ítems y se completa directamente. CHECKLIST: al menos un ítem desde la creación. El tipo es inmutable.
- Añadir, editar, ordenar, marcar/desmarcar y quitar ítems; nunca quitar el último. La posición es no negativa; ordenar de forma estable. Si se usa posición única o renumeración, hacerlo atómicamente.
- Crear tarea con checklist e ítems en una transacción. No completar mientras queden ítems pendientes. Marcar todos no completa automáticamente la tarea: queda habilitada la acción manual de completar.
- Si se desmarca un ítem de una tarea completada o se añade uno pendiente, solicitar confirmación explícita de reapertura y actualizar la tarea y sus ítems de forma atómica (o rechazar hasta que se reabra).
- Completar/deshacer/archivar mediante acciones explícitas idempotentes, no un toggle ciego. No sobrescribir completedAt/archivedAt al repetir la misma acción.
- Solo archivar tareas, tras confirmación; no eliminación definitiva en el MVP. No modificar archivadas; consultar aparte. Replanificar actualiza el original, sin generar otro registro.
- Filtros combinables por fecha, estado y etiqueta. Mostrar en Inicio tareas de hoy y pendientes por replanificar; calendario solo si tienen fecha.

### 5.3 Rutinas: configuración y versiones

Una rutina se crea junto a su primera regla, efectiva desde startedOn. No tiene duración final obligatoria. El tipo de rutina, la unidad y el periodo son inmutables: si se quieren cambiar, archivar y crear otra. Se permite editar título, etiqueta e icono sin versionar; quickStep es editable y tampoco altera el historial.

- **Recurrente:** weekdays contiene entre 1 y 7 días ISO (lunes=1, domingo=7), enteros únicos; targetAmount, unit, period y quickStep deben ser null. Todos los días = diaria.
- **Acumulativa:** weekdays=[]; unit y period obligatorios; targetAmount y quickStep enteros positivos. No tiene ocurrencias recurrentes.
- Versiones de reglas sin solapamientos: intervalos [validFrom, validUntil), fin exclusivo. Primera regla desde startedOn; evitar huecos durante la vida activa. UQ(routineId, validFrom). Escribir cambios de versión atómicamente.
- Cambiar días recurrentes desde el próximo lunes; meta diaria desde mañana y semanal desde el próximo lunes. Conservar configuración anterior y resultados históricos. Si se modifica de nuevo antes de entrar en vigor, actualizar la misma versión futura, no crear otra superpuesta. No generar versiones futuras fuera de las necesidades del MVP.
- Archivo: desactivar inmediatamente, no admitir nuevos registros/cambios; conservar realizaciones, cantidades y elegibilidad del día actual. archivedOn es mañana en la zona del proyecto; excluir las fechas posteriores a hoy. El histórico no se borra. Pausa/reactivación aplazadas.

### 5.4 Recurrentes: ocurrencias virtuales y excepciones

No generar filas para todos los días futuros. El backend calcula las previstas para un rango acotado (semana/mes), aplicando la regla vigente en cada día y el ciclo de vida de la rutina. GET no escribe registros.

1. Calcular el candidato con (routineId, originalDate) y la regla vigente. Si no existe excepción, la fecha efectiva es originalDate.
2. Consultar las filas persistidas tanto por fecha original como por plannedDate (para recuperar las movidas hacia el rango). Aplicar sus datos, deduplicando por (routineId, originalDate). Mostrar solo plannedDate cuando hay replanificación.
3. Completar/deshacer/omitir solo una ocurrencia cuya fecha efectiva sea hoy. No completar de forma anticipada ni retroactiva. No registrar en rutinas archivadas.
4. Mover una ocurrencia pendiente de la semana actual a otra fecha de esa misma semana, no pasada ni anterior a startedOn, sin otra ocurrencia activa de la rutina en destino. Verificar los candidatos virtuales y las excepciones. Validar y actualizar de forma atómica, protegiendo contra escrituras concurrentes.
5. originalDate y ruleId se conservan al mover. plannedDate cambia; no se modifica el patrón. Al completar se establece DONE, con completedAt. Al omitir, SKIPPED sin completedAt.
6. Deshacer DONE restaura pendiente sin fecha alterada: si la fecha efectiva difiere de la original, RESCHEDULED; si es igual, puede retirarse la fila de excepción. No duplicar realizaciones al reintentar. No es un toggle.
7. Si se archiva, conservar las ocurrencias/realizaciones históricas y las de hoy; una excepción movida fuera de la vigencia no aparece como actividad futura ni suma al denominador.

**Ejemplo:** patrón L/X/V, mover miércoles al martes (si el martes no es pasado) cambia solo esa semana a L/M/V. La siguiente sigue siendo L/X/V.

### 5.5 Acumulativas: cantidades y correcciones

- Cada registro tiene unidad implícita de Routine, cantidad entera positiva, fecha local del servidor y requestId. No modificar la unidad o el periodo de históricos.
- Sumar por día/semana solo registros con undoneAt null. No guardar un total redundante. La cantidad real puede superar la meta; solo la barra visual se limita al 100 %. No premiar el exceso.
- requestId se genera una vez por acción y se conserva en reintentos. UQ(routineId, requestId). Mismo ID y misma acción devuelve el resultado existente; mismo ID con otra cantidad produce conflicto. Un registro deshecho no se reactiva al repetir el POST.
- Deshacer únicamente el último registro vigente de hoy, identificándolo por su id; actualización de undoneAt, sin eliminación física. Si se repite la corrección del mismo id, no deshacer otro registro. Orden estable por createdAt e id. Validar propiedad y condición de último registro en una operación atómica.
- Reiniciar la vista de progreso al cambiar día/semana significa consultar otro rango, no borrar registros. Conservar historial al archivar.

### 5.6 Progreso personal

Semana local: lunes inclusivo a lunes siguiente exclusivo. No requiere tabla.

- Recurrente: porcentaje = realizadas / ocurrencias elegibles transcurridas × 100. Las omitidas **sí cuentan** en el denominador, igual que las no realizadas, pero se muestran separadamente. No crear penalizaciones, rachas ni castigos visuales.
- Decisión técnica para el corte del día: incluir ocurrencias del día actual (fecha efectiva <= hoy), marcando las pendientes como tales; excluir las futuras aún no elegibles. Contar una replanificación una sola vez, por fecha efectiva. No dividir entre cero: mostrar «Sin datos».
- Ejemplo: tres sesiones transcurridas, dos realizadas y una omitida → 2/3 (67 % redondeado).
- Acumulativa semanal: suma vigente del periodo / meta vigente; mostrar cantidad y meta. En primer/último periodo parcial, mostrarlo como tal, sin prorratear automáticamente.
- Acumulativa diaria: cada día tiene su propia cantidad y meta versionada. Resumen semanal = días cerrados con meta alcanzada / días cerrados elegibles. Mostrar hoy separado y futuros neutros. Un periodo alcanzado cuenta una sola vez, aunque supere la meta.
- No modificar resultados anteriores cuando se cambian las reglas. El historial conserva fechas, cantidades y metas; puede mostrar el título actual de la rutina. Evitar snapshots de campos puramente visuales.

### 5.7 Retos

- Un único modelo Challenge. El origen MANUAL/AI diferencia la creación; no modifica el comportamiento.
- Título obligatorio; descripción, etiqueta, duración estimada y fecha opcionales. En MVP no hay hora ni checklist para retos.
- La fecha pasada en un reto sin completar da «Por replanificar» (decisión final de Ana, que sustituye la opción de mantenerlo activo sin aviso). Se puede mover/quitar fecha, completar o archivar. No archivar automáticamente.
- Generación IA: cuestionario mínimo (interés, tiempo y energía percibida), backend llama al proveedor; validar salida estructurada, ofrecer revisión, otra propuesta, cancelación o alternativa manual. No guardar cuestionario/propuestas descartadas ni datos de diagnóstico. No persistir hasta aceptación expresa.
- Aceptación idempotente: propuesta técnica para evitar una tabla adicional: generar un UUID de Challenge una vez por creación confirmada, reutilizarlo en reintentos y aplicar una creación de recurso si no existe; si existe para el mismo usuario, devolver el recurso ya creado (nunca sobrescribirlo); ID ajeno no permite acceder. Validar UUID, autenticación y datos. Un nuevo reto requiere un nuevo ID.
- El origen y duración estimada no implican guardar la conversación con el modelo. Clave de IA privada en servidor; no enviar datos personales innecesarios al proveedor.

### 5.8 Calendario, Inicio y eventos

- Calendario mensual con selección de día, próximos compromisos desde hoy y consulta de un rango acotado.
- Integrar Task con dueDate, ocurrencias recurrentes calculadas y Challenge con dueDate. No mostrar actividades sin fecha, registros acumulativos ni futuras archivadas. Omitidas no se muestran en agenda por defecto; se conservan en progreso. Preferencia showRecurringInCalendar oculta solo recurrentes. Las actividades sin hora son de día completo.
- Identificar el tipo y el recurso original (en recurrentes, también originalDate), ordenar por fecha y hora y abrir su detalle. El calendario no copia datos; al cambiar planificación, consultar de nuevo.
- Inicio agrega tareas de hoy/por replanificar, rutinas de hoy, avance acumulativo y retos activos o por replanificar, con acceso al calendario y al progreso.
- Event es un compromiso de agenda diferente de Task y Challenge: fecha obligatoria, hora opcional, sin checklist ni estado de realización. Su eventual CRUD será un bonus de alta prioridad y solo entonces tendrá tabla y migración. No se crea entidad Calendar incluso si existe Event.

## 6. Integridad, seguridad y rendimiento

| Restricción | Lugar previsto |
|---|---|
| PK y FK de las entidades | PostgreSQL, declaradas y migradas con Prisma |
| UQ(userId, normalizedName) en Tag | PostgreSQL |
| UQ(routineId, validFrom) en RoutineRule | PostgreSQL |
| UQ(routineId, originalDate) en RoutineOccurrence | PostgreSQL |
| UQ(routineId, requestId) en RoutineLog | PostgreSQL |
| Eliminación de Tag conserva actividades (SetNull) | FK nullable de la actividad |
| Textos válidos, enum, formato de hora, días 1–7 únicos, cantidades positivas, relaciones condicionales | Validaciones backend; CHECK SQL para restricciones locales críticas si procede |
| Checklist con al menos un ítem y completitud coherente | Servicio backend, escritura atómica |
| Versiones sin solapamiento, regla/rutina consistente y no colisión de ocurrencias | Servicio backend, transacción y estrategia de concurrencia |
| Propiedad del recurso y sus relaciones | Backend en cada lectura y escritura |

Una restricción de unicidad no evita por sí sola todas las carreras. Las operaciones que leen y escriben varios registros (por ejemplo borrar ítems, planificar y registrar) deberán protegerse mediante transacciones y, cuando corresponda, aislamiento serializable con reintento controlado o bloqueo de la fila padre. Revisar la estrategia durante la implementación y probar concurrencia. No asumir que Prisma valida reglas de negocio automáticamente.

### Identidad y aislamiento de usuarios

- Las rutas privadas verifican el ID token de Firebase en backend; el UID autenticado determina el propietario. No confiar en userId del body.
- Todas las consultas filtran por propietario; verificar también los IDs de las relaciones, como Tag, ChecklistItem y RoutineRule. Los hijos sin userId se autorizan a través de su entidad padre.
- No revelar recursos ajenos. CORS y guards de Angular no reemplazan la autorización del servidor. No exponer claves, tokens, contraseñas ni datos privados en logs o Git.
- No ofrecer borrado físico de actividades ni de rutinas en el MVP, ni eliminación de cuenta como parte de este diseño. Definir políticas de borrado/referencias antes de incorporar esa función; no usar cascadas destructivas desde User por defecto.

### Fechas y horas

- Zona fija de cálculo del MVP: Europe/Madrid. Usar día local, no fecha de UTC recortada.
- PostgreSQL DATE para fechas civiles; DTO YYYY-MM-DD. Prisma puede representarlas mediante DateTime con tipo nativo DATE; comprobar la conversión al implementar.
- Horas locales HH:mm; validar formato y existencia de fecha. No interpretar durationMinutes como hora.
- Instantes (createdAt, updatedAt, completedAt, archivedAt, undoneAt) en UTC; convertir al mostrar. Separar instantes de días civiles. Probar medianoche, meses, año, domingo/lunes y horario de verano.

### Índices iniciales propuestos

Además de PK/UQ: Task(userId, dueDate), Challenge(userId, dueDate), Routine(userId), RoutineOccurrence(routineId, plannedDate), RoutineLog(routineId, localDate), ChecklistItem(taskId, position), y los índices de FK de etiqueta si son necesarios para borrado/consultas. Revisar las consultas reales antes de añadir otros índices.

## 7. Decisiones de diseño y justificación

| Decisión                                   | Justificación                                            |
|--------------------------------------------|----------------------------------------------------------|
| UID de Firebase como PK de User            | Una sola identidad; no duplicar credenciales.            |
| Una etiqueta por actividad                 | Simplificar relaciones y UX sin impedir ampliar después. |
| Tareas simples/checklist en la misma tabla | Compartir atributos y diferenciar con enum fijo.         |
| Timestamps de finalización/archivo         | Derivar el estado en vez de guardar indicadores inconsistentes.|
| RoutineRule conserva versiones             | Cambios de metas/frecuencia no alteran resultados pasados.|
| Array weekdays en RoutineRule              | Dominio fijo de siete días, menor complejidad que una tabla extra. |
| Ocurrencias virtuales, excepciones persistidas | Evitar generación infinita, mantener replanificaciones e historial. |
| RoutineLog y undoneAt | Cantidades independientes, corrección e idempotencia incluso después de deshacer. |
| Challenge único, source explícito | Evitar tablas duplicadas y persistencia innecesaria de IA. |
| Calendar, Home y Progress sin tabla | Una sola fuente de verdad; vistas calculadas. |
| Event separado y aplazado | Compromisos de agenda sin estado de realización; no comprometer el MVP. |

Decisiones técnicas propuestas por ChatGPT sin validación específica de todos sus detalles: formato de color, UUIDs internos, unicidad de comienzo de versión, corte del día actual en progreso recurrente, idempotencia de creación de reto mediante ID, índices y control de concurrencia. Son valores de trabajo revisables al implementar. Las decisiones funcionales de Ana están reflejadas arriba.

## 8. Implementación incremental y pruebas

No ejecutar una migración global ahora. Contrastar el esquema y migraciones existentes en el repositorio antes de cada cambio, especialmente User. Trabajar por flujo funcional:

1. Auth y perfil (User); verificar UID y aislamiento.
2. Tag, Task y ChecklistItem: primera funcionalidad vertical completa.
3. Routine y RoutineRule; primero recurrente fija, luego ocurrencias, replanificación y versiones; después RoutineLog y acumulativas.
4. Challenge manual, luego sugerencias IA y aceptación controlada.
5. Calendario, Inicio y progreso como consultas y servicios reutilizables.
6. Event únicamente si se aprueba el bonus.

Pruebas mínimas a preparar (no ejecutadas todavía):

- Usuario A no consulta ni modifica recursos o etiquetas de B.
- Etiquetas con mayúsculas/espacios se detectan como duplicadas; borrar etiqueta no borra actividad.
- Tarea checklist vacía/último ítem/tipo modificado rechazados; todos los ítems hechos no completan automáticamente; reapertura coherente.
- Fecha sin hora válida y hora sin fecha inválida; tareas/retos vencidos aparecen por replanificar; archivadas preservadas.
- Rutina con días inválidos o duplicados, tipo incompatible o meta no positiva rechazada.
- Cambio de regla en límite semanal/diario conserva resultados previos, sin solapes concurrentes.
- Replanificación no duplica ocurrencia; colisión, fecha pasada o semana ajena rechazadas; deshacer conserva fecha.
- Omitir cuenta en progreso; futuro excluido; denominador cero sin datos; día local correcto.
- Registro repetido no suma doble; deshacer el mismo ID una sola vez; registros deshechos no reaparecen por reintento.
- Calendario combina los tres tipos del MVP sin duplicar; switch de recurrentes no oculta otros tipos; replanificación se refleja en consulta.
- Aceptación IA repetida no crea otro reto; cancelar no escribe; manual disponible si IA falla.

## 9. Estado y validación de la HU 0.13

- V2: el gráfico incorpora atributos, claves, nombres explícitos, mínimos/máximos, relaciones transversales y ámbito MVP. Conserva el diccionario y las reglas de la versión anterior.
- La revisión toma como referencia el DER y data-model.md del 18/12 y el informe de continuidad del 21/12. Se ha conservado la decisión posterior de usar weekdays como array (9 entidades), undoneAt y fecha opcional de Challenge. No se añade RoutineWeekday.
- Alcance funcional: confirmado en conversación (incluida fecha opcional de reto, aviso de replanificación y omisiones contabilizadas).
- Validación técnica real contra schema.prisma y migraciones: pendiente de cada flujo. No se ha modificado Prisma ni ejecutado migraciones en esta HU.
- La incorporación del DER V2 al repositorio y su revisión por la mentora quedan pendientes. No se altera el estado de Trello ni se afirma que el backend implemente todo el modelo.

Referencias de proyecto: briefing de 18/12/2026 (§4), informe técnico vivo de 18/12/2026 (B2–B5), Trello HU 0.12 y HU 0.13, decisiones funcionales acordadas posteriormente en la conversación. Los mockups son orientativos.
