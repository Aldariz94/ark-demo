# A.R.K. — Accompaniment, Record & Knowledge System

Demo interactiva de alta fidelidad (React + TypeScript + Tailwind CSS) para la gestión de
convivencia escolar de un colegio de Prekínder a 4° Medio. Funciona **100 % en el navegador**:
no requiere backend ni base de datos; los datos de ejemplo se guardan en `localStorage`.

Descripción completa de pantallas, campos, permisos y reglas: [docs/DESCRIPCION-DEL-SISTEMA.md](docs/DESCRIPCION-DEL-SISTEMA.md).

## Ver la demo en su PC (sin instalar nada)

Abra `deploy/ARK-demo.html` con doble clic (Chrome, Edge o Firefox). Es un único archivo
autocontenido; funciona sin internet. Para regenerarlo: `npm run build:local` (sale en `dist-local/`).

## Ejecutar en local (desarrollo)

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera la carpeta dist/ lista para publicar
npm run preview    # prueba local del build
```

## Publicar en Hostinger (subdominio)

1. En hPanel → **Dominios → Subdominios**, cree el subdominio (ej. `ark.sucolegio.cl`).
   Hostinger crea una carpeta como `public_html/ark/` (o `domains/…/public_html`).
2. Ejecute `npm run build`.
3. Abra el **Administrador de archivos** del subdominio y suba **el contenido** de `dist/`
   (no la carpeta `dist` en sí): `index.html`, `favicon.svg`, `.htaccess` y la carpeta `assets/`.
   - Si el archivo `.htaccess` no aparece, active "Mostrar archivos ocultos".
4. Abra el subdominio en el navegador. Listo.

> Atajo: `deploy/ark-dist.zip` contiene un build ya generado. Súbalo al Administrador de archivos
> de Hostinger y use "Extraer" dentro de la carpeta del subdominio.

El build usa rutas relativas (`base: './'`) y navegación con hash (`#/tickets`), por lo que
funciona en cualquier subdominio o subcarpeta sin configuración adicional del servidor.

## Casos y plazo de resolución

Cada registro se llama **caso** y se identifica por su fecha de apertura y un N° correlativo único.
Todo caso tiene un **plazo máximo de 15 días corridos** desde su apertura (`src/lib/plazo.ts`,
constante `PLAZO_DIAS`). El plazo se divide en 3 bloques de 5 días con colores (semáforo):
**verde** quedan 11–15 días, **amarillo** 6–10 días, **rojo** 0–5 días y **rojo intenso** vencido.
Cada caso de las listas (Dashboard, Bandeja, Hoja de Vida) muestra "Quedan N días" con su color y una
franja lateral del mismo color; el detalle muestra una barra con el día actual y la fecha límite; el
dashboard tiene la tarjeta **Vencidos** (con los urgentes) y la bandeja un filtro **Plazo** con la
cantidad de casos de cada bloque. Al cerrar
un caso se registra en cuántos días se resolvió y si fue dentro o fuera de plazo.

## Estudiantes y adultos vinculados

En **Hoja de Vida → Nuevo estudiante** se ingresa un alumno (nombres, primer y segundo apellido, RUT, curso y
fecha de nacimiento opcional) junto a **todos los adultos vinculados que se necesiten**. Cada adulto tiene un
**parentesco** (madre, padre, abuelo/a, tío/a, hermano/a, tutor/a legal, otro familiar u otro adulto) y se
indica si es **apoderado/a titular, suplente o no es apoderado/a**. Desde la ficha del alumno se pueden agregar
más adultos en cualquier momento ("Agregar adulto"), y también al crear un caso o registrar una entrevista.
Ejemplo incluido: el abuelo de un alumno (no es apoderado ni padre) increpa a una estudiante; el caso aparece en
"Antecedentes de Apoderados / Familia" de su nieto sin afectar su historial propio.

## Tamaño de letra

Textos base más grandes (secundarios 13 px, normales 15 px, mínimo 13 px en toda la interfaz). En la barra
superior hay un selector **A / A / A** (normal 100 %, grande 112,5 %, extra 125 %) que agranda toda la
interfaz y queda guardado en el navegador de cada usuario.

## Logo del colegio

La barra lateral y la pantalla de acceso muestran un espacio reservado ("LOGO") para el logo del colegio
(componente `src/components/SchoolLogo.tsx`).

## Acceso (login de demostración)

La pantalla de inicio de sesión viene con los datos ya completados; basta con presionar **Ingresar**:

- Correo: `direccion@colegio.example` (Directora, Ana María Valdés Rivas)
- Otros: `convivencia@…` (Encargada), `inspectorgeneral@…` (Inspector General), `inspectoria@…` (Inspector)
- Contraseña: `Ark2026!`

El login es simulado: acepta cualquier contraseña y entra con el usuario cuyo correo coincida
(también sirven `convivencia@colegio.example` e `inspectoria@colegio.example`).
La sesión se mantiene al recargar; el botón **Salir** vuelve a la pantalla de acceso.

## Guion sugerido para la demo

1. **Directora** → Dashboard: KPIs, alerta de casos críticos, distribución por nivel/curso.
2. Aviso **"Nuevos dictámenes de Convivencia"** → abrir el caso. Arriba se ven los **participantes agrupados
   por rol** (Afectado/a, Involucrado/a, Testigo), estudiantes y adultos/apoderados. El **dictamen** lo emite
   Convivencia Escolar (Encargada o Inspector General); la Directora no lo modifica: agrega una
   **Nota de Dirección** (*Visto bueno* u *Observación*) o una alerta **Revisar en conjunto**, que la
   Encargada ve en su dashboard y marca como realizada. Agregar también una **entrevista** a la bitácora.
3. Clic en la estudiante afectada → **Hoja de Vida**: el caso de 2025 aparece como
   "6° Básico A - 2025" y el actual como "7° Básico A - 2026". Ver la pestaña
   **Antecedentes de Apoderados / Familia** (conflicto de su apoderada con una docente,
   separado del historial propio).
4. **Simular Promoción de Año Escolar** → sube de curso y conserva todo su historial
   (botón "Revertir último cambio" para deshacer). En 8° Básico A hay un caso de **repitencia**.
5. **Nuevo Caso**: curso, alumnos con rol (Afectado/a, Involucrado/a, Testigo) y
   un apoderado creado al vuelo, vinculado como "Apoderado/a de: …".
6. Cambiar a **Inspector / Informante** en "Ver como": solo ve Bandeja + Nuevo Caso, y solo
   sus propios reportes; los lineamientos y entrevistas aparecen como reservados.
7. Cambiar a **Encargada de Convivencia**: gestiona casos y entrevistas y **emite dictámenes** (botón "Emitir dictamen"), pero en
   Usuarios y Permisos la matriz es de solo lectura y no puede eliminar usuarios.
8. Volver a **Directora** → Usuarios y Permisos: botón **Permisos** de un usuario para agregar o quitar permisos, y comprobar
   el efecto al cambiar de usuario.
9. **Restablecer datos demo** deja todo como al inicio.

## Estructura

```
src/
  data/seed.ts          datos de ejemplo (84 estudiantes, 20 incidentes de conducta 2025–2026, adultos, usuarios)
  lib/store.tsx         estado global + persistencia localStorage + router por hash
  lib/permissions.ts    catálogo de permisos y perfiles base
  lib/courses.ts        los 14 cursos fijos (letra A)
  lib/config.ts         nombre del establecimiento mostrado en la interfaz
  components/           layout (barra lateral, selector de usuario), UI reutilizable
  pages/                Dashboard, Bandeja, Detalle, Nuevo Caso, Hoja de Vida, Usuarios
```

Todos los nombres, RUT y casos son ficticios.
