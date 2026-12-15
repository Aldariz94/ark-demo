import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Adult, DB, Dictamen, Rol, Estado, Intervention, Interview, Permission, Prioridad, RespuestaTipo, Student, Ticket, User } from '../types';
import { createSeed, DB_VERSION } from '../data/seed';
import { courseLabel, courseName, LAST_COURSE } from './courses';
import { normalizeRut, normalizeText, uid } from './utils';
import type { StaffImport, StudentImport } from './importer';
import { templateFor } from './permissions';

const STORAGE_KEY = 'ark-demo-db';
const AUTH_KEY = 'ark-demo-auth';

function load(): DB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === DB_VERSION && Array.isArray(parsed.tickets)) return parsed;
    }
  } catch {
    /* datos corruptos: se regeneran */
  }
  const seed = createSeed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

export interface Toast {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

/** Cambio en los participantes del caso producto de una entrevista. */
export type ParticipantChange =
  | { kind: 'none' }
  | { kind: 'student'; studentId: string; rol: Rol }
  | { kind: 'adult'; adultId: string; rol: Rol | null }
  | { kind: 'newAdult'; adult: Omit<Adult, 'id'>; rol: Rol | null };

export interface NewTicketInput {
  titulo: string;
  categoria: string;
  descripcion: string;
  lugar: string;
  prioridad: Prioridad;
  fechaIncidente: string;
  courseIndex: number;
  students: { studentId: string; rol: Ticket['students'][number]['rol'] }[];
  existingAdults: { adultId: string; rol: Ticket['adults'][number]['rol'] }[];
  newAdults: { adult: Omit<Adult, 'id'>; rol: Ticket['adults'][number]['rol'] }[];
}

interface Store {
  authed: boolean;
  login: (email: string) => boolean;
  logout: () => void;
  db: DB;
  me: User;
  can: (p: Permission) => boolean;
  visibleTickets: Ticket[];
  student: (id: string) => Student | undefined;
  adult: (id: string) => Adult | undefined;
  switchUser: (id: string) => void;
  resetDemo: () => void;
  createTicket: (input: NewTicketInput) => Ticket;
  updateTicketStatus: (ticketId: string, patch: { estado?: Estado; prioridad?: Prioridad }) => void;
  addDictamen: (ticketId: string, conclusion: string, medidas: string) => void;
  addIntervention: (ticketId: string, dictamenId: string, tipo: RespuestaTipo, text: string) => void;
  /** Marca la revisión conjunta como realizada (todas las pendientes si no se indica una) y opcionalmente cierra el caso. */
  resolveJointReview: (ticketId: string, opts: { interventionId?: string; acuerdo?: string; cerrar: boolean }) => void;
  addInterview: (
    ticketId: string,
    data: Omit<Interview, 'id' | 'responsableId' | 'responsableName' | 'rolEnCaso' | 'cambio' | 'rolAnterior'>,
    change?: ParticipantChange,
  ) => void;
  addStudent: (
    data: { nombres: string; apellido1: string; apellido2: string; rut: string; fechaNacimiento: string; courseIndex: number },
    adults: Omit<Adult, 'id' | 'linkedStudentId'>[],
  ) => Student;
  addAdult: (adult: Omit<Adult, 'id'>) => Adult;
  /** Carga masiva: crea alumnos nuevos y actualiza los existentes (curso, datos y adultos vinculados). */
  importStudents: (items: StudentImport[], year: number) => { creados: number; actualizados: number; adultos: number };
  importUsers: (items: StaffImport[]) => number;
  promoteStudent: (studentId: string, mode: 'promote' | 'repeat') => string;
  undoPromotion: (studentId: string) => void;
  saveUser: (user: User) => void;
  deleteUser: (id: string) => void;
  togglePermission: (userId: string, p: Permission) => void;
  toasts: Toast[];
  notify: (text: string, tone?: Toast['tone']) => void;
  dismiss: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [authed, setAuthed] = useState(() => localStorage.getItem(AUTH_KEY) === '1');
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }, [db]);

  const me = useMemo(() => db.users.find((u) => u.id === db.currentUserId) ?? db.users[0], [db.users, db.currentUserId]);
  const can = useCallback((p: Permission) => !!me && me.activo && me.permissions.includes(p), [me]);

  const visibleTickets = useMemo(() => {
    const list = can('casos.view_all')
      ? db.tickets
      : can('casos.view_own')
        ? db.tickets.filter((t) => t.createdById === me.id)
        : [];
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.tickets, can, me]);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = uid('toast');
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const student = useCallback((id: string) => db.students.find((s) => s.id === id), [db.students]);
  const adult = useCallback((id: string) => db.adults.find((a) => a.id === id), [db.adults]);

  const switchUser = (id: string) => setDb((d) => ({ ...d, currentUserId: id }));

  const resetDemo = () => {
    const seed = createSeed();
    seed.currentUserId = db.currentUserId && seed.users.some((u) => u.id === db.currentUserId) ? db.currentUserId : 'u1';
    setDb(seed);
  };

  const patchTicket = (ticketId: string, fn: (t: Ticket) => Ticket) =>
    setDb((d) => ({ ...d, tickets: d.tickets.map((t) => (t.id === ticketId ? fn(t) : t)) }));

  const activity = (text: string) => ({ id: uid('ac'), at: new Date().toISOString(), userName: me.nombre, text });

  const createTicket = (input: NewTicketInput): Ticket => {
    const createdAt = new Date().toISOString();
    const year = Number(input.fechaIncidente.slice(0, 4));
    const newAdults: Adult[] = input.newAdults.map((n) => ({ ...n.adult, id: uid('a') }));
    const maxNum = db.tickets.reduce((m, t) => Math.max(m, t.numero), 0);
    const ticket: Ticket = {
      id: uid('t'),
      numero: maxNum + 1,
      titulo: input.titulo.trim(),
      categoria: input.categoria,
      descripcion: input.descripcion.trim(),
      lugar: input.lugar.trim() || '—',
      prioridad: input.prioridad,
      estado: 'Abierto',
      fechaIncidente: input.fechaIncidente,
      createdAt,
      createdById: me.id,
      createdByName: me.nombre,
      courseIndex: input.courseIndex,
      year,
      students: input.students.map((s) => {
        const st = db.students.find((x) => x.id === s.studentId);
        const h = st?.history.find((x) => x.year === year) ?? st?.history[st.history.length - 1];
        return { studentId: s.studentId, rol: s.rol, courseLabel: courseLabel(h?.courseIndex ?? input.courseIndex, year) };
      }),
      adults: [
        ...input.existingAdults,
        ...newAdults.map((a, i) => ({ adultId: a.id, rol: input.newAdults[i].rol })),
      ],
      dictamenes: [],
      interventions: [],
      interviews: [],
      activity: [{ id: uid('ac'), at: createdAt, userName: me.nombre, text: 'Caso creado' }],
    };
    setDb((d) => ({ ...d, adults: [...d.adults, ...newAdults], tickets: [...d.tickets, ticket] }));
    return ticket;
  };

  const updateTicketStatus: Store['updateTicketStatus'] = (ticketId, patch) =>
    patchTicket(ticketId, (t) => {
      const entries = [];
      if (patch.estado && patch.estado !== t.estado) entries.push(activity(`Estado cambiado de "${t.estado}" a "${patch.estado}"`));
      if (patch.prioridad && patch.prioridad !== t.prioridad)
        entries.push(activity(`Prioridad cambiada de "${t.prioridad}" a "${patch.prioridad}"`));
      const reabierto = patch.estado && patch.estado !== 'Cerrado';
      const cierre = reabierto ? undefined : t.cierre;
      const cerradoAt = reabierto ? undefined : patch.estado === 'Cerrado' && t.estado !== 'Cerrado' ? new Date().toISOString() : t.cerradoAt;
      return { ...t, ...patch, cierre, cerradoAt, activity: [...t.activity, ...entries] };
    });

  const addDictamen = (ticketId: string, conclusion: string, medidas: string) => {
    const dc: Dictamen = {
      id: uid('dc'),
      conclusion: conclusion.trim(),
      medidas: medidas.trim() || '—',
      createdAt: new Date().toISOString(),
      authorId: me.id,
      authorName: me.nombre,
      authorCargo: me.cargo,
    };
    patchTicket(ticketId, (t) => ({
      ...t,
      dictamenes: [...t.dictamenes, dc],
      activity: [...t.activity, activity('Dictamen de Convivencia emitido')],
    }));
  };

  const addIntervention = (ticketId: string, dictamenId: string, tipo: RespuestaTipo, text: string) => {
    const iv: Intervention = {
      id: uid('iv'),
      dictamenId,
      tipo,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      authorId: me.id,
      authorName: me.nombre,
      authorCargo: me.cargo,
    };
    patchTicket(ticketId, (t) => ({
      ...t,
      interventions: [...t.interventions, iv],
      activity: [...t.activity, activity(`Nota de Dirección sobre dictamen: ${tipo}`)],
    }));
  };

  const resolveJointReview: Store['resolveJointReview'] = (ticketId, { interventionId, acuerdo, cerrar }) =>
    patchTicket(ticketId, (t) => {
      const now = new Date().toISOString();
      const target = (i: Intervention) => i.tipo === 'Revisar en conjunto' && !i.resueltaAt && (!interventionId || i.id === interventionId);
      const entries = [activity(`Revisión conjunta Dirección – Convivencia realizada${acuerdo?.trim() ? `: ${acuerdo.trim()}` : ''}`)];
      if (cerrar && t.estado !== 'Cerrado') entries.push(activity(`Estado cambiado de "${t.estado}" a "Cerrado" (revisión conjunta)`));
      return {
        ...t,
        interventions: t.interventions.map((i) => (target(i) ? { ...i, resueltaAt: now, resueltaPor: me.nombre, acuerdo: acuerdo?.trim() || undefined } : i)),
        ...(cerrar ? { estado: 'Cerrado' as const, cerradoAt: t.estado === 'Cerrado' ? t.cerradoAt : now, cierre: { tipo: 'Revisión conjunta' as const, at: now, por: me.nombre } } : {}),
        activity: [...t.activity, ...entries],
      };
    });

  const addInterview: Store['addInterview'] = (ticketId, data, change = { kind: 'none' }) => {
    setDb((d) => {
      let adults = d.adults;
      const tickets = d.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const iv: Interview = { ...data, id: uid('en'), responsableId: me.id, responsableName: me.nombre };
        const entries = [activity(`Entrevista registrada (${data.tipo}): ${data.entrevistado}`)];
        let students = t.students;
        let tAdults = t.adults;

        if (change.kind === 'student') {
          const prev = t.students.find((s) => s.studentId === change.studentId);
          iv.rolEnCaso = change.rol;
          if (!prev) {
            const st = d.students.find((s) => s.id === change.studentId);
            const h = st?.history.find((x) => x.year === t.year) ?? st?.history[st.history.length - 1];
            students = [...students, { studentId: change.studentId, rol: change.rol, courseLabel: courseLabel(h?.courseIndex ?? t.courseIndex, t.year) }];
            iv.cambio = 'nuevo';
            entries.push(activity(`Nuevo participante (${change.rol}): ${data.entrevistado}`));
          } else if (prev.rol !== change.rol) {
            students = students.map((s) => (s.studentId === change.studentId ? { ...s, rol: change.rol } : s));
            iv.cambio = 'rol';
            iv.rolAnterior = prev.rol;
            entries.push(activity(`Rol de ${data.entrevistado} cambiado de "${prev.rol}" a "${change.rol}"`));
          }
        }

        if (change.kind === 'adult' || change.kind === 'newAdult') {
          let adultId: string;
          if (change.kind === 'newAdult') {
            const na: Adult = { ...change.adult, id: uid('a') };
            adults = [...adults, na];
            adultId = na.id;
          } else adultId = change.adultId;
          const prev = t.adults.find((a) => a.adultId === adultId);
          if (change.rol) {
            iv.rolEnCaso = change.rol;
            if (!prev) {
              tAdults = [...tAdults, { adultId, rol: change.rol }];
              iv.cambio = 'nuevo';
              entries.push(activity(`Nuevo participante (${change.rol}): ${data.entrevistado}`));
            } else if (prev.rol !== change.rol) {
              tAdults = tAdults.map((a) => (a.adultId === adultId ? { ...a, rol: change.rol! } : a));
              iv.cambio = 'rol';
              iv.rolAnterior = prev.rol;
              entries.push(activity(`Rol de ${data.entrevistado} cambiado de "${prev.rol}" a "${change.rol}"`));
            }
          }
        }

        return { ...t, students, adults: tAdults, interviews: [...t.interviews, iv], activity: [...t.activity, ...entries] };
      });
      return { ...d, adults, tickets };
    });
  };

  const addStudent: Store['addStudent'] = (data, adults) => {
    const st: Student = {
      id: uid('s'),
      rut: data.rut.trim(),
      nombres: data.nombres.trim(),
      apellidos: `${data.apellido1.trim()} ${data.apellido2.trim()}`.trim(),
      fechaNacimiento: data.fechaNacimiento,
      history: [{ year: new Date().getFullYear(), courseIndex: data.courseIndex, situacion: 'Matriculado/a' }],
      egresado: false,
    };
    const newAdults: Adult[] = adults.map((a) => ({ ...a, id: uid('a'), linkedStudentId: st.id }));
    setDb((d) => ({ ...d, students: [...d.students, st], adults: [...d.adults, ...newAdults] }));
    return st;
  };

  const addAdult: Store['addAdult'] = (adult) => {
    const a: Adult = { ...adult, id: uid('a') };
    setDb((d) => ({ ...d, adults: [...d.adults, a] }));
    return a;
  };

  const importStudents: Store['importStudents'] = (items, year) => {
    const res = { creados: 0, actualizados: 0, adultos: 0 };
    const students = [...db.students];
    const adults = [...db.adults];
    for (const it of items) {
      const apellidos = `${it.apellido1} ${it.apellido2}`.trim();
      let sid: string;
      const idx = it.existingId ? students.findIndex((s) => s.id === it.existingId) : -1;
      if (idx >= 0) {
        const s = students[idx];
        const last = s.history[s.history.length - 1];
        // Matrícula de un año nuevo: el año anterior queda como promovido/a o repitente según el curso.
        const prevSit = it.courseIndex > last.courseIndex ? ('Promovido/a' as const) : ('Repitente' as const);
        const history =
          last.year === year
            ? [...s.history.slice(0, -1), { ...last, courseIndex: it.courseIndex }]
            : last.year < year
              ? [...s.history.slice(0, -1), { ...last, situacion: prevSit }, { year, courseIndex: it.courseIndex, situacion: 'Matriculado/a' as const }]
              : s.history;
        students[idx] = { ...s, nombres: it.nombres, apellidos, fechaNacimiento: it.fechaNacimiento || s.fechaNacimiento, history, egresado: false };
        sid = s.id;
        res.actualizados++;
      } else {
        sid = uid('s');
        students.push({
          id: sid,
          rut: it.rut,
          nombres: it.nombres,
          apellidos,
          fechaNacimiento: it.fechaNacimiento,
          history: [{ year, courseIndex: it.courseIndex, situacion: 'Matriculado/a' }],
          egresado: false,
        });
        res.creados++;
      }
      for (const a of it.adults) {
        const same = (x: Adult) =>
          x.linkedStudentId === sid && ((!!a.rut && !!x.rut && normalizeRut(a.rut) === normalizeRut(x.rut)) || normalizeText(x.nombre) === normalizeText(a.nombre));
        const ai = adults.findIndex(same);
        if (ai >= 0) adults[ai] = { ...adults[ai], ...a, rut: a.rut ?? adults[ai].rut, telefono: a.telefono ?? adults[ai].telefono };
        else {
          adults.push({ ...a, id: uid('a'), linkedStudentId: sid });
          res.adultos++;
        }
      }
    }
    setDb((d) => ({ ...d, students, adults }));
    return res;
  };

  const importUsers: Store['importUsers'] = (items) => {
    const nuevos: User[] = items.map((it) => ({
      id: uid('u'),
      nombres: it.nombres,
      apellido1: it.apellido1,
      apellido2: it.apellido2,
      nombre: `${it.nombres} ${it.apellido1} ${it.apellido2}`.replace(/\s+/g, ' ').trim(),
      cargo: it.cargo,
      email: it.email,
      perfil: it.perfil,
      permissions: templateFor(it.perfil) ?? [],
      activo: true,
    }));
    setDb((d) => ({ ...d, users: [...d.users, ...nuevos] }));
    return nuevos.length;
  };

  const promoteStudent = (studentId: string, mode: 'promote' | 'repeat'): string => {
    const s = db.students.find((x) => x.id === studentId);
    if (!s || s.egresado) return '';
    const last = s.history[s.history.length - 1];
    const nextYear = last.year + 1;
    let message = '';
    let updated: Student;
    if (mode === 'promote' && last.courseIndex === LAST_COURSE) {
      updated = {
        ...s,
        egresado: true,
        history: [...s.history.slice(0, -1), { ...last, situacion: 'Egresado/a' }],
      };
      message = `${s.nombres} egresó de 4° Medio A (${last.year}). Su historial queda archivado.`;
    } else {
      const nextCourse = mode === 'promote' ? last.courseIndex + 1 : last.courseIndex;
      updated = {
        ...s,
        history: [
          ...s.history.slice(0, -1),
          { ...last, situacion: mode === 'promote' ? 'Promovido/a' : 'Repitente' },
          { year: nextYear, courseIndex: nextCourse, situacion: 'Matriculado/a' },
        ],
      };
      message =
        mode === 'promote'
          ? `${s.nombres} fue promovido/a a ${courseName(nextCourse)} (${nextYear}). Su historial se conserva.`
          : `${s.nombres} repite ${courseName(nextCourse)} en ${nextYear}. Su historial se conserva.`;
    }
    setDb((d) => ({ ...d, students: d.students.map((x) => (x.id === studentId ? updated : x)) }));
    return message;
  };

  const undoPromotion = (studentId: string) =>
    setDb((d) => ({
      ...d,
      students: d.students.map((s) => {
        if (s.id !== studentId) return s;
        if (s.egresado) {
          const h = [...s.history];
          h[h.length - 1] = { ...h[h.length - 1], situacion: 'Matriculado/a' };
          return { ...s, egresado: false, history: h };
        }
        if (s.history.length <= 1) return s;
        const h = s.history.slice(0, -1);
        h[h.length - 1] = { ...h[h.length - 1], situacion: 'Matriculado/a' };
        return { ...s, history: h };
      }),
    }));

  const saveUser = (user: User) =>
    setDb((d) => ({
      ...d,
      users: d.users.some((u) => u.id === user.id) ? d.users.map((u) => (u.id === user.id ? user : u)) : [...d.users, user],
    }));

  const deleteUser = (id: string) => setDb((d) => ({ ...d, users: d.users.filter((u) => u.id !== id) }));

  const togglePermission = (userId: string, p: Permission) =>
    setDb((d) => ({
      ...d,
      users: d.users.map((u) =>
        u.id !== userId
          ? u
          : {
              ...u,
              perfil: 'Personalizado',
              permissions: u.permissions.includes(p) ? u.permissions.filter((x) => x !== p) : [...u.permissions, p],
            },
      ),
    }));

  const login = (email: string): boolean => {
    const u = db.users.find((x) => !!x.email && x.email.toLowerCase() === email.trim().toLowerCase() && x.activo);
    if (!u) return false;
    localStorage.setItem(AUTH_KEY, '1');
    setDb((d) => ({ ...d, currentUserId: u.id }));
    setAuthed(true);
    return true;
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setAuthed(false);
    window.location.hash = '';
  };

  const value: Store = {
    authed,
    login,
    logout,
    db,
    me,
    can,
    visibleTickets,
    student,
    adult,
    switchUser,
    resetDemo,
    createTicket,
    updateTicketStatus,
    addDictamen,
    addIntervention,
    resolveJointReview,
    addInterview,
    addStudent,
    addAdult,
    importStudents,
    importUsers,
    promoteStudent,
    undoPromotion,
    saveUser,
    deleteUser,
    togglePermission,
    toasts,
    notify,
    dismiss,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fuera de StoreProvider');
  return s;
}

/* ---------- Router por hash (funciona en cualquier hosting estático) ---------- */
export function useRoute(): string[] {
  const get = () => window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  const [parts, setParts] = useState<string[]>(get);
  useEffect(() => {
    const on = () => {
      setParts(get());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return parts;
}

export function navigate(path: string) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`;
}

export function getQuery(): URLSearchParams {
  const q = window.location.hash.split('?')[1] ?? '';
  return new URLSearchParams(q);
}
