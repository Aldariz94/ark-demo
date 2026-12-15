import { Clock } from 'lucide-react';
import { PLAZO_DIAS, PLAZO_STYLE, plazoInfo, plazoTexto } from '../lib/plazo';
import type { Ticket } from '../types';
import { cx } from '../lib/utils';
import { Badge } from './ui';

const fmt = (d: Date) => d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Etiqueta del plazo de resolución: verde, amarilla o roja según los días que quedan; gris si está cerrado. */
export function PlazoBadge({ t }: { t: Ticket }) {
  const p = plazoInfo(t);
  return (
    <Badge className={PLAZO_STYLE[p.estado].badge}>
      <Clock className="h-3 w-3" /> {plazoTexto(p)}
    </Badge>
  );
}

/** Barra del plazo de resolución para el detalle del caso. */
export function PlazoBar({ t }: { t: Ticket }) {
  const p = plazoInfo(t);
  const st = PLAZO_STYLE[p.estado];
  const cerrado = t.estado === 'Cerrado';
  const pct = Math.min(100, Math.max(3, (p.dias / PLAZO_DIAS) * 100));
  return (
    <div className="mt-4 rounded-lg border border-slate-200 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-slate-800">
          <Clock className="h-4 w-4 text-slate-500" /> Plazo de resolución: {PLAZO_DIAS} días
        </span>
        <span className={cx('font-semibold', st.text)}>{plazoTexto(p)}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={cx('h-full rounded-full', st.bar)} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {cerrado
          ? `Abierto el ${fmt(new Date(t.createdAt))} · cerrado el ${t.cerradoAt ? fmt(new Date(t.cerradoAt)) : '—'} · fecha límite era el ${fmt(p.limite)}`
          : `Día ${Math.max(0, p.dias)} de ${PLAZO_DIAS} · fecha límite: ${fmt(p.limite)}`}
      </p>
    </div>
  );
}

/** Leyenda del semáforo de plazos. */
export function PlazoLegend() {
  const items: [string, string][] = [
    ['bg-emerald-500', '11–15 días'],
    ['bg-amber-400', '6–10 días'],
    ['bg-red-500', '0–5 días'],
    ['bg-red-700', 'Vencido'],
  ];
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      <span className="font-medium text-slate-600">Plazo restante:</span>
      {items.map(([c, l]) => (
        <span key={l} className="flex items-center gap-1">
          <span className={cx('h-2.5 w-2.5 rounded-full', c)} /> {l}
        </span>
      ))}
    </span>
  );
}
