import { useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Lock, MessageSquareText, Plus, UserPlus, UserRound } from 'lucide-react';
import { useStore, type ParticipantChange } from '../lib/store';
import { COURSES, courseName } from '../lib/courses';
import { PARENTESCOS, ROLES, type ApoderadoTipo, type InterviewTipo, type Parentesco, type Rol, type Ticket } from '../types';
import { cx, fmtDateTime, toLocalInput } from '../lib/utils';
import { relacionDe } from '../lib/adults';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, RolBadge, Select, Textarea } from './ui';

export const TIPO_LABEL: Record<InterviewTipo, string> = {
  Alumno: 'Estudiante',
  Apoderado: 'Familiar / Apoderado/a',
  Docente: 'Docente / Funcionario',
};

const TIPO_STYLE: Record<InterviewTipo, { badge: string; bar: string }> = {
  Alumno: { badge: 'bg-brand-50 text-brand-800 ring-brand-200', bar: 'bg-brand-600' },
  Apoderado: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200', bar: 'bg-emerald-600' },
  Docente: { badge: 'bg-gold-100 text-gold-700 ring-gold-300', bar: 'bg-gold-500' },
};

interface Candidate {
  key: string;
  nombre: string;
  detalle: string;
  tipo: InterviewTipo;
  grupo: 'Estudiantes del caso' | 'Familiares y apoderados' | 'Docentes y funcionarios';
  ref: { kind: 'student' | 'adult'; id: string };
  /** Rol actual en el caso; undefined si aún no participa. */
  rol?: Rol;
}

const OTRA = '__otra__';

const emptyForm = () => ({ who: '', rol: '' as Rol | '', otroNombre: '', otroDetalle: '', otroStudentId: '', otroLinked: '', otroParentesco: 'Madre' as Parentesco, otroApoderado: '' as ApoderadoTipo | '', otroTipo: 'Apoderado' as InterviewTipo, fecha: toLocalInput(new Date()), motivo: '', resumen: '', acuerdos: '' });

export function InterviewLog({ ticket, canSeeReserved }: { ticket: Ticket; canSeeReserved: boolean }) {
  const { db, can, student, adult, addInterview, notify } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  /** Personas que se pueden entrevistar: participantes del caso y apoderados registrados de los estudiantes. */
  const candidates = useMemo(() => {
    const list: Candidate[] = [];
    const studentIds = ticket.students.map((s) => s.studentId);
    ticket.students.forEach((ts) => {
      const s = student(ts.studentId);
      if (s) list.push({ key: `s:${s.id}`, nombre: `${s.nombres} ${s.apellidos}`, detalle: ts.courseLabel, tipo: 'Alumno', grupo: 'Estudiantes del caso', ref: { kind: 'student', id: s.id }, rol: ts.rol });
    });
    const adultIds = new Set<string>();
    ticket.adults.forEach((ta) => {
      const a = adult(ta.adultId);
      if (!a) return;
      adultIds.add(a.id);
      const linked = a.linkedStudentId ? student(a.linkedStudentId) : undefined;
      if (a.tipo === 'Familiar') {
        list.push({
          key: `a:${a.id}`,
          nombre: a.nombre,
          detalle: relacionDe(a, linked),
          tipo: 'Apoderado',
          grupo: 'Familiares y apoderados',
          ref: { kind: 'adult', id: a.id },
          rol: ta.rol,
        });
      } else {
        list.push({ key: `a:${a.id}`, nombre: a.nombre, detalle: a.tipo, tipo: 'Docente', grupo: 'Docentes y funcionarios', ref: { kind: 'adult', id: a.id }, rol: ta.rol });
      }
    });
    db.adults
      .filter((a) => a.tipo === 'Familiar' && a.linkedStudentId && studentIds.includes(a.linkedStudentId) && !adultIds.has(a.id))
      .forEach((a) => {
        const s = student(a.linkedStudentId!)!;
        list.push({ key: `a:${a.id}`, nombre: a.nombre, detalle: `${relacionDe(a, s)} (registrado/a)`, tipo: 'Apoderado', grupo: 'Familiares y apoderados', ref: { kind: 'adult', id: a.id } });
      });
    return list;
  }, [ticket, db.adults, student, adult]);

  const selected = candidates.find((c) => c.key === form.who);
  const isOther = form.who === OTRA;
  const tipo: InterviewTipo | null = selected ? selected.tipo : isOther ? form.otroTipo : null;
  const grupos = ['Estudiantes del caso', 'Familiares y apoderados', 'Docentes y funcionarios'] as const;

  const interviews = [...ticket.interviews].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const caseStudents = ticket.students.map((ts) => student(ts.studentId)).filter((x): x is NonNullable<typeof x> => !!x);
  const otherStudents = db.students
    .filter((x) => !x.egresado && !ticket.students.some((ts) => ts.studentId === x.id))
    .sort((a, b) => a.history[a.history.length - 1].courseIndex - b.history[b.history.length - 1].courseIndex || a.apellidos.localeCompare(b.apellidos));

  /** ¿Puede quedar sin rol? Solo adultos (p. ej. un apoderado que entrega antecedentes). Un estudiante siempre tiene rol. */
  const rolOptional = selected ? selected.tipo !== 'Alumno' && !selected.rol : isOther && form.otroTipo !== 'Alumno';

  const rolHint = (() => {
    const r = form.rol;
    if (selected?.rol) {
      if (!r || r === selected.rol) return { text: `Participa en el caso como ${selected.rol}.`, tone: 'slate' };
      return { text: `Su rol en el caso cambiará de "${selected.rol}" a "${r}".`, tone: 'amber' };
    }
    if (!selected && !isOther) return null;
    if (r) return { text: `Se agregará al caso como nuevo/a ${r === 'Testigo' ? 'testigo' : r.toLowerCase()}.`, tone: 'emerald' };
    return { text: 'Se registra la entrevista sin agregarlo/a como participante del caso.', tone: 'slate' };
  })();

  const submit = () => {
    let nombre = '';
    let change: ParticipantChange = { kind: 'none' };
    const rol = form.rol || null;

    if (selected) {
      nombre = `${selected.nombre}${selected.tipo === 'Alumno' ? '' : ` (${selected.detalle.replace(' (registrado/a)', '')})`}`;
      const finalRol = rol ?? selected.rol ?? null;
      if (selected.ref.kind === 'student') change = { kind: 'student', studentId: selected.ref.id, rol: finalRol as Rol };
      else change = { kind: 'adult', adultId: selected.ref.id, rol: finalRol };
    } else if (isOther) {
      if (form.otroTipo === 'Alumno') {
        const st = student(form.otroStudentId);
        if (!st) return notify('Seleccione al estudiante entrevistado.', 'error');
        if (!rol) return notify('Indique el rol del estudiante en el caso.', 'error');
        nombre = `${st.nombres} ${st.apellidos}`;
        change = { kind: 'student', studentId: st.id, rol };
      } else {
        if (form.otroNombre.trim().length < 3) return notify('Escriba el nombre de la persona entrevistada.', 'error');
        const linked = form.otroLinked ? student(form.otroLinked) : undefined;
        const isApod = form.otroTipo === 'Apoderado';
        const famAdult = { tipo: 'Familiar' as const, parentesco: form.otroParentesco, apoderado: form.otroApoderado || undefined };
        nombre = `${form.otroNombre.trim()} (${isApod ? relacionDe({ id: '', nombre: '', ...famAdult }, linked) : form.otroDetalle.trim() || 'Docente / Funcionario'})`;
        change = {
          kind: 'newAdult',
          adult: {
            nombre: form.otroNombre.trim(),
            ...(isApod ? famAdult : { tipo: 'Docente' as const }),
            detalle: !isApod && form.otroDetalle.trim() ? form.otroDetalle.trim() : undefined,
            linkedStudentId: isApod && linked ? linked.id : undefined,
          },
          rol,
        };
      }
    }
    if (!tipo || !nombre) return notify('Seleccione a la persona entrevistada.', 'error');
    if (!form.resumen.trim()) return notify('Escriba el resumen de la entrevista.', 'error');
    addInterview(
      ticket.id,
      { tipo, entrevistado: nombre, fecha: new Date(form.fecha).toISOString(), motivo: form.motivo.trim() || '—', resumen: form.resumen.trim(), acuerdos: form.acuerdos.trim() || '—' },
      change,
    );
    setForm(emptyForm());
    setShowForm(false);
    notify(
      change.kind !== 'none' && change.rol && !(selected?.rol)
        ? `Entrevista registrada. ${nombre.split(' (')[0]} se agregó al caso como ${change.rol}.`
        : 'Entrevista agregada a la bitácora.',
    );
  };

  return (
    <Card>
      <CardHeader
        icon={<MessageSquareText className="h-5 w-5" />}
        title="Bitácora de Entrevistas"
        subtitle={`${ticket.interviews.length} entrevista(s) · de la más reciente a la más antigua`}
        action={
          can('interviews.manage') &&
          canSeeReserved && (
            <Button
              size="sm"
              variant={showForm ? 'secondary' : 'primary'}
              onClick={() => {
                setShowForm((s) => !s);
                setForm(emptyForm());
              }}
            >
              <Plus className="h-4 w-4" /> {showForm ? 'Cancelar' : 'Nueva entrevista'}
            </Button>
          )
        }
      />

      {showForm && (
        <div className="border-b border-slate-100 bg-slate-50 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="¿A quién se entrevista?" required className="sm:col-span-2">
              <Select
                value={form.who}
                onChange={(e) => {
                  const c = candidates.find((x) => x.key === e.target.value);
                  setForm({ ...form, who: e.target.value, rol: c?.rol ?? '' });
                }}
              >
                <option value="">Seleccione a la persona…</option>
                {grupos.map((g) => {
                  const items = candidates.filter((c) => c.grupo === g);
                  return items.length ? (
                    <optgroup key={g} label={g}>
                      {items.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.nombre} — {c.detalle}
                          {c.rol ? ` · ${c.rol}` : ''}
                        </option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
                <optgroup label="Otra persona">
                  <option value={OTRA}>Otra persona (no registrada en el caso)…</option>
                </optgroup>
              </Select>
            </Field>
            <Field label="Fecha y hora" required>
              <Input type="datetime-local" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
            </Field>

            {isOther && (
              <>
                <Field label="Calidad" required>
                  <Select value={form.otroTipo} onChange={(e) => setForm({ ...form, otroTipo: e.target.value as InterviewTipo, rol: e.target.value === 'Alumno' ? 'Testigo' : form.rol })}>
                    {(Object.keys(TIPO_LABEL) as InterviewTipo[]).map((t) => (
                      <option key={t} value={t}>
                        {TIPO_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                </Field>
                {form.otroTipo === 'Alumno' ? (
                  <Field label="Estudiante" required className="sm:col-span-2">
                    <Select value={form.otroStudentId} onChange={(e) => setForm({ ...form, otroStudentId: e.target.value })}>
                      <option value="">Seleccione estudiante…</option>
                      {COURSES.map((c, ci) => {
                        const items = otherStudents.filter((x) => x.history[x.history.length - 1].courseIndex === ci);
                        return items.length ? (
                          <optgroup key={c} label={c}>
                            {items.map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.apellidos}, {x.nombres} · {x.rut}
                              </option>
                            ))}
                          </optgroup>
                        ) : null;
                      })}
                    </Select>
                  </Field>
                ) : (
                  <>
                    <Field label="Nombre completo" required>
                      <Input value={form.otroNombre} onChange={(e) => setForm({ ...form, otroNombre: e.target.value })} placeholder="Ej: Osvaldo Soto Cofré" />
                    </Field>
                    {form.otroTipo === 'Apoderado' ? (
                      <>
                      <Field label="Parentesco / relación">
                        <Select value={form.otroParentesco} onChange={(e) => setForm({ ...form, otroParentesco: e.target.value as Parentesco })}>
                          {PARENTESCOS.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="¿Es apoderado/a?">
                        <Select value={form.otroApoderado} onChange={(e) => setForm({ ...form, otroApoderado: e.target.value as ApoderadoTipo | '' })}>
                          <option value="">No es apoderado/a</option>
                          <option value="Titular">Apoderado/a titular</option>
                          <option value="Suplente">Apoderado/a suplente</option>
                        </Select>
                      </Field>
                      <Field label="Familiar de">
                        <Select value={form.otroLinked} onChange={(e) => setForm({ ...form, otroLinked: e.target.value })}>
                          <option value="">— Sin vincular —</option>
                          {caseStudents.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.nombres} {x.apellidos} ({courseName(x.history[x.history.length - 1].courseIndex)})
                            </option>
                          ))}
                        </Select>
                      </Field>
                      </>
                    ) : (
                      <Field label="Cargo">
                        <Input value={form.otroDetalle} onChange={(e) => setForm({ ...form, otroDetalle: e.target.value })} placeholder="Ej: Profesora de Historia" />
                      </Field>
                    )}
                  </>
                )}
              </>
            )}

            {(selected || isOther) && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 sm:col-span-3">
                <p className="mb-2 text-xs font-medium text-slate-700">
                  Rol en el caso {!rolOptional && <span className="text-red-600">*</span>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm({ ...form, rol: r })}
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                        form.rol === r ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      {r}
                    </button>
                  ))}
                  {rolOptional && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, rol: '' })}
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                        form.rol === '' ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      Sin rol (solo entrega antecedentes)
                    </button>
                  )}
                </div>
                {rolHint && (
                  <p
                    className={cx(
                      'mt-2 flex items-center gap-1.5 text-xs',
                      rolHint.tone === 'emerald' && 'text-emerald-700',
                      rolHint.tone === 'amber' && 'text-amber-700',
                      rolHint.tone === 'slate' && 'text-slate-500',
                    )}
                  >
                    {rolHint.tone === 'emerald' && <UserPlus className="h-3.5 w-3.5" />}
                    {rolHint.tone === 'amber' && <ArrowRight className="h-3.5 w-3.5" />}
                    {rolHint.text}
                  </p>
                )}
              </div>
            )}

            {tipo && (
              <p className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-3">
                Se registrará como <Badge className={TIPO_STYLE[tipo].badge}>Entrevista a {TIPO_LABEL[tipo]}</Badge>
              </p>
            )}

            <Field label="Motivo" className="sm:col-span-3">
              <Input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Ej: Relato de los hechos, contención, información de medidas…" />
            </Field>
            <Field label="Resumen de la entrevista" required className="sm:col-span-3">
              <Textarea value={form.resumen} onChange={(e) => setForm({ ...form, resumen: e.target.value })} />
            </Field>
            <Field label="Acuerdos y compromisos" className="sm:col-span-3">
              <Textarea className="min-h-[60px]" value={form.acuerdos} onChange={(e) => setForm({ ...form, acuerdos: e.target.value })} />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={submit}>Guardar entrevista</Button>
          </div>
        </div>
      )}

      <div className="p-5">
        {!canSeeReserved ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4" /> {ticket.interviews.length} entrevista(s) registrada(s). Contenido reservado.
          </p>
        ) : interviews.length === 0 ? (
          <EmptyState icon={<MessageSquareText className="h-6 w-6" />} title="Sin entrevistas registradas" />
        ) : (
          <ol className="relative space-y-4 pl-7 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-0.5 before:bg-slate-200">
            {interviews.map((iv, i) => {
              const st = TIPO_STYLE[iv.tipo];
              return (
                <li key={iv.id} className="relative">
                  <span className={cx('absolute -left-7 top-4 h-[18px] w-[18px] rounded-full border-[3px] border-white ring-1 ring-slate-200', st.bar)} />
                  <article className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                      <span className="text-xs font-semibold text-slate-400">#{interviews.length - i}</span>
                      <Badge className={st.badge}>Entrevista a {TIPO_LABEL[iv.tipo]}</Badge>
                      <span className="flex items-center gap-1 text-xs text-slate-600">
                        <CalendarClock className="h-3.5 w-3.5" /> {fmtDateTime(iv.fecha)}
                      </span>
                      <span className="ml-auto text-xs text-slate-500">Responsable: {iv.responsableName}</span>
                    </header>
                    <div className="px-4 py-3">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <UserRound className="h-4 w-4 text-slate-400" /> {iv.entrevistado}
                        {iv.rolEnCaso && <RolBadge rol={iv.rolEnCaso} />}
                        {iv.cambio === 'nuevo' && <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-200">Nuevo en el caso</Badge>}
                        {iv.cambio === 'rol' && iv.rolAnterior && (
                          <Badge className="bg-amber-50 text-amber-800 ring-amber-200">Antes: {iv.rolAnterior}</Badge>
                        )}
                      </p>
                      {iv.motivo && iv.motivo !== '—' && <p className="mt-0.5 text-xs text-slate-500">Motivo: {iv.motivo}</p>}
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{iv.resumen}</p>
                      {iv.acuerdos && iv.acuerdos !== '—' && (
                        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                          <strong>Acuerdos:</strong> {iv.acuerdos}
                        </p>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
