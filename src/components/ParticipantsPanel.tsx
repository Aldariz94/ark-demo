import { UserRound, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { ROLES, type Rol, type Ticket } from '../types';
import { cx } from '../lib/utils';
import { Avatar, Badge } from './ui';

const COL_STYLE: Record<Rol, { head: string; dot: string; border: string }> = {
  'Afectado/a': { head: 'text-rose-800', dot: 'bg-rose-500', border: 'border-rose-200 bg-rose-50/40' },
  'Involucrado/a': { head: 'text-amber-800', dot: 'bg-amber-500', border: 'border-amber-200 bg-amber-50/40' },
  Testigo: { head: 'text-slate-700', dot: 'bg-slate-400', border: 'border-slate-200 bg-slate-50/60' },
};

/** Participantes del caso agrupados por rol: estudiantes y adultos/apoderados. */
export function ParticipantsPanel({ ticket }: { ticket: Ticket }) {
  const { can, student, adult } = useStore();
  const total = ticket.students.length + ticket.adults.length;

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Users className="h-4 w-4 text-brand-600" /> Participantes y roles en el caso
        </h2>
        <span className="text-xs text-slate-500">
          {ticket.students.length} estudiante(s) · {ticket.adults.length} adulto(s) / apoderado(s)
        </span>
      </div>
      {total === 0 ? (
        <p className="text-sm text-slate-500">Sin participantes registrados.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {ROLES.map((rol) => {
            const st = ticket.students.filter((s) => s.rol === rol);
            const ad = ticket.adults.filter((a) => a.rol === rol);
            const style = COL_STYLE[rol];
            return (
              <div key={rol} className={cx('rounded-lg border p-3', style.border)}>
                <p className={cx('mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide', style.head)}>
                  <span className={cx('h-2 w-2 rounded-full', style.dot)} />
                  {rol}
                  <span className="ml-auto font-normal normal-case text-slate-500">{st.length + ad.length}</span>
                </p>
                {st.length + ad.length === 0 && <p className="py-2 text-xs text-slate-400">—</p>}
                <ul className="space-y-2">
                  {st.map((ts) => {
                    const s = student(ts.studentId);
                    if (!s) return null;
                    const body = (
                      <>
                        <Avatar name={`${s.nombres} ${s.apellidos}`} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className={cx('text-sm font-medium leading-tight', can('students.view') ? 'text-brand-800 group-hover:underline' : 'text-slate-900')}>
                            {s.nombres} {s.apellidos}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Estudiante · {ts.courseLabel}
                          </p>
                          <p className="text-xs text-slate-400">RUT {s.rut}</p>
                        </div>
                      </>
                    );
                    return (
                      <li key={ts.studentId}>
                        {can('students.view') ? (
                          <a href={`#/estudiantes/${s.id}`} title="Ver Hoja de Vida" className="group flex items-start gap-2.5 rounded-md bg-white p-2 ring-1 ring-slate-200 hover:ring-brand-300">
                            {body}
                          </a>
                        ) : (
                          <div className="flex items-start gap-2.5 rounded-md bg-white p-2 ring-1 ring-slate-200">{body}</div>
                        )}
                      </li>
                    );
                  })}
                  {ad.map((ta) => {
                    const a = adult(ta.adultId);
                    if (!a) return null;
                    const linked = a.linkedStudentId ? student(a.linkedStudentId) : undefined;
                    return (
                      <li key={ta.adultId} className="flex items-start gap-2.5 rounded-md bg-white p-2 ring-1 ring-slate-200">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                          <UserRound className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-tight text-slate-900">{a.nombre}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            <Badge className="mr-1 bg-white px-1.5 py-0 text-xs text-slate-600 ring-slate-200">{a.tipo === 'Familiar' ? (a.parentesco ?? 'Familiar') : a.tipo}</Badge>
                            {a.apoderado && <Badge className="mr-1 bg-emerald-50 px-1.5 py-0 text-xs text-emerald-800 ring-emerald-200">Apoderado/a {a.apoderado.toLowerCase()}</Badge>}
                            {a.detalle}
                          </p>
                          {linked && (
                            <p className="text-xs text-emerald-700">
                              {a.parentesco ?? 'Familiar'} de:{' '}
                              {can('students.view') ? (
                                <a className="font-medium hover:underline" href={`#/estudiantes/${linked.id}`}>
                                  {linked.nombres} {linked.apellidos}
                                </a>
                              ) : (
                                `${linked.nombres} ${linked.apellidos}`
                              )}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
