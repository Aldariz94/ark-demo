import type { Dictamen, Intervention, Ticket } from '../types';

export type DictamenEstado = 'Sin nota de Dirección' | 'Visto bueno de Dirección' | 'Revisión conjunta solicitada' | 'Revisado en conjunto' | 'Con observación de Dirección';

export function responsesFor(t: Ticket, dc: Dictamen): Intervention[] {
  return t.interventions.filter((i) => i.dictamenId === dc.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function dictamenEstado(t: Ticket, dc: Dictamen): DictamenEstado {
  const r = responsesFor(t, dc);
  if (r.some((i) => i.tipo === 'Revisar en conjunto' && !i.resueltaAt)) return 'Revisión conjunta solicitada';
  if (r.length === 0) return 'Sin nota de Dirección';
  const last = r[r.length - 1];
  if (last.tipo === 'Visto bueno') return 'Visto bueno de Dirección';
  if (last.tipo === 'Revisar en conjunto') return 'Revisado en conjunto';
  return 'Con observación de Dirección';
}

/** Dictámenes que Dirección aún no ha revisado. */
export function unreviewedDictamenes(t: Ticket): Dictamen[] {
  return t.dictamenes.filter((dc) => !t.interventions.some((i) => i.dictamenId === dc.id));
}

/** Alertas de revisión conjunta abiertas por Dirección. */
export function openJointReviews(t: Ticket): Intervention[] {
  return t.interventions.filter((i) => i.tipo === 'Revisar en conjunto' && !i.resueltaAt);
}
