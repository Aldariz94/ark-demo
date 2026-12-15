import { ImageIcon } from 'lucide-react';
import { SCHOOL_NAME } from '../lib/config';
import { cx } from '../lib/utils';

/** Espacio reservado para el logo del colegio. */
export function SchoolLogo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <div
      className={cx('flex shrink-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-white/40 bg-white/5 text-white/60', className)}
      style={{ width: size, height: size }}
      title={`Logo ${SCHOOL_NAME}`}
      aria-label={`Espacio para el logo de ${SCHOOL_NAME}`}
    >
      <ImageIcon style={{ width: size * 0.36, height: size * 0.36 }} />
      <span className="font-semibold uppercase leading-none tracking-wider" style={{ fontSize: Math.max(7, size * 0.17), marginTop: size * 0.04 }}>
        Logo
      </span>
    </div>
  );
}
