import { AlertTriangle, ChevronRight, Gavel, MessageSquareText, Stamp } from 'lucide-react';
import { openJointReviews, unreviewedDictamenes } from '../lib/dictamen';
import { ticketDate, ticketNumber } from '../lib/ticket';
import { PlazoBadge } from './Plazo';
import { PLAZO_STYLE, plazoInfo } from '../lib/plazo';
import { cx } from '../lib/utils';
import type { Ticket } from '../types';
import { courseLabel } from '../lib/courses';
import { useStore } from '../lib/store';
import { fmtDate } from '../lib/utils';
import { Badge, EstadoBadge, PrioridadBadge } from './ui';

export function participantsSummary(t: Ticket, studentName: (id: string) => string, adultName: (id: string) => string): string {
  const names = [...t.students.map((s) => studentName(s.studentId)), ...t.adults.map((a) => adultName(a.adultId))];
  if (names.length === 0) return 'Sin participantes';
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
}

export function TicketRow({ t }: { t: Ticket }) {
  const { student, adult, can } = useStore();
  const sinNota = can('directiva.intervene') && unreviewedDictamenes(t).length > 0;
  const conjunta = (can('directiva.intervene') || can('convivencia.dictamen')) && openJointReviews(t).length > 0;
  const sName = (id: string) => {
    const s = student(id);
    return s ? `${s.nombres.split(' ')[0]} ${s.apellidos.split(' ')[0]}` : '—';
  };
  const aName = (id: string) => adult(id)?.nombre.split(' ').slice(0, 2).join(' ') ?? '—';
  return (
    <a href={`#/tickets/${t.id}`} className="group relative flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
      <span className={cx('absolute inset-y-0 left-0 w-1', PLAZO_STYLE[plazoInfo(t).estado].stripe)} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium tabular-nums text-slate-500">
            {ticketDate(t)} · <span className="font-semibold text-slate-700">{ticketNumber(t)}</span>
          </span>
          <PrioridadBadge prioridad={t.prioridad} />
          <EstadoBadge estado={t.estado} cierre={t.cierre} />
          <PlazoBadge t={t} />
          {conjunta && (
            <Badge className="bg-amber-50 text-amber-800 ring-amber-300">
              <AlertTriangle className="h-3 w-3" /> Revisar en conjunto
            </Badge>
          )}
          {sinNota && (
            <Badge className="bg-brand-50 text-brand-800 ring-brand-200">
              <Gavel className="h-3 w-3" /> Dictamen nuevo
            </Badge>
          )}
        </div>
        <p className="mt-1 truncate text-sm font-medium text-slate-900 group-hover:text-brand-800">{t.titulo}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {courseLabel(t.courseIndex, t.year)} · {t.categoria} · {participantsSummary(t, sName, aName)}
        </p>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1 text-xs text-slate-500 sm:flex">
        <span>Incidente: {fmtDate(t.fechaIncidente)}</span>
        <span className="flex items-center gap-2">
          {t.interventions.length > 0 && (
            <span className="flex items-center gap-0.5 text-gold-700" title="Notas de Dirección">
              <Stamp className="h-3.5 w-3.5" />
              {t.interventions.length}
            </span>
          )}
          {t.interviews.length > 0 && (
            <span className="flex items-center gap-0.5" title="Entrevistas">
              <MessageSquareText className="h-3.5 w-3.5" />
              {t.interviews.length}
            </span>
          )}
        </span>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </a>
  );
}
