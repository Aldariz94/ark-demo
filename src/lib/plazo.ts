import type { Ticket } from '../types';

/** Plazo máximo para resolver un caso, en días corridos desde su apertura. */
export const PLAZO_DIAS = 15;
/** El plazo se divide en 3 bloques iguales (verde, amarillo, rojo). */
export const BLOQUE_DIAS = PLAZO_DIAS / 3;

/**
 * Semáforo del plazo según los días que le quedan a un caso abierto:
 * - verde:    11 a 15 días
 * - amarillo:  6 a 10 días
 * - rojo:      0 a 5 días
 * - vencido:  superó los 15 días
 */
export type PlazoEstado = 'verde' | 'amarillo' | 'rojo' | 'vencido' | 'cerrado-en-plazo' | 'cerrado-fuera-de-plazo';

export interface PlazoInfo {
  estado: PlazoEstado;
  /** Días transcurridos desde la apertura (hasta hoy o hasta el cierre). */
  dias: number;
  /** Días que faltan para el vencimiento (negativo si ya venció). Solo casos abiertos. */
  restantes: number;
  limite: Date;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const diffDays = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);

export function plazoInfo(t: Ticket, now = new Date()): PlazoInfo {
  const apertura = new Date(t.createdAt);
  const limite = startOfDay(apertura);
  limite.setDate(limite.getDate() + PLAZO_DIAS);
  if (t.estado === 'Cerrado') {
    const dias = diffDays(apertura, t.cerradoAt ? new Date(t.cerradoAt) : now);
    return { estado: dias <= PLAZO_DIAS ? 'cerrado-en-plazo' : 'cerrado-fuera-de-plazo', dias, restantes: 0, limite };
  }
  const dias = diffDays(apertura, now);
  const restantes = PLAZO_DIAS - dias;
  const estado: PlazoEstado =
    restantes < 0 ? 'vencido' : restantes <= BLOQUE_DIAS ? 'rojo' : restantes <= BLOQUE_DIAS * 2 ? 'amarillo' : 'verde';
  return { estado, dias, restantes, limite };
}

export function isAbierto(e: PlazoEstado) {
  return e === 'verde' || e === 'amarillo' || e === 'rojo' || e === 'vencido';
}

/** Texto breve del plazo, por ejemplo "Quedan 12 días" o "Vencido hace 4 días". */
export function plazoTexto(p: PlazoInfo): string {
  const d = (n: number) => `${n} día${n === 1 ? '' : 's'}`;
  switch (p.estado) {
    case 'vencido':
      return `Vencido hace ${d(-p.restantes)}`;
    case 'verde':
    case 'amarillo':
    case 'rojo':
      return p.restantes === 0 ? 'Vence hoy' : `Quedan ${d(p.restantes)}`;
    case 'cerrado-en-plazo':
      return `Resuelto en ${d(p.dias)}`;
    case 'cerrado-fuera-de-plazo':
      return `Resuelto en ${d(p.dias)} (fuera de plazo)`;
  }
}

export const PLAZO_LABEL: Record<PlazoEstado, string> = {
  verde: `En plazo (${BLOQUE_DIAS * 2 + 1}–${PLAZO_DIAS} días)`,
  amarillo: `Atención (${BLOQUE_DIAS + 1}–${BLOQUE_DIAS * 2} días)`,
  rojo: `Urgente (0–${BLOQUE_DIAS} días)`,
  vencido: 'Vencidos',
  'cerrado-en-plazo': 'Resueltos en plazo',
  'cerrado-fuera-de-plazo': 'Resueltos fuera de plazo',
};

export const PLAZO_STYLE: Record<PlazoEstado, { badge: string; bar: string; text: string; stripe: string }> = {
  verde: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-300', bar: 'bg-emerald-500', text: 'text-emerald-700', stripe: 'bg-emerald-500' },
  amarillo: { badge: 'bg-amber-50 text-amber-800 ring-amber-300', bar: 'bg-amber-400', text: 'text-amber-700', stripe: 'bg-amber-400' },
  rojo: { badge: 'bg-red-50 text-red-700 ring-red-300', bar: 'bg-red-500', text: 'text-red-700', stripe: 'bg-red-500' },
  vencido: { badge: 'bg-red-600 text-white ring-red-600', bar: 'bg-red-700', text: 'text-red-700', stripe: 'bg-red-700' },
  'cerrado-en-plazo': { badge: 'bg-slate-50 text-slate-600 ring-slate-200', bar: 'bg-emerald-500', text: 'text-emerald-700', stripe: '' },
  'cerrado-fuera-de-plazo': { badge: 'bg-slate-50 text-slate-600 ring-slate-200', bar: 'bg-orange-500', text: 'text-orange-700', stripe: '' },
};
