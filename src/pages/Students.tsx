import { useMemo, useState } from 'react';
import { ArrowUpCircle, BookUser, GraduationCap, Home, Repeat, Search, Undo2, Upload, UserPlus, UserRound } from 'lucide-react';
import { AddFamiliarModal, NewStudentModal } from '../components/FamilyForms';
import { relacion } from '../lib/adults';
import { navigate, useStore } from '../lib/store';
import { COURSES, courseName, LAST_COURSE } from '../lib/courses';
import type { Rol, Student, Ticket } from '../types';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, EstadoBadge, Input, Modal, NoAccess, PageHeader, PrioridadBadge, RolBadge, Select, Tabs } from '../components/ui';
import { cx, fmtDate, normalizeRut, normalizeText } from '../lib/utils';
import { ticketNumber } from '../lib/ticket';
import { PlazoBadge } from '../components/Plazo';

function age(iso: string) {
  const b = new Date(`${iso}T12:00:00`);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export function Students({ id }: { id?: string }) {
  const { db, can } = useStore();
  const [q, setQ] = useState('');
  const [curso, setCurso] = useState('');
  const [newStudent, setNewStudent] = useState(false);

  const countByStudent = useMemo(() => {
    const m = new Map<string, number>();
    db.tickets.forEach((t) => t.students.forEach((s) => m.set(s.studentId, (m.get(s.studentId) ?? 0) + 1)));
    return m;
  }, [db.tickets]);

  const list = useMemo(() => {
    const nq = normalizeText(q.trim());
    const nr = normalizeRut(q);
    return db.students
      .filter((s) => (curso === '' ? true : curso === 'egresados' ? s.egresado : !s.egresado && s.history[s.history.length - 1].courseIndex === Number(curso)))
      .filter((s) => !nq || normalizeText(`${s.nombres} ${s.apellidos}`).includes(nq) || (nr.length >= 3 && normalizeRut(s.rut).includes(nr)))
      .sort((a, b) => a.history[a.history.length - 1].courseIndex - b.history[b.history.length - 1].courseIndex || a.apellidos.localeCompare(b.apellidos));
  }, [db.students, q, curso]);

  if (!can('students.view')) return <NoAccess />;
  const selected = id ? db.students.find((s) => s.id === id) : undefined;

  return (
    <div>
      <PageHeader
        title="Hoja de Vida del Estudiante"
        subtitle="Historial longitudinal: acompaña al estudiante aunque cambie de curso o repita"
        actions={
          can('students.manage') && (
            <>
              <Button variant="secondary" onClick={() => navigate('/carga')}>
                <Upload className="h-4 w-4" /> Carga masiva
              </Button>
              <Button onClick={() => setNewStudent(true)}>
                <UserPlus className="h-4 w-4" /> Nuevo estudiante
              </Button>
            </>
          )
        }
      />
      <NewStudentModal open={newStudent} onClose={() => setNewStudent(false)} onCreated={(sid) => navigate(`/estudiantes/${sid}`)} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <Card className={cx('flex flex-col lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)]', selected && 'hidden lg:flex')}>
          <div className="space-y-2 border-b border-slate-100 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9" placeholder="Nombre o RUT del alumno…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={curso} onChange={(e) => setCurso(e.target.value)}>
              <option value="">Todos los cursos</option>
              {COURSES.map((c, i) => (
                <option key={c} value={i}>
                  {c}
                </option>
              ))}
              <option value="egresados">Egresados</option>
            </Select>
            <p className="text-xs text-slate-500">{list.length} estudiante(s)</p>
          </div>
          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {list.map((s) => {
              const n = countByStudent.get(s.id) ?? 0;
              return (
                <a
                  key={s.id}
                  href={`#/estudiantes/${s.id}`}
                  className={cx('flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50', selected?.id === s.id && 'bg-brand-50 hover:bg-brand-50')}
                >
                  <Avatar name={`${s.nombres} ${s.apellidos}`} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {s.apellidos}, {s.nombres.split(' ')[0]}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {s.egresado ? 'Egresado/a' : courseName(s.history[s.history.length - 1].courseIndex)} · {s.rut}
                    </p>
                  </div>
                  {n > 0 && <Badge className="bg-slate-100 text-slate-700 ring-slate-200">{n}</Badge>}
                </a>
              );
            })}
            {list.length === 0 && <EmptyState icon={<Search className="h-5 w-5" />} title="Sin resultados" />}
          </div>
        </Card>

        <div>
          {selected ? (
            <StudentProfile s={selected} />
          ) : (
            <Card>
              <EmptyState
                icon={<BookUser className="h-6 w-6" />}
                title="Seleccione un estudiante"
                text="Busque por nombre o RUT para ver su Hoja de Vida, el historial propio y los antecedentes de apoderados / familia."
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

interface Row {
  t: Ticket;
  rol: Rol;
  courseLabel: string;
  via?: string;
}

function TicketTable({ rows, family }: { rows: Row[]; family?: boolean }) {
  if (rows.length === 0)
    return (
      <EmptyState
        icon={family ? <Home className="h-6 w-6" /> : <BookUser className="h-6 w-6" />}
        title={family ? 'Sin antecedentes de apoderados / familia' : 'Sin registros en su historial propio'}
      />
    );
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-100 pl-6">
      {rows.map(({ t, rol, courseLabel, via }) => (
        <li key={t.id} className="relative">
          <span className="absolute -left-[31px] top-4 h-3 w-3 rounded-full border-2 border-white bg-brand-500 ring-2 ring-brand-100" />
          <a href={`#/tickets/${t.id}`} className="block rounded-lg border border-slate-200 p-4 transition hover:border-brand-200 hover:bg-slate-50">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-brand-800 text-white ring-brand-800">{courseLabel}</Badge>
              <span className="text-xs font-medium text-slate-600">{ticketNumber(t)}</span>
              <span className="text-xs text-slate-500">· {fmtDate(t.fechaIncidente)}</span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-900">{t.titulo}</p>
            <p className="text-xs text-slate-500">{t.categoria}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {via && <span className="text-xs text-emerald-800">{via} ·</span>}
              <RolBadge rol={rol} />
              <PrioridadBadge prioridad={t.prioridad} />
              <EstadoBadge estado={t.estado} cierre={t.cierre} />
              <PlazoBadge t={t} />
            </div>
          </a>
        </li>
      ))}
    </ol>
  );
}

function StudentProfile({ s }: { s: Student }) {
  const { db, can, adult, promoteStudent, undoPromotion, notify } = useStore();
  const [tab, setTab] = useState<'propio' | 'familia'>('propio');
  const [confirm, setConfirm] = useState<null | 'promote' | 'repeat'>(null);
  const [addAdult, setAddAdult] = useState(false);
  const last = s.history[s.history.length - 1];

  const own: Row[] = useMemo(
    () =>
      db.tickets
        .flatMap((t) => t.students.filter((x) => x.studentId === s.id).map((x) => ({ t, rol: x.rol, courseLabel: x.courseLabel })))
        .sort((a, b) => b.t.fechaIncidente.localeCompare(a.t.fechaIncidente)),
    [db.tickets, s.id],
  );

  const family: Row[] = useMemo(
    () =>
      db.tickets
        .flatMap((t) =>
          t.adults
            .map((ta) => ({ ta, a: adult(ta.adultId) }))
            .filter(({ a }) => a?.linkedStudentId === s.id && !t.students.some((x) => x.studentId === s.id))
            .map(({ ta, a }) => ({ t, rol: ta.rol, courseLabel: `${courseName(t.courseIndex)} - ${t.year}`, via: `${a!.nombre} (${relacion(a!)})` })),
        )
        .sort((a, b) => b.t.fechaIncidente.localeCompare(a.t.fechaIncidente)),
    [db.tickets, s.id, adult],
  );

  const apoderados = db.adults.filter((a) => a.linkedStudentId === s.id);
  const nextLabel = last.courseIndex === LAST_COURSE ? 'Egreso de 4° Medio A' : `${courseName(last.courseIndex + 1)} (${last.year + 1})`;

  const doPromote = (mode: 'promote' | 'repeat') => {
    const msg = promoteStudent(s.id, mode);
    setConfirm(null);
    if (msg) notify(msg);
  };

  return (
    <div className="space-y-6">
      <a href="#/estudiantes" className="text-sm text-slate-500 hover:text-slate-800 lg:hidden">
        ← Volver al listado
      </a>
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-brand-900 to-brand-700 px-6 py-6 text-white">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-lg font-semibold ring-2 ring-gold-300/60">
              {s.nombres[0]}
              {s.apellidos[0]}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold">
                {s.nombres} {s.apellidos}
              </h2>
              <p className="text-sm text-brand-100">
                RUT {s.rut}{s.fechaNacimiento ? ` · ${age(s.fechaNacimiento)} años` : ''}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-brand-200">Curso actual</p>
              <p className="text-lg font-semibold">{s.egresado ? 'Egresado/a' : courseName(last.courseIndex)}</p>
              <p className="text-xs text-brand-200">Año escolar {last.year}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Trayectoria escolar</p>
            <div className="flex flex-wrap items-center gap-2">
              {s.history.map((h, i) => (
                <div key={`${h.year}-${i}`} className="flex items-center gap-2">
                  <div
                    className={cx(
                      'rounded-lg border px-3 py-2 text-center',
                      i === s.history.length - 1 && !s.egresado ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white',
                    )}
                  >
                    <p className="text-xs font-semibold text-slate-900">{courseName(h.courseIndex)}</p>
                    <p className="text-xs text-slate-500">{h.year}</p>
                    <p
                      className={cx(
                        'text-xs font-medium',
                        h.situacion === 'Repitente' ? 'text-orange-700' : h.situacion === 'Egresado/a' ? 'text-gold-700' : h.situacion === 'Promovido/a' ? 'text-emerald-700' : 'text-brand-700',
                      )}
                    >
                      {h.situacion}
                    </p>
                  </div>
                  {i < s.history.length - 1 && <span className="text-slate-300">→</span>}
                </div>
              ))}
              {s.egresado && (
                <span className="flex items-center gap-1 rounded-lg bg-gold-100 px-3 py-2 text-xs font-medium text-gold-700">
                  <GraduationCap className="h-4 w-4" /> Egresado/a
                </span>
              )}
            </div>
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Adultos vinculados ({apoderados.length})</p>
                {can('students.manage') && (
                  <Button variant="ghost" size="sm" onClick={() => setAddAdult(true)}>
                    <UserPlus className="h-3.5 w-3.5" /> Agregar adulto
                  </Button>
                )}
              </div>
              {apoderados.length === 0 ? (
                <p className="text-xs text-slate-500">Sin adultos vinculados registrados.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {apoderados.map((a) => (
                    <div key={a.id} className="flex items-start gap-2 rounded-lg border border-slate-200 px-3 py-2">
                      <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0 text-xs">
                        <p className="text-sm font-medium text-slate-900">{a.nombre}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1">
                          <Badge className="bg-slate-50 text-slate-700 ring-slate-200">{a.parentesco ?? 'Familiar'}</Badge>
                          {a.apoderado && <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-200">Apoderado/a {a.apoderado.toLowerCase()}</Badge>}
                        </p>
                        {(a.telefono || a.rut) && <p className="mt-0.5 text-slate-500">{[a.rut && `RUT ${a.rut}`, a.telefono].filter(Boolean).join(' · ')}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {can('students.promote') && (
            <div className="flex flex-col gap-2 md:w-64">
              <Button variant="gold" disabled={s.egresado} onClick={() => setConfirm('promote')}>
                <ArrowUpCircle className="h-4 w-4" /> Simular Promoción de Año Escolar
              </Button>
              <Button variant="secondary" size="sm" disabled={s.egresado} onClick={() => setConfirm('repeat')}>
                <Repeat className="h-4 w-4" /> Simular repitencia
              </Button>
              {(s.history.length > 1 || s.egresado) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    undoPromotion(s.id);
                    notify('Último cambio de año escolar revertido.', 'info');
                  }}
                >
                  <Undo2 className="h-4 w-4" /> Revertir último cambio
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Registros" subtitle="Cada incidente conserva el curso y año en que ocurrió" />
        <div className="px-5 pt-2">
          <Tabs
            tabs={[
              { key: 'propio', label: `Historial Propio (${own.length})` },
              { key: 'familia', label: `Antecedentes de Apoderados / Familia (${family.length})` },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
        <div className="p-5">
          {tab === 'familia' && (
            <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              Eventos en que participó un familiar o adulto vinculado al estudiante (apoderados, padres, abuelos, etc.). <strong>No forman parte de la hoja de vida propia del alumno.</strong>
            </p>
          )}
          <TicketTable rows={tab === 'propio' ? own : family} family={tab === 'familia'} />
        </div>
      </Card>

      <AddFamiliarModal open={addAdult} onClose={() => setAddAdult(false)} studentId={s.id} studentName={`${s.nombres.split(' ')[0]} ${s.apellidos.split(' ')[0]}`} />
      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'promote' ? 'Simular Promoción de Año Escolar' : 'Simular repitencia'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button variant={confirm === 'promote' ? 'gold' : 'primary'} onClick={() => confirm && doPromote(confirm)}>
              Confirmar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {confirm === 'promote' ? (
            <>
              <strong>{s.nombres}</strong> pasará de <strong>{courseName(last.courseIndex)} ({last.year})</strong> a <strong>{nextLabel}</strong>.
            </>
          ) : (
            <>
              <strong>{s.nombres}</strong> repetirá <strong>{courseName(last.courseIndex)}</strong> en el año <strong>{last.year + 1}</strong>.
            </>
          )}
        </p>
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Los {own.length} registro(s) del historial propio se conservan con el curso histórico en que ocurrieron (ej. "{own[0]?.courseLabel ?? `${courseName(last.courseIndex)} - ${last.year}`}").
        </p>
      </Modal>
    </div>
  );
}
