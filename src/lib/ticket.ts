import type { Ticket } from '../types';

/** Identificador visible del caso: fecha de apertura + número correlativo único. */
export function ticketDate(t: Ticket): string {
  const d = new Date(t.createdAt);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function ticketNumber(t: Ticket): string {
  return `N° ${String(t.numero).padStart(3, '0')}`;
}

export function ticketCode(t: Ticket): string {
  return `${ticketDate(t)} · ${ticketNumber(t)}`;
}
