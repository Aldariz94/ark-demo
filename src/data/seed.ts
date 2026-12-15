import type {
  Adult,
  ApoderadoTipo,
  Parentesco,
  CourseYear,
  DB,
  Estado,
  InterviewTipo,
  Prioridad,
  RespuestaTipo,
  Rol,
  Student,
  Ticket,
  User,
} from '../types';
import { COURSES, courseLabel } from '../lib/courses';
import { PERFIL_TEMPLATES } from '../lib/permissions';
import { formatRut, toISODate } from '../lib/utils';

export const DB_VERSION = 16;

/* ---------- PRNG determinista para datos reproducibles ---------- */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOMBRES_F = ['Sofía', 'Isidora', 'Florencia', 'Agustina', 'Emilia', 'Trinidad', 'Josefa', 'Antonella', 'Martina', 'Catalina', 'Valentina', 'Fernanda', 'Constanza', 'Amanda', 'Maite', 'Javiera', 'Ignacia', 'Rocío', 'Colomba', 'Renata', 'Magdalena', 'Antonia', 'Paz', 'Julieta'];
const NOMBRES_M = ['Benjamín', 'Vicente', 'Martín', 'Matías', 'Joaquín', 'Agustín', 'Tomás', 'Cristóbal', 'Maximiliano', 'Lucas', 'Gaspar', 'Felipe', 'Diego', 'José Tomás', 'Bastián', 'Alonso', 'Santiago', 'Ignacio', 'Clemente', 'Facundo', 'Emiliano', 'Juan Pablo', 'Mateo', 'León'];
const SEGUNDOS_F = ['Ignacia', 'Paz', 'Belén', 'Isabel', 'Javiera', 'Antonia', 'Francisca', 'Victoria', 'Andrea', 'María'];
const SEGUNDOS_M = ['Ignacio', 'Andrés', 'Alonso', 'José', 'Esteban', 'Francisco', 'Nicolás', 'Alberto', 'Antonio', 'Manuel'];
const APELLIDOS = ['González', 'Muñoz', 'Rojas', 'Díaz', 'Pérez', 'Soto', 'Contreras', 'Silva', 'Martínez', 'Sepúlveda', 'Morales', 'Rodríguez', 'López', 'Fuentes', 'Hernández', 'Torres', 'Araya', 'Flores', 'Espinoza', 'Valenzuela', 'Castillo', 'Tapia', 'Reyes', 'Gutiérrez', 'Castro', 'Pizarro', 'Álvarez', 'Vásquez', 'Sánchez', 'Fernández', 'Carrasco', 'Cortés', 'Herrera', 'Núñez', 'Jara', 'Vergara', 'Rivera', 'Figueroa', 'Riquelme', 'Navarro', 'Aguilera', 'Bravo', 'Cárdenas', 'Vidal', 'Saavedra', 'Orellana', 'Guzmán', 'Bustos'];

export const STUDENTS_PER_COURSE = 6;

/* ---------- Usuarios ---------- */
function seedUsers(): User[] {
  return [
    {
      id: 'u1',
      nombres: 'Ana María',
      apellido1: 'Valdés',
      apellido2: 'Rivas',
      nombre: 'Ana María Valdés Rivas',
      cargo: 'Directora',
      email: 'direccion@colegio.example',
      perfil: 'Directora',
      permissions: [...PERFIL_TEMPLATES.Directora],
      activo: true,
    },
    {
      id: 'u2',
      nombres: 'Carolina',
      apellido1: 'Fuentes',
      apellido2: 'Ibáñez',
      nombre: 'Carolina Fuentes Ibáñez',
      cargo: 'Encargada de Convivencia Escolar',
      email: 'convivencia@colegio.example',
      perfil: 'Encargada de Convivencia',
      permissions: [...PERFIL_TEMPLATES['Encargada de Convivencia']],
      activo: true,
    },
    {
      id: 'u3',
      nombres: 'Jorge',
      apellido1: 'Muñoz',
      apellido2: 'Castillo',
      nombre: 'Jorge Muñoz Castillo',
      cargo: 'Inspector de Patio',
      email: 'inspectoria@colegio.example',
      perfil: 'Inspector / Informante',
      permissions: [...PERFIL_TEMPLATES['Inspector / Informante']],
      activo: true,
    },
    {
      id: 'u6',
      nombres: 'Patricio',
      apellido1: 'Lagos',
      apellido2: 'Vera',
      nombre: 'Patricio Lagos Vera',
      cargo: 'Inspector General',
      email: 'inspectorgeneral@colegio.example',
      perfil: 'Inspector General',
      permissions: [...PERFIL_TEMPLATES['Inspector General']],
      activo: true,
    },
    {
      id: 'u4',
      nombres: 'Daniela',
      apellido1: 'Rojas',
      apellido2: 'Méndez',
      nombre: 'Daniela Rojas Méndez',
      cargo: 'Psicóloga',
      email: 'psicologia@colegio.example',
      perfil: 'Personalizado',
      permissions: ['dashboard.view', 'casos.create', 'casos.view_own', 'casos.view_all', 'interviews.manage', 'students.view'],
      activo: true,
    },
    {
      id: 'u5',
      nombres: 'Roberto',
      apellido1: 'Alarcón',
      apellido2: 'Fierro',
      nombre: 'Roberto Alarcón Fierro',
      cargo: 'Profesor Jefe 5° Básico A',
      email: 'ralarcon@colegio.example',
      perfil: 'Inspector / Informante',
      permissions: [...PERFIL_TEMPLATES['Inspector / Informante']],
      activo: true,
    },
  ];
}

/* ---------- Estudiantes ---------- */
function seedStudents(cy: number): Student[] {
  const rand = mulberry32(20250301);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const used = new Set<string>();
  const students: Student[] = [];

  COURSES.forEach((_, ci) => {
    for (let n = 0; n < STUDENTS_PER_COURSE; n++) {
      const female = (n + ci) % 2 === 0;
      let nombres = '';
      let apellidos = '';
      do {
        nombres = female ? `${pick(NOMBRES_F)} ${pick(SEGUNDOS_F)}` : `${pick(NOMBRES_M)} ${pick(SEGUNDOS_M)}`;
        apellidos = `${pick(APELLIDOS)} ${pick(APELLIDOS)}`;
      } while (used.has(nombres + apellidos) || apellidos.split(' ')[0] === apellidos.split(' ')[1]);
      used.add(nombres + apellidos);

      const birthYear = cy - 5 - ci;
      const birth = new Date(birthYear, Math.floor(rand() * 12), 1 + Math.floor(rand() * 27));
      const rutNum = 19_000_000 + (birthYear - 2000) * 380_000 + Math.floor(rand() * 320_000);

      const history: CourseYear[] = [];
      if (ci > 0) history.push({ year: cy - 1, courseIndex: ci - 1, situacion: 'Promovido/a' });
      history.push({ year: cy, courseIndex: ci, situacion: 'Matriculado/a' });

      students.push({
        id: `s${ci}_${n}`,
        rut: formatRut(rutNum),
        nombres,
        apellidos,
        fechaNacimiento: toISODate(birth),
        history,
        egresado: false,
      });
    }
  });

  // Caso de repitencia: 8° Básico A el año anterior y nuevamente este año
  const rep = students.find((s) => s.id === 's9_5');
  if (rep) {
    rep.history = [
      { year: cy - 1, courseIndex: 9, situacion: 'Repitente' },
      { year: cy, courseIndex: 9, situacion: 'Matriculado/a' },
    ];
  }
  return students;
}

/* ---------- Adultos (funcionarios y apoderados) ---------- */
function seedAdults(students: Student[]): Adult[] {
  const st = (id: string) => students.find((s) => s.id === id)!;
  // Los apellidos de los familiares se derivan de los del estudiante para que sean coherentes.
  const fam = (
    id: string,
    studentId: string,
    nombre: string,
    parentesco: Parentesco,
    otroApellido: string,
    apoderado: ApoderadoTipo | undefined,
    telefono: string,
  ): Adult => {
    const [a1, a2] = st(studentId).apellidos.split(' ');
    const apellido = parentesco === 'Madre' || parentesco === 'Abuelo/a' ? a2 : a1;
    return { id, nombre: `${nombre} ${apellido} ${otroApellido}`, tipo: 'Familiar', parentesco, apoderado, telefono, linkedStudentId: studentId };
  };
  return [
    { id: 'a1', nombre: 'Andrea Salinas Peña', tipo: 'Docente', detalle: 'Profesora de Lenguaje · Profesora Jefe 7° Básico A', rut: formatRut(13_482_117) },
    { id: 'a2', nombre: 'Rodrigo Vergara Lillo', tipo: 'Docente', detalle: 'Profesor de Educación Física', rut: formatRut(15_220_904) },
    { id: 'a3', nombre: 'Patricia Morales Cid', tipo: 'Asistente de la Educación', detalle: 'Asistente de aula 1° Ciclo', rut: formatRut(12_771_350) },
    { id: 'a4', nombre: 'Luis Cárcamo Toro', tipo: 'Otro personal', detalle: 'Auxiliar de servicios', rut: formatRut(10_985_442) },
    fam('a5', 's8_2', 'Claudia', 'Madre', 'Vidal', 'Titular', '+56 9 8123 4471'),
    fam('a6', 's3_1', 'Marcelo', 'Padre', 'Ortiz', 'Titular', '+56 9 7766 1290'),
    fam('a7', 's11_0', 'Verónica', 'Madre', 'Araya', 'Titular', '+56 9 9455 0032'),
    { id: 'a8', nombre: 'Francisco Bravo Lagos', tipo: 'Docente', detalle: 'Profesor de Matemática · Profesor Jefe 2° Medio A', rut: formatRut(16_330_871) },
    { id: 'a9', nombre: 'Ximena Contreras Leiva', tipo: 'Directivo', detalle: 'Jefa de UTP', rut: formatRut(11_604_228) },
    fam('a10', 's8_0', 'Gloria', 'Madre', 'Espinoza', 'Titular', '+56 9 6234 8810'),
    { id: 'a11', nombre: 'Fernanda Olivares Soto', tipo: 'Docente', detalle: 'Educadora de Párvulos Prekínder A', rut: formatRut(17_905_663) },
    fam('a12', 's1_2', 'Javiera', 'Madre', 'Bustos', 'Titular', '+56 9 5012 7744'),
    fam('a13', 's1_4', 'Cristián', 'Padre', 'Reyes', 'Titular', '+56 9 8890 1123'),
    // Más de un adulto por estudiante: padre suplente y abuelo de Agustina (s8_0)
    fam('a14', 's8_0', 'Rodrigo', 'Padre', 'Saavedra', 'Suplente', '+56 9 7345 2290'),
    fam('a15', 's8_0', 'Hernán', 'Abuelo/a', 'Pérez', undefined, '+56 9 6611 0457'),
    // Abuelo que no es apoderado ni padre (caso de ejemplo)
    fam('a16', 's6_3', 'Osvaldo', 'Abuelo/a', 'Cofré', undefined, '+56 9 9120 3345'),
    fam('a17', 's6_3', 'Daniela', 'Madre', 'Fuenzalida', 'Titular', '+56 9 8456 7712'),
  ];
}

/* ---------- Tickets ---------- */
interface InterviewDef {
  d: number; // días después del incidente
  tipo: InterviewTipo;
  ent: string; // 's:8:0' estudiante · 'a:a10' adulto · texto libre
  motivo: string;
  resumen: string;
  acuerdos: string;
  by: string;
}

interface TicketDef {
  date: Date;
  course: number;
  cat: string;
  titulo: string;
  desc: string;
  lugar: string;
  prio: Prioridad;
  estado: Estado;
  /** Días desde la apertura hasta el cierre (solo casos cerrados; por defecto 9). */
  cerrado?: number;
  by: string;
  st: [number, number, Rol][];
  ad: [string, Rol][];
  dic?: {
    d: number;
    conclusion: string;
    medidas: string;
    resp?: { d: number; tipo: RespuestaTipo; text: string; res?: number; acuerdo?: string }[];
  }[];
  en?: InterviewDef[];
}

function buildTickets(cy: number, students: Student[], adults: Adult[], users: User[]): Ticket[] {
  const now = new Date();
  const py = cy - 1;
  const ago = (days: number, h = 10, m = 15) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const fixed = (y: number, mo: number, day: number, h = 11, m = 0) => new Date(y, mo - 1, day, h, m);
  const clamp = (d: Date) => (d.getTime() > now.getTime() - 3600_000 ? new Date(now.getTime() - 3600_000) : d);
  const user = (id: string) => users.find((u) => u.id === id)!;
  const sid = (c: number, n: number) => `s${c}_${n}`;
  const studentById = (id: string) => students.find((s) => s.id === id)!;
  const resolveEnt = (e: string) => {
    if (e.startsWith('s:')) {
      const [, c, n] = e.split(':');
      const s = studentById(sid(Number(c), Number(n)));
      return `${s.nombres} ${s.apellidos}`;
    }
    if (e.startsWith('a:')) {
      const a = adults.find((x) => x.id === e.slice(2))!;
      return `${a.nombre} (${a.tipo})`;
    }
    return e;
  };
  const labelFor = (studentId: string, year: number) => {
    const s = studentById(studentId);
    const h = s.history.find((x) => x.year === year) ?? s.history[s.history.length - 1];
    return courseLabel(h.courseIndex, year);
  };

  const defs: TicketDef[] = [
    {
      date: fixed(py, 4, 8, 13, 40), course: 7, cat: 'Ciberacoso', prio: 'Alta', estado: 'Cerrado', cerrado: 14, by: 'u2',
      titulo: 'Ciberacoso en grupo de WhatsApp del curso',
      desc: 'Se detectan mensajes ofensivos y stickers editados con la imagen de una estudiante, difundidos en el grupo de WhatsApp del curso. La apoderada aporta capturas de pantalla.',
      lugar: 'Redes sociales / fuera del establecimiento',
      st: [[8, 0, 'Afectado/a'], [8, 1, 'Involucrado/a'], [8, 3, 'Involucrado/a'], [8, 4, 'Testigo']], ad: [['a10', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Se acredita ciberacoso entre pares conforme al Reglamento Interno. Dos estudiantes reconocen la autoría del montaje difundido en el grupo del curso.', medidas: 'Activar protocolo de ciberacoso; acompañamiento psicológico a la estudiante afectada; medida formativa y disculpas reparatorias de los involucrados; citación de apoderados en 48 horas.', resp: [{ d: 2, tipo: 'Visto bueno', text: 'Dirección toma conocimiento y está de acuerdo con lo propuesto. Importante priorizar la contención de la estudiante afectada.' }] },
        { d: 12, conclusion: 'Medidas cumplidas. No se registran nuevos episodios en las últimas dos semanas.', medidas: 'Cierre del caso con monitoreo preventivo durante el semestre.', resp: [{ d: 13, tipo: 'Observación', text: 'Conforme con el cierre. Como sugerencia, sería bueno reforzar la unidad de ciudadanía digital en Orientación para todo el curso.' }] },
      ],
      en: [
        { d: 1, tipo: 'Alumno', ent: 's:8:0', motivo: 'Contención y relato de los hechos', resumen: 'La estudiante relata sentirse expuesta y avergonzada. Identifica a dos compañeros como autores del montaje.', acuerdos: 'Acompañamiento semanal con Psicología. Se resguarda su identidad en el curso.', by: 'u2' },
        { d: 2, tipo: 'Apoderado', ent: 'a:a10', motivo: 'Información del protocolo', resumen: 'Se informa a la apoderada las medidas adoptadas. Manifiesta conformidad y aporta nuevas capturas.', acuerdos: 'Reunión de seguimiento en 15 días.', by: 'u2' },
        { d: 3, tipo: 'Alumno', ent: 's:8:1', motivo: 'Descargos', resumen: 'Reconoce haber creado el sticker "como broma". Muestra arrepentimiento.', acuerdos: 'Medida formativa: trabajo de reflexión sobre convivencia digital y disculpas reparatorias.', by: 'u2' },
      ],
    },
    {
      date: fixed(py, 6, 17, 10, 20), course: 9, cat: 'Agresión física', prio: 'Alta', estado: 'Cerrado', cerrado: 2, by: 'u3',
      titulo: 'Agresión física durante el recreo',
      desc: 'Durante el segundo recreo se produce un empujón y golpe de puño entre estudiantes de 8° Básico. El inspector separa a los estudiantes y los deriva a Convivencia.',
      lugar: 'Patio central',
      st: [[9, 5, 'Involucrado/a'], [10, 2, 'Afectado/a']], ad: [['a4', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Falta gravísima acreditada: agresión física con lesión leve durante el recreo.', medidas: 'Suspensión de 2 días, medida formativa y carta informativa a ambas familias.', resp: [{ d: 1, tipo: 'Revisar en conjunto', res: 2, acuerdo: 'Se reemplaza la suspensión por medida formativa y trabajo comunitario; se cierra el caso.', text: 'Propongo que revisemos juntas la suspensión antes de comunicarla, considerando el proceso del estudiante.' }] },
      ],
      en: [
        { d: 0, tipo: 'Alumno', ent: 's:10:2', motivo: 'Constatación y relato', resumen: 'Presenta enrojecimiento en pómulo. Se completa registro de accidente y se informa al apoderado.', acuerdos: 'Seguimiento por Inspectoría.', by: 'u2' },
        { d: 1, tipo: 'Docente', ent: 'a:a4', motivo: 'Testimonio', resumen: 'El auxiliar confirma que la agresión fue iniciada por el estudiante involucrado.', acuerdos: '—', by: 'u2' },
      ],
    },
    {
      date: fixed(py, 8, 22, 13, 5), course: 3, cat: 'Conflicto entre pares', prio: 'Baja', estado: 'Cerrado', cerrado: 1, by: 'u3',
      titulo: 'Conflicto en comedor por colación',
      desc: 'Estudiante de 2° Básico refiere que un compañero le quitó la colación. Se media la situación en el momento.',
      lugar: 'Comedor',
      st: [[4, 1, 'Afectado/a']], ad: [['a3', 'Testigo']],
    },
    {
      date: fixed(py, 11, 12, 11, 45), course: 7, cat: 'Acoso escolar', prio: 'Media', estado: 'Cerrado', by: 'u3',
      titulo: 'Burlas reiteradas en clase de Educación Física',
      desc: 'El profesor de Educación Física informa burlas reiteradas hacia un estudiante durante actividades deportivas.',
      lugar: 'Gimnasio',
      st: [[8, 5, 'Afectado/a'], [8, 0, 'Testigo']], ad: [['a2', 'Testigo']],
    },
    /* ---------------- Año en curso ---------------- */
    {
      date: ago(1, 13, 20), course: 6, cat: 'Conflicto adulto – estudiante', prio: 'Alta', estado: 'Abierto', by: 'u3',
      titulo: 'Abuelo de un alumno increpa y toma del brazo a una estudiante en la salida',
      desc: 'A la salida, el abuelo de un estudiante (quien suele retirarlo, pero no es su apoderado) increpa a una compañera de su nieto, acusándola de molestarlo, y la toma del brazo. Inspectoría interviene y acompaña a la estudiante.',
      lugar: 'Acceso principal',
      st: [[6, 4, 'Afectado/a']], ad: [['a16', 'Involucrado/a'], ['a4', 'Testigo']],
    },
    {
      date: fixed(py, 9, 2, 10, 5), course: 12, cat: 'Deshonestidad académica', prio: 'Media', estado: 'Cerrado', by: 'u3',
      titulo: 'Copia en prueba de Química usando celular',
      desc: 'Durante la prueba de Química el docente sorprende a un estudiante consultando respuestas en su celular. Se retira la prueba y el dispositivo.',
      lugar: 'Sala 3° Medio A',
      st: [[13, 4, 'Involucrado/a']], ad: [['a9', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Falta grave: deshonestidad académica en evaluación, reconocida por el estudiante.', medidas: 'Nueva evaluación en otra fecha según Reglamento de Evaluación; trabajo reflexivo sobre honestidad; registro en hoja de vida.', resp: [{ d: 2, tipo: 'Visto bueno', text: 'Conforme con lo propuesto, privilegiando el sentido formativo.' }] },
      ],
      en: [{ d: 1, tipo: 'Alumno', ent: 's:13:4', motivo: 'Descargos', resumen: 'Reconoce la falta y explica que estaba bajo presión por sus notas.', acuerdos: 'Rendir nueva evaluación y apoyo de UTP en planificación de estudio.', by: 'u2' }],
    },
    {
      date: ago(16, 11, 40), course: 10, cat: 'Salida sin autorización', prio: 'Alta', estado: 'En seguimiento', by: 'u3',
      titulo: 'Salida del establecimiento sin autorización en horario de clases',
      desc: 'Dos estudiantes salen del colegio por el portón de servicio durante el tercer bloque y regresan 40 minutos después. Son detectados en el control de asistencia.',
      lugar: 'Portón de servicio',
      st: [[10, 0, 'Involucrado/a'], [10, 4, 'Involucrado/a']], ad: [['a4', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Falta grave: abandono del establecimiento sin autorización, con riesgo para la seguridad de las estudiantes.', medidas: 'Citación de apoderados; medida formativa; refuerzo del control en portón de servicio.', resp: [{ d: 2, tipo: 'Visto bueno', text: 'De acuerdo. Pido además revisar con Inspectoría el control del portón de servicio.' }] },
      ],
      en: [{ d: 2, tipo: 'Apoderado', ent: 'Apoderados de ambas estudiantes', motivo: 'Información de la falta', resumen: 'Se informa la situación y los riesgos. Las familias se comprometen a reforzar la norma en casa.', acuerdos: 'Firma de compromiso de las estudiantes.', by: 'u2' }],
    },
    {
      date: ago(7, 10, 15), course: 11, cat: 'Uso indebido de celular', prio: 'Alta', estado: 'Abierto', by: 'u3',
      titulo: 'Grabación y difusión de video de docente sin consentimiento',
      desc: 'Una estudiante graba al profesor durante la clase y el video circula en redes sociales con comentarios burlescos.',
      lugar: 'Sala 2° Medio A / redes sociales',
      st: [[11, 3, 'Involucrado/a'], [11, 5, 'Testigo']], ad: [['a8', 'Afectado/a']],
    },
    {
      date: ago(2, 8, 5), course: 4, cat: 'Agresión física', prio: 'Media', estado: 'Abierto', by: 'u3',
      titulo: 'Golpes reiterados a compañera en la fila de ingreso',
      desc: 'Un estudiante golpea reiteradamente en la espalda a una compañera mientras esperan en la fila de ingreso a la sala.',
      lugar: 'Pasillo 1° Ciclo',
      st: [[4, 2, 'Afectado/a'], [4, 5, 'Involucrado/a']], ad: [['a3', 'Testigo']],
    },
    {
      date: ago(240, 12, 10), course: 8, cat: 'Conflicto entre pares', prio: 'Media', estado: 'Cerrado', cerrado: 19, by: 'u3',
      titulo: 'Discusión y empujones al cambio de hora',
      desc: 'Dos estudiantes discuten y se empujan al cambio de hora. Se conversa con ambos en Inspectoría.',
      lugar: 'Pasillo 2° piso',
      st: [[8, 0, 'Involucrado/a'], [8, 2, 'Afectado/a']], ad: [],
      en: [{ d: 1, tipo: 'Alumno', ent: 's:8:0', motivo: 'Mediación', resumen: 'Ambos estudiantes reconocen la falta y se disculpan.', acuerdos: 'Compromiso de buena convivencia.', by: 'u2' }],
    },
    {
      date: ago(22, 19, 30), course: 8, cat: 'Conflicto apoderado – funcionario', prio: 'Alta', estado: 'En seguimiento', by: 'u2',
      titulo: 'Apoderada increpa a docente en reunión de apoderados',
      desc: 'Durante la reunión de apoderados, una apoderada increpa verbalmente y en tono amenazante a la profesora jefe frente a otros apoderados.',
      lugar: 'Sala 7° Básico A',
      st: [], ad: [['a10', 'Involucrado/a'], ['a1', 'Afectado/a']],
      dic: [
        { d: 2, conclusion: 'La apoderada transgrede el deber de trato respetuoso hacia una funcionaria, establecido en el Reglamento Interno.', medidas: 'Citación de la apoderada a entrevista; registro en ficha; mediación posterior con la docente.', resp: [
          { d: 2, tipo: 'Revisar en conjunto', res: 3, text: 'Dada la gravedad del hecho, revisemos en conjunto si la citación la realiza Dirección. Todo mi respaldo a la docente.' },
          { d: 14, tipo: 'Observación', text: 'La apoderada asistió y presentó disculpas. Mantener la mediación con la docente antes de cerrar el caso.' },
        ] },
      ],
      en: [
        { d: 1, tipo: 'Docente', ent: 'a:a1', motivo: 'Contención a funcionaria', resumen: 'La profesora relata la situación y manifiesta sentirse afectada.', acuerdos: 'Apoyo del equipo directivo; no quedará sola en próximas reuniones.', by: 'u2' },
        { d: 6, tipo: 'Apoderado', ent: 'a:a10', motivo: 'Citación de Dirección', resumen: 'La apoderada explica molestia por notas de su hija. Reconoce que su reacción no fue adecuada.', acuerdos: 'Canalizar inquietudes por conducto regular (profesora jefe → UTP).', by: 'u1' },
      ],
    },
    {
      date: ago(3, 16, 50), course: 8, cat: 'Ciberacoso', prio: 'Crítica', estado: 'Abierto', by: 'u3',
      titulo: 'Amenazas por redes sociales tras partido de fútbol',
      desc: 'Estudiante recibe mensajes amenazantes por Instagram de un estudiante de 8° Básico luego de un partido del taller de fútbol. La familia teme por su seguridad a la salida.',
      lugar: 'Redes sociales / fuera del establecimiento',
      st: [[8, 0, 'Afectado/a'], [9, 1, 'Involucrado/a']], ad: [['a10', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Las amenazas reiteradas por Instagram configuran posible ciberacoso, con riesgo para la integridad de la estudiante afectada a la salida del colegio.', medidas: 'Acompañamiento en la salida por Inspectoría; citación a ambas familias esta semana; resguardo de evidencia; evaluar denuncia si las amenazas persisten.' },
      ],
      en: [{ d: 1, tipo: 'Alumno', ent: 's:8:0', motivo: 'Relato y contención', resumen: 'La estudiante muestra los mensajes y relata temor. Se resguarda evidencia.', acuerdos: 'Acompañamiento a la salida por Inspectoría durante la semana.', by: 'u2' }],
    },
    {
      date: ago(5, 11, 20), course: 9, cat: 'Agresión verbal', prio: 'Alta', estado: 'En seguimiento', by: 'u3',
      titulo: 'Agresión verbal y amenaza en sala de clases',
      desc: 'Estudiante insulta y amenaza a un compañero luego de una discusión por trabajo grupal. La docente detiene la clase.',
      lugar: 'Sala 8° Básico A',
      st: [[9, 5, 'Involucrado/a'], [9, 0, 'Afectado/a']], ad: [],
      dic: [
        { d: 2, conclusion: 'Se constata reiteración de agresiones verbales del estudiante involucrado hacia el mismo compañero.', medidas: 'Carta de compromiso; derivación a Psicología; plan de apoyo conductual y cambio de puesto.' },
      ],
      en: [
        { d: 1, tipo: 'Alumno', ent: 's:9:0', motivo: 'Relato del estudiante afectado', resumen: 'Relata que no es la primera vez que recibe insultos de este compañero.', acuerdos: 'Cambio de puesto y seguimiento.', by: 'u2' },
        { d: 2, tipo: 'Apoderado', ent: 'Apoderado de estudiante involucrado', motivo: 'Información de medida', resumen: 'Se informa reiteración de faltas. Se considera el antecedente de repitencia y se propone plan de apoyo.', acuerdos: 'Derivación a Psicología y carta de compromiso.', by: 'u2' },
      ],
    },
    {
      date: ago(12, 10, 40), course: 0, cat: 'Conflicto entre pares', prio: 'Media', estado: 'Cerrado', cerrado: 3, by: 'u3',
      titulo: 'Mordedura entre párvulos durante juego libre',
      desc: 'Durante el juego libre un párvulo muerde a una compañera en el brazo. La educadora aplica primeros auxilios y comunica a la familia.',
      lugar: 'Patio de Educación Parvularia',
      st: [[0, 2, 'Afectado/a']], ad: [['a11', 'Testigo']],
    },
    {
      date: ago(12, 12, 55), course: 13, cat: 'Consumo de sustancias', prio: 'Alta', estado: 'En seguimiento', by: 'u3',
      titulo: 'Uso de vaporizador en baño de estudiantes',
      desc: 'Inspector sorprende a dos estudiantes utilizando vaporizador en el baño durante el recreo. Se retiene el dispositivo.',
      lugar: 'Baño de varones, 2° piso',
      st: [[13, 0, 'Involucrado/a'], [13, 2, 'Involucrado/a']], ad: [],
      dic: [
        { d: 1, conclusion: 'Falta grave: consumo de vaporizador en dependencias del establecimiento.', medidas: 'Protocolo de prevención de consumo; entrevista con familias; taller SENDA para el curso.', resp: [{ d: 2, tipo: 'Visto bueno', text: 'De acuerdo, con enfoque preventivo y formativo.' }] },
      ],
      en: [{ d: 2, tipo: 'Apoderado', ent: 'Apoderados de ambos estudiantes', motivo: 'Información y compromiso', resumen: 'Se informa la falta y el enfoque preventivo. Ambas familias colaboran.', acuerdos: 'Firma de compromiso y taller preventivo.', by: 'u2' }],
    },
    {
      date: ago(13, 11, 0), course: 5, cat: 'Acoso escolar', prio: 'Media', estado: 'En seguimiento', by: 'u2',
      titulo: 'Exclusión reiterada en recreos',
      desc: 'Profesora jefe informa que una estudiante es excluida sistemáticamente de juegos y trabajos grupales por un grupo de compañeros.',
      lugar: 'Patio y sala de clases',
      st: [[5, 3, 'Afectado/a'], [5, 0, 'Involucrado/a'], [5, 4, 'Involucrado/a']], ad: [],
      en: [{ d: 2, tipo: 'Alumno', ent: 's:5:3', motivo: 'Escucha', resumen: 'La estudiante relata sentirse sola en recreos.', acuerdos: 'Intervención de Orientación en el curso sobre inclusión.', by: 'u2' }],
    },
    {
      date: ago(30, 14, 15), course: 10, cat: 'Daño a pertenencias', prio: 'Media', estado: 'Cerrado', cerrado: 6, by: 'u3',
      titulo: 'Daño a mochila y útiles escolares',
      desc: 'Estudiante encuentra su mochila rayada y con útiles dañados al volver de Educación Física.',
      lugar: 'Sala 1° Medio A',
      st: [[10, 2, 'Afectado/a']], ad: [],
    },
    {
      date: ago(6, 8, 50), course: 11, cat: 'Discriminación', prio: 'Crítica', estado: 'En seguimiento', by: 'u2',
      titulo: 'Denuncia de apoderada por comentarios discriminatorios',
      desc: 'Apoderada denuncia que su hijo ha recibido comentarios discriminatorios por su origen de parte de compañeros, incluyendo publicaciones en redes.',
      lugar: 'Sala 2° Medio A / redes sociales',
      st: [[11, 0, 'Afectado/a']], ad: [['a7', 'Testigo'], ['a8', 'Testigo']],
      dic: [
        { d: 1, conclusion: 'Se acreditan comentarios discriminatorios por origen, en sala y en redes sociales.', medidas: 'Activar protocolo de discriminación; intervención en el curso; informe de avance en 10 días hábiles.', resp: [{ d: 2, tipo: 'Revisar en conjunto', text: 'Me gustaría revisar en conjunto la intervención en el curso para incorporar al equipo de Pastoral, desde la dignidad de la persona propia de nuestro Proyecto Educativo.' }] },
      ],
      en: [
        { d: 1, tipo: 'Apoderado', ent: 'a:a7', motivo: 'Recepción de denuncia', resumen: 'La apoderada entrega capturas y relata episodios desde mayo.', acuerdos: 'Informe de avance en 10 días hábiles.', by: 'u2' },
        { d: 2, tipo: 'Docente', ent: 'a:a8', motivo: 'Antecedentes', resumen: 'El profesor jefe confirma comentarios en clases que fueron corregidos en el momento.', acuerdos: 'Consejo de curso sobre respeto y diversidad.', by: 'u2' },
      ],
    },
    {
      date: ago(0, 9, 5), course: 7, cat: 'Conducta disruptiva en aula', prio: 'Baja', estado: 'Abierto', by: 'u3',
      titulo: 'Conducta disruptiva reiterada en Matemática',
      desc: 'Estudiante interrumpe reiteradamente la clase, se levanta sin autorización y no sigue instrucciones de la docente.',
      lugar: 'Sala 6° Básico A',
      st: [[7, 2, 'Involucrado/a']], ad: [],
    },
    {
      date: ago(4, 13, 30), course: 6, cat: 'Hurto', prio: 'Media', estado: 'Abierto', by: 'u5',
      titulo: 'Pérdida de celular en sala de clases',
      desc: 'Estudiante informa que su celular desapareció de su mochila durante el almuerzo. Otra estudiante indica haber visto a un compañero cerca.',
      lugar: 'Sala 5° Básico A',
      st: [[6, 1, 'Afectado/a'], [6, 3, 'Testigo']], ad: [],
    },
    {
      date: ago(8, 13, 15), course: 1, cat: 'Conflicto entre apoderados', prio: 'Media', estado: 'En seguimiento', by: 'u3',
      titulo: 'Discusión entre apoderados a la salida',
      desc: 'Dos apoderados de Kínder A discuten en voz alta en la entrada del colegio por un conflicto entre sus hijos, frente a otros niños.',
      lugar: 'Acceso principal',
      st: [], ad: [['a12', 'Involucrado/a'], ['a13', 'Involucrado/a']],
      en: [{ d: 2, tipo: 'Apoderado', ent: 'a:a12', motivo: 'Mediación', resumen: 'Se recuerda el deber de trato respetuoso. Acepta mediación.', acuerdos: 'Mediación conjunta con ambos apoderados.', by: 'u2' }],
    },
  ];

  // orden cronológico para el número correlativo
  const sorted = [...defs].sort((a, b) => a.date.getTime() - b.date.getTime());

  return sorted.map((def, i) => {
    const year = def.date.getFullYear();
    const creator = user(def.by);
    const createdAt = new Date(def.date.getTime() + 25 * 60_000);
    const tid = `t${i + 1}`;
    const at = (days: number, h: number, m: number) => {
      const d = new Date(def.date);
      d.setDate(d.getDate() + days);
      d.setHours(h, m, 0, 0);
      return clamp(d).toISOString();
    };
    const director = user('u1');
    const rolOf = (ent: string): Rol | undefined => {
      if (ent.startsWith('s:')) {
        const [, c, n] = ent.split(':');
        return def.st.find(([cc, nn]) => cc === Number(c) && nn === Number(n))?.[2];
      }
      if (ent.startsWith('a:')) return def.ad.find(([id]) => id === ent.slice(2))?.[1];
      return undefined;
    };
    const encargada = user('u2');

    const t: Ticket = {
      id: tid,
      numero: i + 1,
      titulo: def.titulo,
      categoria: def.cat,
      descripcion: def.desc,
      lugar: def.lugar,
      prioridad: def.prio,
      estado: def.estado,
      fechaIncidente: toISODate(def.date),
      createdAt: clamp(createdAt).toISOString(),
      createdById: creator.id,
      createdByName: creator.nombre,
      courseIndex: def.course,
      year,
      students: def.st.map(([c, n, rol]) => ({ studentId: sid(c, n), rol, courseLabel: labelFor(sid(c, n), year) })),
      adults: def.ad.map(([adultId, rol]) => ({ adultId, rol })),
      dictamenes: (def.dic ?? []).map((dc, k) => ({
        id: `${tid}_dc${k}`,
        conclusion: dc.conclusion,
        medidas: dc.medidas,
        createdAt: at(dc.d, 12, 10 + k),
        authorId: encargada.id,
        authorName: encargada.nombre,
        authorCargo: encargada.cargo,
      })),
      interventions: (def.dic ?? []).flatMap((dc, k) =>
        (dc.resp ?? []).map((r, j) => ({
          id: `${tid}_iv${k}_${j}`,
          dictamenId: `${tid}_dc${k}`,
          tipo: r.tipo,
          text: r.text,
          createdAt: at(r.d, 17, 40 + j),
          authorId: director.id,
          authorName: director.nombre,
          authorCargo: director.cargo,
          ...(r.res !== undefined ? { resueltaAt: at(r.res, 16, 0), resueltaPor: encargada.nombre, acuerdo: r.acuerdo } : {}),
        })),
      ),
      interviews: (def.en ?? []).map((e, k) => {
        const r = user(e.by);
        return {
          id: `${tid}_en${k}`,
          tipo: e.tipo,
          entrevistado: resolveEnt(e.ent),
          fecha: at(e.d, 9 + ((k * 2) % 7), 30),
          responsableId: r.id,
          responsableName: r.nombre,
          motivo: e.motivo,
          resumen: e.resumen,
          acuerdos: e.acuerdos,
          rolEnCaso: rolOf(e.ent),
        };
      }),
      activity: [{ id: `${tid}_ac0`, at: clamp(createdAt).toISOString(), userName: creator.nombre, text: 'Caso creado' }],
    };
    // Caso cerrado tras revisión conjunta (acuerdo que indica cierre)
    const cierreConjunto = (def.dic ?? []).flatMap((dc) => dc.resp ?? []).find((r) => r.res !== undefined && r.acuerdo?.includes('se cierra'));
    if (cierreConjunto && def.estado === 'Cerrado') {
      t.cierre = { tipo: 'Revisión conjunta', at: at(cierreConjunto.res!, 16, 0), por: encargada.nombre };
    }
    if (def.estado === 'Cerrado') {
      t.cerradoAt = t.cierre?.at ?? at(def.cerrado ?? 9, 16, 5);
      t.activity.push({ id: `${tid}_ac1`, at: t.cerradoAt, userName: user('u2').nombre, text: 'Estado cambiado de "Abierto" a "Cerrado"' });
    } else if (def.estado !== 'Abierto') {
      t.activity.push({ id: `${tid}_ac1`, at: at(2, 16, 5), userName: user('u2').nombre, text: `Estado cambiado de "Abierto" a "${def.estado}"` });
    }
    return t;
  });
}

export function createSeed(): DB {
  const cy = new Date().getFullYear();
  const users = seedUsers();
  const students = seedStudents(cy);
  const adults = seedAdults(students);
  const tickets = buildTickets(cy, students, adults, users);
  return { version: DB_VERSION, students, adults, tickets, users, currentUserId: 'u1' };
}
