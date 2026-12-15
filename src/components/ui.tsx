import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Estado, Prioridad, Rol } from '../types';
import { cx, initials } from '../lib/utils';

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-xl border border-slate-200 bg-white shadow-card', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 text-brand-600">{icon}</div>}
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand-800 text-white hover:bg-brand-700 focus-visible:ring-brand-400',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-brand-300',
    ghost: 'text-slate-600 hover:bg-slate-100 focus-visible:ring-brand-300',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-300',
    gold: 'bg-gold-500 text-brand-950 hover:bg-gold-300 focus-visible:ring-gold-300',
  };
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        v[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-100';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputBase, props.className)} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputBase, 'pr-8', props.className)} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputBase, 'min-h-[90px]', props.className)} />;
}

export function Field({ label, children, hint, required, className }: { label: string; children: ReactNode; hint?: string; required?: boolean; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-medium text-slate-700">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', className)}>{children}</span>;
}

const ESTADO_STYLES: Record<Estado, { cls: string; dot: string }> = {
  Abierto: { cls: 'bg-blue-50 text-blue-800 ring-blue-200', dot: 'bg-blue-600' },
  'En seguimiento': { cls: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  Derivado: { cls: 'bg-violet-50 text-violet-800 ring-violet-200', dot: 'bg-violet-600' },
  Cerrado: { cls: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-500' },
};
export function EstadoBadge({ estado, cierre }: { estado: Estado; cierre?: { tipo: string } }) {
  const s = ESTADO_STYLES[estado];
  const conjunta = estado === 'Cerrado' && cierre?.tipo === 'Revisión conjunta';
  return (
    <Badge className={conjunta ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : s.cls}>
      <span className={cx('h-1.5 w-1.5 rounded-full', conjunta ? 'bg-emerald-600' : s.dot)} />
      {conjunta ? 'Cerrado / Revisión conjunta' : estado}
    </Badge>
  );
}

const PRIO_STYLES: Record<Prioridad, string> = {
  Baja: 'bg-slate-50 text-slate-600 ring-slate-200',
  Media: 'bg-sky-50 text-sky-800 ring-sky-200',
  Alta: 'bg-orange-50 text-orange-800 ring-orange-200',
  Crítica: 'bg-red-50 text-red-700 ring-red-300 font-semibold',
};
export function PrioridadBadge({ prioridad }: { prioridad: Prioridad }) {
  return (
    <Badge className={PRIO_STYLES[prioridad]}>
      {prioridad === 'Crítica' && <AlertTriangle className="h-3 w-3" />}
      {prioridad}
    </Badge>
  );
}

const ROL_STYLES: Record<Rol, string> = {
  'Afectado/a': 'bg-rose-50 text-rose-800 ring-rose-200',
  'Involucrado/a': 'bg-amber-50 text-amber-800 ring-amber-200',
  Testigo: 'bg-slate-50 text-slate-700 ring-slate-200',
};
export function RolBadge({ rol }: { rol: Rol }) {
  return <Badge className={ROL_STYLES[rol]}>{rol}</Badge>;
}

export function Avatar({ name, size = 'md', tone = 'brand' }: { name: string; size?: 'sm' | 'md' | 'lg'; tone?: 'brand' | 'gold' | 'slate' }) {
  const sz = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-xs', lg: 'h-14 w-14 text-lg' }[size];
  const tn = { brand: 'bg-brand-100 text-brand-800', gold: 'bg-gold-100 text-gold-700', slate: 'bg-slate-200 text-slate-700' }[tone];
  return <div className={cx('flex shrink-0 items-center justify-center rounded-full font-semibold', sz, tn)}>{initials(name)}</div>;
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400">{icon}</div>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {text && <p className="mt-1 max-w-sm text-xs text-slate-500">{text}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: ReactNode }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={cx(
            '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition',
            value === t.key ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function NoAccess({ text }: { text?: string }) {
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={<AlertTriangle className="h-6 w-6" />}
        title="Sin permisos para esta sección"
        text={text ?? 'Tu perfil actual no tiene acceso a esta pantalla. Cambia de usuario en la barra superior para comprobar los permisos.'}
      />
    </Card>
  );
}
