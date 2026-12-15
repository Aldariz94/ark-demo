/** Tamaño general del texto, elegido por cada usuario y guardado en este navegador. */
export type TextSize = 'normal' | 'grande' | 'extra';

const KEY = 'ark-text-size';
const SCALE: Record<TextSize, string> = { normal: '100%', grande: '112.5%', extra: '125%' };

export function getTextSize(): TextSize {
  const v = localStorage.getItem(KEY);
  return v === 'grande' || v === 'extra' ? v : 'normal';
}

export function applyTextSize(size: TextSize) {
  document.documentElement.style.fontSize = SCALE[size];
  localStorage.setItem(KEY, size);
}
