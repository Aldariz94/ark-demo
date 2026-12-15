import { useMemo, useState } from 'react';
import { Plus, Search, Send, Trash2, UserPlus, UserRound, Users } from 'lucide-react';
import { navigate, useStore, type NewTicketInput } from '../lib/store';
import { COURSES, courseName } from '../lib/courses';
import { ADULT_TIPO_LABEL, ADULT_TIPOS, PARENTESCOS, PRIORIDADES, ROLES, type Adult, type AdultTipo, type ApoderadoTipo, type Parentesco, type Prioridad, type Rol } from '../types';
import { relacionDe } from '../lib/adults';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, NoAccess, PageHeader, RolBadge, Select, Tabs, Textarea } from '../components/ui';
import { ticketNumber } from '../lib/ticket';
import { cx, isValidRut, normalizeRut, normalizeText, toISODate } from '../lib/utils';

export const CATEGORIAS = [
  'Conflicto entre pares',
  'Agresión verbal',
  'Agresión física',
  'Acoso escolar',
  'Ciberacoso',
  'Discriminación',
  'Conducta disruptiva en aula',
  'Consumo de sustancias',
  'Hurto',
  'Daño a pertenencias',
  'Accidente escolar',
  'Salud mental / Bienestar',
  'Vulneración de derechos',
  'Situación familiar',
  'Conflicto entre apoderados',
  'Conflicto apoderado – funcionario',
  'Conflicto adulto – estudiante',
  'Otro',
];

interface PendingAdult {
  key: string;
  existingId?: string;
  adult: Omit<Adult, 'id'>;
  rol: Rol;
}

export function NewTicket() {
  const { db, can, createTicket, notify, student } = useStore();

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);
  const [descripcion, setDescripcion] = useState('');
  const [lugar, setLugar] = useState('');
  const [prioridad, setPrioridad] = useState<Prioridad>('Media');
  const [fecha, setFecha] = useState(toISODate(new Date()));
  const [curso, setCurso] = useState<string>('');
  const [studentQ, setStudentQ] = useState('');
  const [allSchool, setAllSchool] = useState(false);
  const [selStudents, setSelStudents] = useState<{ studentId: string; rol: Rol }[]>([]);
  const [adults, setAdults] = useState<PendingAdult[]>([]);
  const [adultTab, setAdultTab] = useState<'nuevo' | 'existente'>('nuevo');
  const [na, setNa] = useState({ nombre: '', tipo: 'Familiar' as AdultTipo, parentesco: 'Madre' as Parentesco, apoderado: '' as ApoderadoTipo | '', rut: '', telefono: '', detalle: '', linkedStudentId: '', rol: 'Involucrado/a' as Rol });
  const [linkQ, setLinkQ] = useState('');
  const [existingQ, setExistingQ] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const currentCourse = (id: string) => {
    const s = student(id);
    return s ? s.history[s.history.length - 1].courseIndex : -1;
  };

  const candidates = useMemo(() => {
    const nq = normalizeText(studentQ.trim());
    const nr = normalizeRut(studentQ);
    return db.students
      .filter((s) => !s.egresado)
      .filter((s) => (allSchool || curso === '' ? true : s.history[s.history.length - 1].courseIndex === Number(curso)))
      .filter((s) => !nq || normalizeText(`${s.nombres} ${s.apellidos}`).includes(nq) || (nr.length >= 3 && normalizeRut(s.rut).includes(nr)))
      .filter((s) => !selStudents.some((x) => x.studentId === s.id))
      .slice(0, allSchool || curso === '' ? 12 : 50);
  }, [db.students, studentQ, allSchool, curso, selStudents]);

  const linkCandidates = useMemo(() => {
    const nq = normalizeText(linkQ.trim());
    const inTicket = selStudents.map((s) => student(s.studentId)!).filter(Boolean);
    if (!nq) return inTicket;
    return db.students.filter((s) => normalizeText(`${s.nombres} ${s.apellidos}`).includes(nq) || normalizeRut(s.rut).includes(normalizeRut(linkQ))).slice(0, 8);
  }, [linkQ, selStudents, db.students, student]);

  const existingCandidates = useMemo(() => {
    const nq = normalizeText(existingQ.trim());
    return db.adults
      .filter((a) => !adults.some((p) => p.existingId === a.id))
      .filter((a) => !nq || normalizeText(`${a.nombre} ${a.tipo} ${a.detalle ?? ''}`).includes(nq))
      .slice(0, 8);
  }, [db.adults, existingQ, adults]);

  if (!can('casos.create')) return <NoAccess />;

  const addStudent = (id: string) => {
    setSelStudents((s) => [...s, { studentId: id, rol: s.length === 0 ? 'Afectado/a' : 'Involucrado/a' }]);
    if (curso === '') setCurso(String(currentCourse(id)));
  };

  const addNewAdult = () => {
    if (na.nombre.trim().length < 3) return notify('Ingrese el nombre del adulto.', 'error');
    if (na.rut && !isValidRut(na.rut)) return notify('El RUT ingresado no es válido.', 'error');
    setAdults((a) => [
      ...a,
      {
        key: crypto.randomUUID?.() ?? String(Math.random()),
        adult: {
          nombre: na.nombre.trim(),
          tipo: na.tipo,
          rut: na.rut.trim() || undefined,
          telefono: na.telefono.trim() || undefined,
          detalle: na.detalle.trim() || undefined,
          linkedStudentId: na.tipo === 'Familiar' && na.linkedStudentId ? na.linkedStudentId : undefined,
          ...(na.tipo === 'Familiar' ? { parentesco: na.parentesco, apoderado: na.apoderado || undefined } : {}),
        },
        rol: na.rol,
      },
    ]);
    setNa({ nombre: '', tipo: 'Familiar', parentesco: 'Madre', apoderado: '', rut: '', telefono: '', detalle: '', linkedStudentId: '', rol: 'Involucrado/a' });
    setLinkQ('');
  };

  const addExisting = (a: Adult) =>
    setAdults((list) => [...list, { key: a.id, existingId: a.id, adult: a, rol: 'Testigo' }]);

  const submit = () => {
    const errs: string[] = [];
    if (titulo.trim().length < 5) errs.push('Ingrese un título descriptivo (mínimo 5 caracteres).');
    if (curso === '') errs.push('Seleccione el curso donde ocurrió el incidente.');
    if (descripcion.trim().length < 10) errs.push('Describa brevemente lo ocurrido (mínimo 10 caracteres).');
    if (selStudents.length === 0 && adults.length === 0) errs.push('Agregue al menos un participante (estudiante o adulto).');
    if (fecha > toISODate(new Date())) errs.push('La fecha del incidente no puede ser futura.');
    setErrors(errs);
    if (errs.length) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const input: NewTicketInput = {
      titulo,
      categoria,
      descripcion,
      lugar,
      prioridad,
      fechaIncidente: fecha,
      courseIndex: Number(curso),
      students: selStudents,
      existingAdults: adults.filter((a) => a.existingId).map((a) => ({ adultId: a.existingId!, rol: a.rol })),
      newAdults: adults.filter((a) => !a.existingId).map((a) => ({ adult: a.adult, rol: a.rol })),
    };
    const t = createTicket(input);
    notify(`Caso ${ticketNumber(t)} creado correctamente.`);
    navigate(`/tickets/${t.id}`);
  };

  return (
    <div>
      <PageHeader title="Nuevo Caso" subtitle="Registro rápido de un caso de convivencia escolar" />

      {errors.length > 0 && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-medium">Revise los siguientes campos:</p>
          <ul className="mt-1 list-inside list-disc">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <Card>
            <CardHeader title="1. Datos del incidente" />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Título" required className="sm:col-span-2">
                <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Agresión verbal en recreo" />
              </Field>
              <Field label="Curso donde ocurrió" required>
                <Select value={curso} onChange={(e) => setCurso(e.target.value)}>
                  <option value="">Seleccione curso…</option>
                  {COURSES.map((c, i) => (
                    <option key={c} value={i}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Categoría" required>
                <Select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                  {CATEGORIAS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Fecha del incidente" required>
                <Input type="date" value={fecha} max={toISODate(new Date())} onChange={(e) => setFecha(e.target.value)} />
              </Field>
              <Field label="Lugar">
                <Input value={lugar} onChange={(e) => setLugar(e.target.value)} placeholder="Ej: Patio central, sala, portería…" />
              </Field>
              <Field label="Prioridad" required className="sm:col-span-2">
                <div className="grid grid-cols-4 gap-2">
                  {PRIORIDADES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPrioridad(p)}
                      className={cx(
                        'rounded-lg border px-2 py-2 text-sm font-medium transition',
                        prioridad === p
                          ? p === 'Crítica'
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-brand-800 bg-brand-800 text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Descripción de los hechos" required className="sm:col-span-2">
                <Textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Relate objetivamente lo ocurrido…" className="min-h-[120px]" />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={<Users className="h-5 w-5" />}
              title="2. Estudiantes participantes"
              subtitle="El caso quedará en la Hoja de Vida de cada estudiante con su curso histórico"
            />
            <div className="p-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input className="pl-9" placeholder="Buscar alumno por nombre o RUT…" value={studentQ} onChange={(e) => setStudentQ(e.target.value)} />
                </div>
                <label className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">
                  <input type="checkbox" checked={allSchool} onChange={(e) => setAllSchool(e.target.checked)} className="rounded border-slate-300 text-brand-700" />
                  Buscar en todo el colegio
                </label>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {curso !== '' && !allSchool ? `Mostrando alumnos de ${courseName(Number(curso))}.` : 'Mostrando alumnos de todos los cursos.'}
              </p>
              <div className="mt-3 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                {candidates.map((s) => (
                  <button key={s.id} type="button" onClick={() => addStudent(s.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-brand-50">
                    <Avatar name={`${s.nombres} ${s.apellidos}`} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-900">
                        {s.nombres} {s.apellidos}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.rut} · {courseName(s.history[s.history.length - 1].courseIndex)}
                      </p>
                    </div>
                    <Plus className="h-4 w-4 text-brand-600" />
                  </button>
                ))}
                {candidates.length === 0 && <p className="px-3 py-4 text-center text-xs text-slate-500">Sin resultados.</p>}
              </div>

              {selStudents.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Seleccionados</p>
                  {selStudents.map((sel, i) => {
                    const s = student(sel.studentId)!;
                    return (
                      <div key={sel.studentId} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <Avatar name={`${s.nombres} ${s.apellidos}`} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {s.nombres} {s.apellidos}
                          </p>
                          <p className="text-xs text-slate-500">{courseName(s.history[s.history.length - 1].courseIndex)}</p>
                        </div>
                        <Select
                          className="w-40"
                          value={sel.rol}
                          onChange={(e) => setSelStudents((list) => list.map((x, j) => (j === i ? { ...x, rol: e.target.value as Rol } : x)))}
                        >
                          {ROLES.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </Select>
                        <button type="button" onClick={() => setSelStudents((l) => l.filter((_, j) => j !== i))} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Quitar">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader
              icon={<UserPlus className="h-5 w-5" />}
              title="3. Adultos y apoderados"
              subtitle="Familiares (padres, apoderados, abuelos…), docentes o personal. No afecta la hoja de vida del alumno."
            />
            <div className="px-5 pt-2">
              <Tabs
                tabs={[
                  { key: 'nuevo', label: 'Agregar nuevo' },
                  { key: 'existente', label: 'Buscar existente' },
                ]}
                value={adultTab}
                onChange={setAdultTab}
              />
            </div>
            <div className="p-5">
              {adultTab === 'nuevo' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Nombre completo" required className="sm:col-span-2">
                    <Input value={na.nombre} onChange={(e) => setNa({ ...na, nombre: e.target.value })} placeholder="Ej: Paula Cáceres Ríos" />
                  </Field>
                  <Field label="Tipo">
                    <Select value={na.tipo} onChange={(e) => setNa({ ...na, tipo: e.target.value as AdultTipo })}>
                      {ADULT_TIPOS.map((t) => (
                        <option key={t} value={t}>
                          {ADULT_TIPO_LABEL[t]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Rol en el caso">
                    <Select value={na.rol} onChange={(e) => setNa({ ...na, rol: e.target.value as Rol })}>
                      {ROLES.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="RUT (opcional)">
                    <Input value={na.rut} onChange={(e) => setNa({ ...na, rut: e.target.value })} placeholder="12.345.678-9" />
                  </Field>
                  {na.tipo === 'Familiar' && (
                    <>
                      <Field label="Parentesco / relación">
                        <Select value={na.parentesco} onChange={(e) => setNa({ ...na, parentesco: e.target.value as Parentesco })}>
                          {PARENTESCOS.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="¿Es apoderado/a?">
                        <Select value={na.apoderado} onChange={(e) => setNa({ ...na, apoderado: e.target.value as ApoderadoTipo | '' })}>
                          <option value="">No es apoderado/a</option>
                          <option value="Titular">Apoderado/a titular</option>
                          <option value="Suplente">Apoderado/a suplente</option>
                        </Select>
                      </Field>
                    </>
                  )}
                  <Field label={na.tipo === 'Familiar' ? 'Teléfono (opcional)' : 'Cargo / detalle (opcional)'}>
                    {na.tipo === 'Familiar' ? (
                      <Input value={na.telefono} onChange={(e) => setNa({ ...na, telefono: e.target.value })} placeholder="+56 9 …" />
                    ) : (
                      <Input value={na.detalle} onChange={(e) => setNa({ ...na, detalle: e.target.value })} placeholder="Ej: Profesor de Historia" />
                    )}
                  </Field>
                  {na.tipo === 'Familiar' && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 sm:col-span-2">
                      <p className="text-xs font-medium text-emerald-900">¿De qué alumno es {na.parentesco.toLowerCase()}? (opcional)</p>
                      <p className="mb-2 text-xs text-emerald-800/80">
                        Aparecerá en la pestaña "Antecedentes de Apoderados / Familia" del alumno, sin afectar su historial propio.
                      </p>
                      {na.linkedStudentId ? (
                        <div className="flex items-center justify-between rounded-md bg-white px-3 py-2 text-sm">
                          <span>
                            {student(na.linkedStudentId)?.nombres} {student(na.linkedStudentId)?.apellidos}
                          </span>
                          <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => setNa({ ...na, linkedStudentId: '' })}>
                            Quitar
                          </button>
                        </div>
                      ) : (
                        <>
                          <Input value={linkQ} onChange={(e) => setLinkQ(e.target.value)} placeholder="Buscar alumno…" />
                          <div className="mt-2 max-h-36 overflow-y-auto">
                            {linkCandidates.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setNa({ ...na, linkedStudentId: s.id })}
                                className="block w-full rounded px-2 py-1 text-left text-xs text-slate-700 hover:bg-white"
                              >
                                {s.nombres} {s.apellidos} · {courseName(s.history[s.history.length - 1].courseIndex)}
                              </button>
                            ))}
                            {linkCandidates.length === 0 && <p className="px-2 text-xs text-slate-500">Escriba para buscar o agregue primero estudiantes al ticket.</p>}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  <Button type="button" variant="secondary" className="sm:col-span-2" onClick={addNewAdult}>
                    <Plus className="h-4 w-4" /> Agregar al caso
                  </Button>
                </div>
              ) : (
                <div>
                  <Input value={existingQ} onChange={(e) => setExistingQ(e.target.value)} placeholder="Buscar docente, personal o apoderado…" />
                  <div className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                    {existingCandidates.map((a) => (
                      <button key={a.id} type="button" onClick={() => addExisting(a)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-brand-50">
                        <UserRound className="h-4 w-4 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-slate-900">{a.nombre}</p>
                          <p className="truncate text-xs text-slate-500">
                            {relacionDe(a, a.linkedStudentId ? student(a.linkedStudentId) : undefined)}
                          </p>
                        </div>
                        <Plus className="h-4 w-4 text-brand-600" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {adults.length > 0 && (
                <div className="mt-5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Adultos en el caso</p>
                  {adults.map((p, i) => (
                    <div key={p.key} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {p.adult.nombre} {!p.existingId && <Badge className="ml-1 bg-gold-100 text-gold-700 ring-gold-300">Nuevo</Badge>}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {relacionDe({ id: '', ...p.adult }, p.adult.linkedStudentId ? student(p.adult.linkedStudentId) : undefined)}
                          </p>
                        </div>
                        <button type="button" onClick={() => setAdults((l) => l.filter((_, j) => j !== i))} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Quitar">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs text-slate-500">Rol:</span>
                        <Select className="py-1 text-xs" value={p.rol} onChange={(e) => setAdults((l) => l.map((x, j) => (j === i ? { ...x, rol: e.target.value as Rol } : x)))}>
                          {ROLES.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-sm font-semibold text-slate-900">Resumen</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              <li>Curso: {curso !== '' ? courseName(Number(curso)) : '—'}</li>
              <li className="flex flex-wrap items-center gap-1">
                Estudiantes: {selStudents.length}
                {selStudents.map((s) => (
                  <RolBadge key={s.studentId} rol={s.rol} />
                ))}
              </li>
              <li>Adultos / apoderados: {adults.length}</li>
            </ul>
            <Button className="mt-4 w-full" onClick={submit}>
              <Send className="h-4 w-4" /> Registrar caso
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
