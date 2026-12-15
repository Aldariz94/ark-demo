import type { Adult, Student } from '../types';

const corto = (s: Student) => `${s.nombres.split(' ')[0]} ${s.apellidos.split(' ')[0]}`;

/** Relación del adulto, por ejemplo "Madre · Apoderado/a titular" o "Abuelo/a". Para funcionarios, su tipo. */
export function relacion(a: Adult): string {
  if (a.tipo !== 'Familiar') return a.tipo;
  const base = a.parentesco ?? 'Familiar';
  return a.apoderado ? `${base} · Apoderado/a ${a.apoderado.toLowerCase()}` : base;
}

/** Relación con el estudiante, por ejemplo "Abuelo/a de Benjamín Soto". */
export function relacionDe(a: Adult, s?: Student): string {
  if (a.tipo !== 'Familiar') return a.detalle ? `${a.tipo} · ${a.detalle}` : a.tipo;
  const base = a.parentesco ?? 'Familiar';
  const de = s ? ` de ${corto(s)}` : '';
  return a.apoderado ? `${base}${de} · Apoderado/a ${a.apoderado.toLowerCase()}` : `${base}${de}`;
}
