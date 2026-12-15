import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  History,
  Lock,
  MapPin,
  School,
  User as UserIcon,
} from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import { DictamenSection } from '../components/DictamenSection';
import { InterviewLog } from '../components/InterviewLog';
import { PlazoBar } from '../components/Plazo';
import { ParticipantsPanel } from '../components/ParticipantsPanel';
import { ticketDate, ticketNumber } from '../lib/ticket';
import { courseLabel } from '../lib/courses';
import { ESTADOS, PRIORIDADES, type Estado, type Prioridad } from '../types';
import { Badge, Card, CardHeader, EstadoBadge, Field, NoAccess, PrioridadBadge, Select } from '../components/ui';
import { fmtDate, fmtDateTime } from '../lib/utils';

export function TicketDetail({ id }: { id: string }) {
  const { db, can, visibleTickets, updateTicketStatus, notify } = useStore();
  const ticket = visibleTickets.find((t) => t.id === id);
  const exists = db.tickets.some((t) => t.id === id);

  if (!ticket) {
    return exists ? (
      <NoAccess text="Este caso fue reportado por otro usuario. Su perfil solo permite ver los casos que usted mismo reportó." />
    ) : (
      <NoAccess text="El caso solicitado no existe o fue eliminado al restablecer la demo." />
    );
  }

  const canSeeReserved = can('casos.view_all') || can('directiva.intervene') || can('interviews.manage') || can('convivencia.dictamen');

  return (
    <div>
      <button onClick={() => navigate('/tickets')} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Volver a la bandeja
      </button>

      {/* Encabezado */}
      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand-800 px-2 py-0.5 text-xs font-semibold text-white">{ticketNumber(ticket)}</span>
          <span className="text-xs text-slate-500">Abierto el {ticketDate(ticket)}</span>
          <PrioridadBadge prioridad={ticket.prioridad} />
          <EstadoBadge estado={ticket.estado} cierre={ticket.cierre} />
          <Badge className="bg-white text-slate-600 ring-slate-200">{ticket.categoria}</Badge>
        </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{ticket.titulo}</h1>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
          <span className="flex items-center gap-1.5">
            <School className="h-4 w-4" /> {courseLabel(ticket.courseIndex, ticket.year)}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" /> Incidente: {fmtDate(ticket.fechaIncidente)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" /> {ticket.lugar}
          </span>
          <span className="flex items-center gap-1.5">
            <UserIcon className="h-4 w-4" /> Reportado por {ticket.createdByName}
          </span>
        </div>
        <PlazoBar t={ticket} />
        <p className="mt-4 whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">{ticket.descripcion}</p>
        <ParticipantsPanel ticket={ticket} />
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <DictamenSection ticket={ticket} canSeeReserved={canSeeReserved} />

          <InterviewLog ticket={ticket} canSeeReserved={canSeeReserved} />
        </div>

        <div className="space-y-6">
          {/* Gestión */}
          <Card>
            <CardHeader icon={<ClipboardList className="h-5 w-5" />} title="Gestión del caso" />
            <div className="space-y-3 p-5">
              <Field label="Estado">
                <Select
                  value={ticket.estado}
                  disabled={!can('casos.manage')}
                  onChange={(e) => {
                    updateTicketStatus(ticket.id, { estado: e.target.value as Estado });
                    notify(`Estado actualizado a "${e.target.value}".`);
                  }}
                >
                  {ESTADOS.map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Prioridad">
                <Select
                  value={ticket.prioridad}
                  disabled={!can('casos.manage')}
                  onChange={(e) => {
                    updateTicketStatus(ticket.id, { prioridad: e.target.value as Prioridad });
                    notify(`Prioridad actualizada a "${e.target.value}".`);
                  }}
                >
                  {PRIORIDADES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
              </Field>
              {!can('casos.manage') && (
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" /> Solo lectura para su perfil.
                </p>
              )}
            </div>
          </Card>

          {/* Actividad */}
          <Card>
            <CardHeader icon={<History className="h-5 w-5" />} title="Historial de actividad" />
            <ul className="space-y-3 p-5">
              {[...ticket.activity].reverse().map((a) => (
                <li key={a.id} className="text-xs">
                  <p className="text-slate-700">{a.text}</p>
                  <p className="text-slate-400">
                    {a.userName} · {fmtDateTime(a.at)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
