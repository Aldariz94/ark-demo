# A.R.K. — Descripción del sistema

**Accompaniment, Record & Knowledge System**
Sistema de acompañamiento y convivencia escolar · Para colegios de Prekínder a 4° Medio

> Este documento describe la **demo** tal como funciona hoy: pantallas, campos, permisos y reglas.
> Al final se indica qué cambiaría en la versión real (sección 10).

---

## 1. Qué es A.R.K.

A.R.K. registra y da seguimiento a los **casos de convivencia escolar** del colegio. Cada caso queda asociado
a los estudiantes que participan, con su **curso en el momento del incidente**, de modo que forma una
**Hoja de Vida longitudinal**: el historial acompaña al estudiante aunque cambie de curso o repita.

El flujo principal es:

1. Cualquier funcionario autorizado **registra un caso** (qué pasó, dónde, quiénes participaron y con qué rol).
2. **Convivencia Escolar** realiza **entrevistas** y emite un **dictamen** (conclusión + medidas).
3. **Dirección** revisa el dictamen y deja una **nota**: visto bueno, observación o una alerta de
   **revisión conjunta** con Convivencia.
4. El caso debe **resolverse en un máximo de 15 días corridos**. Un semáforo indica cuánto tiempo le queda.
5. Al cerrarse, queda registrado en cuántos días se resolvió y si fue dentro o fuera de plazo.

---

## 2. Acceso y barra superior

| Elemento | Descripción |
|---|---|
| **Inicio de sesión** | Pantalla con correo institucional y contraseña. En la demo viene completada con la cuenta de la Directora (`direccion@colegio.example` / `Ark2026!`). Es **simulada**: entra con el usuario cuyo correo coincida (cualquier contraseña). Incluye "Recordarme" y "¿Olvidó su contraseña?". |
| **Salir** | Cierra la sesión y vuelve a la pantalla de acceso. |
| **Tamaño de letra (A A A)** | Normal 100 %, Grande 112,5 %, Extra 125 %. Agranda toda la interfaz y queda guardado en el navegador de cada persona. |
| **Ver como** (solo demo) | Cambia al instante entre usuarios para mostrar cómo cambian los permisos. |
| **Restablecer datos demo** (solo demo) | Borra lo creado durante la demo y vuelve a cargar los datos de ejemplo. |

**Menú lateral** (cada opción aparece solo si el usuario tiene el permiso correspondiente):
Dashboard Ejecutivo · Bandeja de Casos · Nuevo Caso · Hoja de Vida · Usuarios y Permisos.

---

## 3. Permisos y perfiles

### 3.1 Los 15 permisos

| Grupo | Permiso (código) | Nombre | Qué habilita |
|---|---|---|---|
| General | `dashboard.view` | Ver Dashboard ejecutivo | Ver el Dashboard con indicadores, alertas y estadísticas. |
| Casos | `casos.create` | Crear casos | Ver el menú **Nuevo Caso** y registrar casos. |
| Casos | `casos.view_own` | Ver casos propios | Ver en la bandeja **solo los casos que el usuario reportó**. |
| Casos | `casos.view_all` | Ver todos los casos | Ver todos los casos del colegio y el contenido reservado (dictámenes, notas, entrevistas). |
| Casos | `casos.manage` | Gestionar casos | Cambiar el **estado** y la **prioridad** de un caso. |
| Seguimiento | `interviews.manage` | Registrar entrevistas | Agregar entrevistas a la bitácora del caso. |
| Seguimiento | `convivencia.dictamen` | Emitir dictamen de convivencia | Emitir dictámenes y marcar una revisión conjunta como realizada. |
| Seguimiento | `directiva.intervene` | Nota de Dirección | Dejar visto bueno, observación o alerta de revisión conjunta sobre un dictamen; marcar revisión conjunta realizada; ver la tarjeta "Dictámenes" del Dashboard. |
| Estudiantes | `students.view` | Ver Hoja de Vida | Ver el menú **Hoja de Vida** y los enlaces a la ficha de cada alumno. |
| Estudiantes | `students.manage` | Registrar estudiantes y familias | Ingresar alumnos nuevos y agregar adultos vinculados. |
| Estudiantes | `students.promote` | Promover / cambiar curso | Simular promoción, repitencia o egreso de un alumno. |
| Administración | `users.view` | Ver usuarios | Ver la lista de usuarios y el resumen de permisos (solo lectura). |
| Administración | `users.manage` | Gestionar usuarios | Crear usuarios, editar sus datos y desactivar/reactivar su acceso. |
| Administración | `users.delete` | Eliminar usuarios | Eliminar definitivamente un usuario. |
| Administración | `permissions.manage` | Cambiar permisos | Agregar o quitar permisos a los usuarios y cambiar su perfil. |

### 3.2 Perfiles base

Un **perfil** es un conjunto inicial de permisos. Al crear o editar un usuario se elige el perfil y luego se
pueden marcar o desmarcar permisos individuales; en ese caso el perfil pasa a **Personalizado**.

| Permiso | Directora | Encargada de Convivencia | Inspector General | Inspector / Informante |
|---|:-:|:-:|:-:|:-:|
| Ver Dashboard | ✓ | ✓ | ✓ | – |
| Crear casos | ✓ | ✓ | ✓ | ✓ |
| Ver casos propios | ✓ | ✓ | ✓ | ✓ |
| Ver todos los casos | ✓ | ✓ | ✓ | – |
| Gestionar casos | ✓ | ✓ | ✓ | – |
| Registrar entrevistas | ✓ | ✓ | ✓ | – |
| Emitir dictamen | – | ✓ | ✓ | – |
| Nota de Dirección | ✓ | – | – | – |
| Ver Hoja de Vida | ✓ | ✓ | ✓ | – |
| Registrar estudiantes y familias | ✓ | ✓ | ✓ | – |
| Promover / cambiar curso | ✓ | ✓ | – | – |
| Ver usuarios | ✓ | ✓ | – | – |
| Gestionar usuarios | ✓ | – | – | – |
| Eliminar usuarios | ✓ | – | – | – |
| Cambiar permisos | ✓ | – | – | – |
| **Total** | **14 de 15** | **11 de 15** | **9 de 15** | **2 de 15** |

> La Directora **no** tiene "Emitir dictamen" por diseño: el dictamen es de Convivencia Escolar y Dirección
> no lo modifica; deja notas o pide una revisión conjunta. Si se quisiera, se le puede asignar.

### 3.3 Reglas de visibilidad

- **Contenido reservado** (dictámenes, notas de Dirección y detalle de entrevistas): lo ven quienes tienen
  *Ver todos los casos*, *Nota de Dirección*, *Registrar entrevistas* o *Emitir dictamen*. El resto ve
  "Contenido reservado" y solo la cantidad de entrevistas.
- Un usuario con solo *Ver casos propios* que intenta abrir un caso ajeno ve un aviso de que no tiene acceso.
- **Protecciones**: nadie puede quitarse a sí mismo "Cambiar permisos", ni desactivarse o eliminarse a sí mismo.

### 3.4 Usuarios de ejemplo

| Usuario | Cargo | Perfil | Correo |
|---|---|---|---|
| Ana María Valdés Rivas | Directora | Directora | direccion@colegio.example |
| Carolina Fuentes Ibáñez | Encargada de Convivencia Escolar | Encargada de Convivencia | convivencia@colegio.example |
| Patricio Lagos Vera | Inspector General | Inspector General | inspectorgeneral@colegio.example |
| Jorge Muñoz Castillo | Inspector de Patio | Inspector / Informante | inspectoria@colegio.example |
| Daniela Rojas Méndez | Psicóloga | Personalizado | psicologia@colegio.example |
| Roberto Alarcón Fierro | Profesor Jefe 5° Básico A | Inspector / Informante | ralarcon@colegio.example |

---

## 4. Entidades y sus campos

### 4.1 Caso

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| N° de caso | auto | Número correlativo único (N° 001, N° 002…). No se reinicia cada año. |
| Fecha de apertura | auto | Fecha en que se registró. Junto al N° identifica el caso: `15/12/2026 · N° 021`. |
| Título | ✓ | Mínimo 5 caracteres. |
| Curso donde ocurrió | ✓ | Uno de los 14 cursos (ver 5.1). |
| Categoría | ✓ | Ver 5.4. |
| Fecha del incidente | ✓ | No puede ser futura. |
| Lugar | – | Ej.: patio central, sala, portería. |
| Prioridad | ✓ | Baja, Media, Alta o Crítica (por defecto Media). |
| Descripción de los hechos | ✓ | Mínimo 10 caracteres. |
| Participantes | ✓ | Al menos un estudiante o un adulto (ver 4.2). |
| Estado | auto | Se crea como *Abierto*; luego lo cambia quien tenga *Gestionar casos*. |
| Reportado por | auto | Usuario que lo registró. |
| Fecha de cierre | auto | Se guarda al pasar a *Cerrado*; se usa para medir el plazo. |
| Tipo de cierre | auto | Normal o **Revisión conjunta** (se muestra "Cerrado / Revisión conjunta"). |
| Historial de actividad | auto | Registro de cada acción: creación, cambios de estado/prioridad, entrevistas, dictámenes, notas, nuevos participantes, cambios de rol. |

### 4.2 Participantes del caso

Cada participante tiene un **rol en el caso**: **Afectado/a**, **Involucrado/a** o **Testigo**.
(Se usa siempre "Afectado/a", nunca "Víctima").

- **Estudiantes**: se eligen del listado del colegio. Se guarda su **curso histórico** al momento del incidente
  (ej. "6° Básico A - 2025").
- **Adultos**: familiares, docentes o personal. Pueden ser existentes o crearse en el momento.

En el detalle del caso, los participantes se muestran arriba, agrupados en tres columnas por rol.

### 4.3 Dictamen de Convivencia

Lo emiten solo quienes tienen *Emitir dictamen* (Encargada de Convivencia, Inspector General).
Un caso puede tener varios dictámenes (N° 1, N° 2…).

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Conclusión / análisis del caso | ✓ | Mínimo 10 caracteres. |
| Medidas | – | Medidas formativas, derivaciones, citaciones, etc. |
| Firma | auto | Nombre, cargo, fecha y hora de quien lo emite. |
| Estado del dictamen | auto | Sin nota de Dirección · Visto bueno de Dirección · Con observación de Dirección · Revisión conjunta solicitada · Revisado en conjunto. |

### 4.4 Nota de Dirección (sobre un dictamen)

Solo con *Nota de Dirección*. **No modifica el dictamen.**

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Tipo | ✓ | **Visto bueno** (de acuerdo) · **Observación** (comentario o sugerencia) · **Revisar en conjunto** (genera una alerta). |
| Texto | ✓ | Mínimo 5 caracteres. |
| Firma | auto | Nombre, cargo, fecha y hora. |

**Revisión conjunta:** cuando Dirección marca "Revisar en conjunto", la alerta aparece a Convivencia y a
Dirección (Dashboard, bandeja y caso). Cualquiera de las dos registra **"Revisión conjunta realizada"** con:

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Acuerdo de la revisión conjunta | – | Lo que se acordó. |
| Cerrar el caso | – | Marcado por defecto. Si se marca, el caso queda "Cerrado / Revisión conjunta". |

### 4.5 Entrevista (bitácora)

Solo con *Registrar entrevistas*. Cada entrevista se muestra en su propia tarjeta, de la más reciente a la más antigua.

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| ¿A quién se entrevista? | ✓ | Lista de estudiantes del caso, familiares/apoderados (del caso o registrados del alumno), docentes y funcionarios del caso, u **"Otra persona"**. |
| Tipo de entrevista | auto | Se deduce de la persona: Estudiante · Familiar / Apoderado/a · Docente / Funcionario. |
| Rol en el caso | ✓* | Afectado/a, Involucrado/a o Testigo. Si la persona no participaba, **se agrega al caso**; si su rol cambia, se actualiza ("Antes: Testigo"). Para adultos existe "Sin rol (solo entrega antecedentes)". |
| Otra persona → Calidad | ✓ | Estudiante (se elige del colegio), Familiar / Apoderado/a (nombre, parentesco, si es apoderado, de qué alumno) o Docente / Funcionario (nombre y cargo). |
| Fecha y hora | ✓ | Por defecto, ahora. |
| Motivo | – | Ej.: relato de los hechos, contención. |
| Resumen | ✓ | Lo conversado. |
| Acuerdos y compromisos | – | Se destaca en verde. |
| Responsable | auto | Usuario que la registra. |

### 4.6 Estudiante

Solo con *Registrar estudiantes y familias*: botón **Nuevo estudiante** en Hoja de Vida o **Carga masiva** (7.7).

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Nombres | ✓ | |
| Primer apellido | ✓ | |
| Segundo apellido | – | |
| RUT | ✓ | Se valida el dígito verificador y que no exista otro alumno con el mismo RUT. |
| Curso | ✓ | Uno de los 14 cursos. |
| Fecha de nacimiento | – | Si se indica, se muestra la edad. |
| Adultos vinculados | – | **Opcionales.** Todos los que se necesiten (ver 4.7); se pueden agregar después. |
| Trayectoria escolar | auto | Año, curso y situación de cada año: Matriculado/a, Promovido/a, Repitente o Egresado/a. |

### 4.7 Adulto (familiar o personal)

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Tipo | ✓ | **Familiar / adulto vinculado a un alumno**, Docente, Asistente de la Educación, Directivo u Otro personal del colegio. |
| Nombre completo | ✓ | |
| Parentesco (familiares) | ✓ | Madre, Padre, Abuelo/a, Tío/a, Hermano/a, Padrastro / Madrastra, Tutor/a legal, Otro familiar u Otro adulto. |
| ¿Es apoderado/a? (familiares) | – | No es apoderado/a · Apoderado/a titular · Apoderado/a suplente. |
| Alumno vinculado (familiares) | – | De qué estudiante es familiar. Un alumno puede tener **todos los adultos que se necesiten**. |
| RUT | – | Si se indica, se valida. |
| Teléfono (familiares) | – | |
| Cargo / detalle (personal) | – | Ej.: Profesor de Historia. |

Se pueden agregar adultos: al crear el alumno, desde su ficha ("Agregar adulto"), al crear un caso y al
registrar una entrevista con "Otra persona".

### 4.8 Usuario del sistema

| Campo | Obligatorio | Descripción |
|---|:-:|---|
| Nombres | ✓ | |
| Primer apellido | ✓ | |
| Segundo apellido | – | |
| Cargo | – | |
| Correo institucional | – | Si se indica, se valida y no puede repetirse. Se usa para iniciar sesión. |
| Perfil | ✓ | Directora, Encargada de Convivencia, Inspector General, Inspector / Informante o Personalizado. |
| Estado | ✓ | Activo / Inactivo. Un usuario inactivo no puede entrar; sus casos se conservan. |
| Permisos | – | Casillas individuales (sección 3.1). |

---

## 5. Catálogos

### 5.1 Cursos (14, siempre letra A)
Prekínder A · Kínder A · 1° a 8° Básico A · 1° a 4° Medio A.
Agrupados por nivel: Educación Parvularia · 1° Ciclo Básico (1°–4°) · 2° Ciclo Básico (5°–8°) · Enseñanza Media (1°–4°).

### 5.2 Estados del caso
**Abierto** · **En seguimiento** · **Derivado** · **Cerrado** (o "Cerrado / Revisión conjunta").

### 5.3 Prioridades
**Baja** · **Media** · **Alta** · **Crítica** (con ícono de alerta).

### 5.4 Categorías
Conflicto entre pares · Agresión verbal · Agresión física · Acoso escolar · Ciberacoso · Discriminación ·
Conducta disruptiva en aula · Consumo de sustancias · Hurto · Daño a pertenencias · Accidente escolar ·
Salud mental / Bienestar · Vulneración de derechos · Situación familiar · Conflicto entre apoderados ·
Conflicto apoderado – funcionario · Conflicto adulto – estudiante · Otro.

> Los datos de ejemplo usan solo incidentes de conducta; la lista del formulario aún incluye categorías
> que no son de conducta (accidente, salud mental, vulneración, situación familiar). Se pueden quitar si se prefiere.

### 5.5 Roles en el caso
Afectado/a · Involucrado/a · Testigo.

---

## 6. Reglas del sistema

### 6.1 Plazo de resolución: 15 días corridos
- Se cuenta desde la **fecha de apertura** del caso.
- Semáforo en 3 bloques de 5 días según los días que **quedan**:

| Color | Días que quedan | Texto |
|---|---|---|
| 🟢 Verde | 11 a 15 | "Quedan 12 días" |
| 🟡 Amarillo | 6 a 10 | "Quedan 8 días" |
| 🔴 Rojo | 0 a 5 | "Quedan 3 días" / "Vence hoy" |
| 🔴 Rojo intenso | vencido | "Vencido hace 4 días" |

- Al cerrar: "Resuelto en N días" o "Resuelto en N días (fuera de plazo)".
- Se ve en: etiqueta y franja de color de cada caso en todas las listas, barra de progreso en el detalle
  ("Día 7 de 15 · fecha límite"), tarjeta "Vencidos/Urgentes" del Dashboard y filtro "Plazo" de la bandeja.

### 6.2 Hoja de Vida longitudinal
- Cada caso guarda el **curso y año** del estudiante en el momento del incidente.
- **Historial Propio**: casos donde el alumno participó (con su rol).
- **Antecedentes de Apoderados / Familia**: casos donde participó un adulto vinculado al alumno (madre,
  abuelo, etc.) y el alumno **no** participó. No forman parte de su historial propio.
- **Simular promoción**: pasa al curso siguiente del año siguiente conservando todo el historial;
  desde 4° Medio queda **Egresado/a**. También **Simular repitencia** y **Revertir último cambio**.

### 6.3 Dictamen y Dirección
- Solo Convivencia Escolar (o quien tenga el permiso) dictamina, sin importar quién abrió el caso.
- Dirección no modifica el dictamen: deja notas o pide revisión conjunta.
- La revisión conjunta se cierra con "Revisión conjunta realizada", con opción de cerrar el caso.

### 6.4 Participación que cambia con las entrevistas
- Si se entrevista a alguien que no participaba y se le asigna rol, queda agregado al caso ("Nuevo en el caso").
- Si se le asigna otro rol, se actualiza en el caso y queda registrado ("Antes: Testigo").

---

## 7. Pantallas

### 7.1 Dashboard Ejecutivo (`dashboard.view`)
- Selector **Año actual / Histórico** y botón **Nuevo caso**.
- **Tarjetas siempre visibles**: Abiertos · Seguimiento · Entrevistas (del mes).
- **Tarjetas de alerta, solo si hay pendientes**: Vencidos (o Urgentes) · Críticos · Rev. conjunta ·
  Dictámenes (solo Dirección). Si no hay ninguna: "Sin alertas". Cada una abre la lista de sus casos.
- **Casos recientes** (foco principal): últimos 8 casos con semáforo de plazo.
- Columna lateral: **Estado** de los casos, **Distribución** por nivel o curso, **Principales categorías**.

### 7.2 Bandeja de Casos (`casos.view_all` o `casos.view_own`)
- Buscador: alumno, RUT, N° de caso, fecha o título.
- Filtros: Curso · Estado · Prioridad · Plazo (con cantidad por bloque) · Año · Limpiar.
- Cada fila: fecha y N°, prioridad, estado, plazo, etiquetas de "Dictamen nuevo" o "Revisar en conjunto",
  título, curso, categoría, participantes, fecha del incidente, notas y entrevistas.
- Al venir desde una alerta, muestra un aviso con la lista filtrada; en la de revisión conjunta, cada caso
  tiene el botón **Revisión conjunta realizada**.

### 7.3 Detalle del caso
- **Encabezado**: N°, fecha de apertura, prioridad, estado, categoría, título, curso, fecha del incidente,
  lugar, quién reportó, **barra de plazo**, descripción y **participantes por rol**.
- **Dictamen de Convivencia Escolar** con sus notas de Dirección y alertas de revisión conjunta.
- **Bitácora de Entrevistas**.
- **Gestión del caso**: estado y prioridad (con *Gestionar casos*).
- **Historial de actividad**.

### 7.4 Nuevo Caso (`casos.create`)
1. Datos del incidente (sección 4.1).
2. Estudiantes participantes: búsqueda por nombre o RUT dentro del curso o en todo el colegio, con rol.
3. Adultos: agregar nuevo (familiar con parentesco, docente o personal) o buscar existente, con rol.
4. Resumen y **Registrar caso**.

### 7.5 Hoja de Vida (`students.view`)
- Listado de alumnos con buscador (nombre o RUT) y filtro por curso o egresados; cantidad de casos por alumno.
- **Nuevo estudiante** (`students.manage`).
- Ficha: nombre, RUT, edad, curso actual, **trayectoria escolar**, **adultos vinculados** (con parentesco y
  rol de apoderado), botones de promoción (`students.promote`) y pestañas **Historial Propio** /
  **Antecedentes de Apoderados / Familia**.

### 7.6 Usuarios y Permisos (`users.view`, `users.manage` o `permissions.manage`)
- Tabla: usuario, cargo, perfil, cantidad de permisos, estado.
- Acciones: **Permisos** (agregar/quitar), **Editar datos**, **Desactivar/Reactivar acceso**, **Eliminar**.
- **Nuevo usuario**.
- **Resumen de permisos de todos los usuarios**: plegado y solo de lectura, para comparar accesos.

### 7.7 Carga masiva (`students.manage` para alumnos, `users.manage` para personal)
Para cargar de una vez la ficha de matrícula y la planta de personal. Dos pestañas: **Alumnos y apoderados**
y **Personal del colegio**. Nada se guarda hasta presionar **Importar**.

1. **Prepare la planilla**: descargar la plantilla (CSV que abre Excel) o **Probar con datos de ejemplo**.
2. **Suba el archivo**: Excel (.xlsx, primera hoja) o CSV, arrastrándolo o eligiéndolo; también se pueden
   pegar celdas copiadas desde Excel. La fila de encabezados se detecta sola aunque haya títulos arriba.
3. **Revise las columnas**: cada dato se asocia automáticamente a una columna por su nombre ("RUN Alumno",
   "Apellido Paterno", "Nombre Apoderado"…). Si alguna quedó mal o falta, se elige a mano.
4. **Revise y confirme**: vista previa fila por fila con estado **Nuevo**, **Actualizar**, **Omitir** o
   **Error**, y observaciones. Filtros Todas / Errores / Avisos. Las filas con error no se importan; las
   válidas sí, y al volver a subir la planilla corregida no se duplica nada.

**Alumnos** (una fila por alumno). Obligatorios: RUT (se valida), nombres, primer apellido y curso.
Opcionales: segundo apellido, fecha de nacimiento y **hasta 3 adultos** (nombre, parentesco, si es
apoderado/a titular o suplente, RUT y teléfono). **Los apoderados son opcionales**: si las columnas vienen
vacías el alumno se carga igual.
- El curso se reconoce escrito de muchas formas: "3° Básico A", "3 basico", "7mo básico", "III Medio",
  "2do Medio", "Kinder", "NT1"… Un curso con otra letra que no sea A da error.
- Parentesco: "Mamá" → Madre, "Abuela" → Abuelo/a, etc. Si no se reconoce queda "Otro adulto" con aviso.
- Si la columna se llama "Nombre Apoderado" y no hay columna que diga si es apoderado/a, se asume titular.
- Si el RUT ya existe (casilla activada por defecto): se actualizan nombre, curso del año en curso y adultos
  (los que ya estaban, por RUT o nombre, se actualizan; los nuevos se agregan). Si se desactiva, se omiten.
- Nombres en MAYÚSCULAS o minúsculas se pasan a formato Nombre Propio.
- **Compatible con la ficha de matrícula del colegio (formulario de respuestas)**: reconoce sus encabezados
  largos ("RUT del / la estudiante (sin puntos y sin guión)", "Nombres del Apoderado Titular"…), une
  nombres y apellidos del apoderado, toma al Apoderado Titular como adulto 1 y al Suplente como adulto 2,
  y lee los RUT guardados como número (incluso en notación científica de Google Sheets).
- **Año escolar de la matrícula**: año en curso o el próximo. Si el encabezado del curso dice el año
  ("…en 2027"), se elige solo. Al matricular para el año siguiente, el año anterior de los alumnos que ya
  existen queda como Promovido/a o Repitente según el curso.
- **RUT repetido** (ficha respondida dos veces): se usa la respuesta más reciente y las anteriores se omiten.
- Los mensajes de RUT distinguen si falta el dígito verificador o si no coincide.
- De la ficha solo se usan los datos mínimos de A.R.K.; el resto de las columnas (salud, domicilio,
  nacionalidad, etc.) se ignora.

**Personal** (una fila por persona). Obligatorios: nombres y primer apellido. Opcionales: segundo
apellido, correo, cargo y perfil (Directora, Encargada de Convivencia, Inspector General o Inspector /
Informante; vacío o no reconocido → Inspector / Informante). Cada usuario recibe los permisos base de su
perfil. Si ya existe (mismo correo o mismo nombre) se omite. Sin correo se crea igual, con el aviso de que
no podrá iniciar sesión hasta tener uno.

---

## 8. Datos de ejemplo de la demo

- **84 estudiantes** (6 por curso) con RUT válidos y trayectoria del año anterior; uno de ellos repitente.
- **21 casos de conducta** de 2025 y 2026, con casos en todos los colores del semáforo, cerrados dentro y
  fuera de plazo, uno cerrado por revisión conjunta y otro con revisión conjunta pendiente.
- **Familias** con varios adultos por alumno (madre titular, padre suplente, abuelo) y un caso en que el
  abuelo de un alumno (no apoderado) increpa a una estudiante.
- **6 usuarios** (sección 3.4).

---

## 9. Diseño y accesibilidad

- Interfaz en español, sobria e institucional, adaptable a computador, tablet y celular.
- Espacio reservado para el logo del colegio.
- Textos mínimos de 13 px y selector de tamaño de letra hasta 125 %.
- Colores con significado consistente: semáforo de plazos, estados, prioridades y roles.

---

## 10. Limitaciones de la demo (qué cambiaría en la versión real)

| En la demo | En la versión real |
|---|---|
| Los datos se guardan en el navegador de cada persona; no se comparten. | Base de datos central en un servidor, con respaldos. |
| Inicio de sesión simulado (no valida contraseña). | Autenticación real (contraseña segura o cuenta institucional), recuperación de contraseña. |
| "Ver como" y "Restablecer datos demo". | No existen. |
| Promoción de alumnos uno a uno, simulada. | Proceso de cierre de año para todo el colegio. |
| Plazo en días corridos, sin feriados. | Configurable (corridos/hábiles, feriados). |
| Carga masiva hasta 3 adultos por alumno y solo curso letra A; los datos quedan solo en este navegador. | Más adultos por fila, cursos con varias letras y registro de cada carga (quién, cuándo, qué cambió). |
| Sin adjuntos ni notificaciones. | Por definir: adjuntar documentos, avisos por correo, reportes exportables. |
