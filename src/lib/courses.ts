export const COURSES: string[] = [
  'Prekínder A',
  'Kínder A',
  '1° Básico A',
  '2° Básico A',
  '3° Básico A',
  '4° Básico A',
  '5° Básico A',
  '6° Básico A',
  '7° Básico A',
  '8° Básico A',
  '1° Medio A',
  '2° Medio A',
  '3° Medio A',
  '4° Medio A',
];

export const LAST_COURSE = COURSES.length - 1;

export function courseName(index: number): string {
  return COURSES[index] ?? '—';
}

export function courseLabel(index: number, year: number): string {
  return `${courseName(index)} - ${year}`;
}

export interface Nivel {
  nombre: string;
  indices: number[];
}

export const NIVELES: Nivel[] = [
  { nombre: 'Educación Parvularia', indices: [0, 1] },
  { nombre: '1° Ciclo Básico (1°–4°)', indices: [2, 3, 4, 5] },
  { nombre: '2° Ciclo Básico (5°–8°)', indices: [6, 7, 8, 9] },
  { nombre: 'Enseñanza Media (1°–4°)', indices: [10, 11, 12, 13] },
];
