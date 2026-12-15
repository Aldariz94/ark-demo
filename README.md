# A.R.K. — Accompaniment, Record & Knowledge System (demo)

Demo interactiva, **en desarrollo**, de un sistema de acompañamiento y convivencia escolar para colegios de
Prekínder a 4° Medio. Sirve para validar pantallas, campos, permisos y flujos antes de construir el sistema real.

- Hecha con React + TypeScript + Tailwind CSS.
- Funciona **solo en el navegador**: sin servidor ni base de datos. Los datos de ejemplo se guardan en
  `localStorage` y se pueden restablecer con el botón **"Restablecer datos demo"**.
- El inicio de sesión es **simulado** y el selector **"Ver como"** permite cambiar de usuario para probar permisos.
- Todos los nombres, RUT, correos y casos son **ficticios**.

Descripción completa de pantallas, campos, permisos y reglas:
[docs/DESCRIPCION-DEL-SISTEMA.md](docs/DESCRIPCION-DEL-SISTEMA.md).

## Ver la demo

```bash
npm install
npm run dev
```

Abrir http://localhost:5173. Para obtener un único archivo HTML que se abre con doble clic (sin instalar nada):

```bash
npm run build:local
```

El archivo queda en `dist-local/index.html`.

## Acceso de demostración

La pantalla de inicio viene completada; basta con presionar **Ingresar**.

| Usuario | Correo | Perfil |
|---|---|---|
| Ana María Valdés Rivas | `direccion@colegio.example` | Directora |
| Carolina Fuentes Ibáñez | `convivencia@colegio.example` | Encargada de Convivencia |
| Patricio Lagos Vera | `inspectorgeneral@colegio.example` | Inspector General |
| Jorge Muñoz Castillo | `inspectoria@colegio.example` | Inspector / Informante |

Contraseña sugerida: `Ark2026!` (cualquier contraseña funciona: el login es simulado).

## Qué incluye

- **Dashboard**: indicadores (abiertos, seguimiento, entrevistas) y alertas que solo aparecen si hay pendientes
  (vencidos, críticos, revisión conjunta, dictámenes); casos recientes; estado, distribución y categorías.
- **Bandeja de Casos**: búsqueda y filtros por curso, estado, prioridad, plazo y año.
- **Plazo de 15 días corridos** por caso, con semáforo en 3 bloques de 5 días (verde, amarillo, rojo) y vencidos.
- **Detalle del caso**: participantes por rol (Afectado/a, Involucrado/a, Testigo), dictamen de Convivencia,
  notas de Dirección (visto bueno, observación, revisión conjunta) y bitácora de entrevistas.
- **Nuevo Caso**: curso, estudiantes y adultos (familiares, docentes, personal) con su rol.
- **Hoja de Vida** longitudinal: historial propio, antecedentes de familia, adultos vinculados por alumno,
  ingreso de estudiantes y simulación de promoción/repitencia.
- **Usuarios y Permisos**: 15 permisos granulares, perfiles base, edición por usuario y desactivación de acceso.
- **Carga masiva**: alumnos con sus apoderados (opcionales) y personal desde Excel (.xlsx), CSV o celdas
  pegadas, con plantilla, reconocimiento de columnas y vista previa con validación antes de importar.
- **Accesibilidad**: textos mínimos de 13 px y selector de tamaño de letra hasta 125 %.

## Estructura

```
src/
  data/seed.ts          datos de ejemplo (84 estudiantes, 21 casos de conducta 2025–2026, familias, usuarios)
  lib/store.tsx         estado global, persistencia en localStorage y navegación
  lib/permissions.ts    catálogo de permisos y perfiles base
  lib/plazo.ts          plazo de resolución y semáforo
  lib/courses.ts        los 14 cursos (letra A)
  lib/importer.ts       lectura de Excel/CSV y validación de la carga masiva
  lib/config.ts         nombre del establecimiento mostrado en la interfaz
  components/           diseño general, formularios y elementos reutilizables
  pages/                Dashboard, Bandeja, Detalle, Nuevo Caso, Hoja de Vida, Usuarios, Carga masiva
docs/
  DESCRIPCION-DEL-SISTEMA.md
```
