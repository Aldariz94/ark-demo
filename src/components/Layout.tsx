import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookUser,
  ChevronDown,
  Inbox,
  LayoutDashboard,
  Menu,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  X,
  CheckCircle2,
  Info,
  AlertCircle,
  LogOut,
  Upload,
} from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import type { Permission } from '../types';
import { cx } from '../lib/utils';
import { SchoolLogo } from './SchoolLogo';
import { applyTextSize, getTextSize, type TextSize } from '../lib/fontSize';
import { SCHOOL_NAME, SCHOOL_SUBTITLE } from '../lib/config';
import { Avatar, Button, Modal } from './ui';

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
  perm: Permission[];
}

const NAV: NavItem[] = [
  { path: 'dashboard', label: 'Dashboard Ejecutivo', icon: <LayoutDashboard className="h-4 w-4" />, perm: ['dashboard.view'] },
  { path: 'tickets', label: 'Bandeja de Casos', icon: <Inbox className="h-4 w-4" />, perm: ['casos.view_all', 'casos.view_own'] },
  { path: 'nuevo', label: 'Nuevo Caso', icon: <PlusCircle className="h-4 w-4" />, perm: ['casos.create'] },
  { path: 'estudiantes', label: 'Hoja de Vida', icon: <BookUser className="h-4 w-4" />, perm: ['students.view'] },
  { path: 'usuarios', label: 'Usuarios y Permisos', icon: <ShieldCheck className="h-4 w-4" />, perm: ['users.view', 'users.manage', 'permissions.manage'] },
  { path: 'carga', label: 'Carga masiva', icon: <Upload className="h-4 w-4" />, perm: ['students.manage', 'users.manage'] },
];

export function visibleNav(can: (p: Permission) => boolean) {
  return NAV.filter((n) => n.perm.some(can));
}

function Brand() {
  return (
    <div className="px-5 pb-5 pt-6">
      <div className="flex items-center gap-3">
        <SchoolLogo size={40} />
        <div className="text-[28px] font-bold leading-none tracking-[0.18em] text-white">A.R.K.</div>
      </div>
      <p className="mt-2 text-xs italic leading-snug text-brand-200/80">Accompaniment, Record &amp; Knowledge System</p>
    </div>
  );
}

function Sidebar({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  const { can } = useStore();
  return (
    <div className="flex h-full flex-col bg-brand-900">
      <Brand />
      <div className="mx-5 mb-3 h-px bg-white/10" />
      <nav className="flex-1 space-y-1 px-3">
        {visibleNav(can).map((n) => {
          const active = current === n.path;
          return (
            <a
              key={n.path}
              href={`#/${n.path}`}
              onClick={onNavigate}
              className={cx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                active ? 'bg-white/10 text-white shadow-inner' : 'text-brand-200 hover:bg-white/5 hover:text-white',
              )}
            >
              <span className={active ? 'text-gold-300' : ''}>{n.icon}</span>
              {n.label}
            </a>
          );
        })}
      </nav>
      <div className="m-3 rounded-lg bg-white/5 p-3">
        <p className="text-xs font-semibold text-white">{SCHOOL_NAME}</p>
        <p className="text-xs text-brand-200/70">{SCHOOL_SUBTITLE} · Convivencia Escolar</p>
      </div>
    </div>
  );
}

function UserSwitcher() {
  const { db, me, switchUser, notify } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, []);
  const presets = db.users.filter((u) => ['u1', 'u2', 'u3'].includes(u.id));
  const others = db.users.filter((u) => !['u1', 'u2', 'u3'].includes(u.id) && u.activo);

  const choose = (id: string) => {
    switchUser(id);
    setOpen(false);
    const u = db.users.find((x) => x.id === id);
    if (u) notify(`Sesión cambiada a ${u.nombre} (${u.perfil})`, 'info');
  };

  const Row = ({ id, nombre, cargo, perfil }: { id: string; nombre: string; cargo: string; perfil: string }) => (
    <button
      onClick={() => choose(id)}
      className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50', me.id === id && 'bg-brand-50')}
    >
      <Avatar name={nombre} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{nombre}</p>
        <p className="truncate text-xs text-slate-500">
          {cargo} · <span className="text-brand-700">{perfil}</span>
        </p>
      </div>
      {me.id === id && <CheckCircle2 className="h-4 w-4 text-brand-600" />}
    </button>
  );

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 text-left shadow-sm hover:border-slate-300"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Avatar name={me.nombre} size="sm" tone="gold" />
        <div className="hidden min-w-0 sm:block">
          <p className="max-w-[180px] truncate text-xs font-semibold text-slate-900">{me.nombre}</p>
          <p className="max-w-[180px] truncate text-xs text-slate-500">{me.perfil}</p>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[320px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Perfiles de demostración</p>
          {presets.map((u) => (
            <Row key={u.id} {...u} />
          ))}
          {others.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Otros usuarios</p>
              {others.map((u) => (
                <Row key={u.id} {...u} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function TextSizeControl() {
  const [size, setSize] = useState<TextSize>(getTextSize);
  const opts: { k: TextSize; label: string; cls: string; title: string }[] = [
    { k: 'normal', label: 'A', cls: 'text-xs', title: 'Letra normal' },
    { k: 'grande', label: 'A', cls: 'text-sm', title: 'Letra grande' },
    { k: 'extra', label: 'A', cls: 'text-base', title: 'Letra extra grande' },
  ];
  return (
    <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Tamaño de letra">
      {opts.map((o) => (
        <button
          key={o.k}
          type="button"
          title={o.title}
          aria-pressed={size === o.k}
          onClick={() => {
            setSize(o.k);
            applyTextSize(o.k);
          }}
          className={cx(
            'flex h-7 w-7 items-center justify-center rounded-md font-bold leading-none',
            o.cls,
            size === o.k ? 'bg-brand-800 text-white' : 'text-slate-600 hover:bg-slate-100',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-lg',
            t.tone === 'success' && 'border-emerald-200',
            t.tone === 'info' && 'border-brand-200',
            t.tone === 'error' && 'border-red-200',
          )}
        >
          {t.tone === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
          {t.tone === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />}
          {t.tone === 'error' && <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
          <p className="flex-1 text-slate-700">{t.text}</p>
          <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-600" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Layout({ current, children }: { current: string; children: ReactNode }) {
  const { resetDemo, notify, logout } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar current={current} />
      </aside>

      {/* Sidebar móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-xl">
            <Sidebar current={current} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir menú">
              <Menu className="h-5 w-5" />
            </button>
            <button onClick={() => navigate('/')} className="text-lg font-bold tracking-[0.15em] text-brand-900 lg:hidden">
              A.R.K.
            </button>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-gold-700">Demo</span>
              <span className="hidden text-sm text-slate-500 2xl:inline">Sistema de Acompañamiento y Convivencia Escolar</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <TextSizeControl />
              <span className="hidden whitespace-nowrap text-xs text-slate-500 xl:inline">Ver como:</span>
              <UserSwitcher />
              <Button variant="secondary" size="sm" onClick={() => setConfirmReset(true)} title="Restablecer datos demo">
                <RotateCcw className="h-4 w-4" />
                <span className="hidden whitespace-nowrap xl:inline">Restablecer datos demo</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
                <LogOut className="h-4 w-4" />
                <span className="hidden xl:inline">Salir</span>
              </Button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Restablecer datos demo"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
                navigate('/');
                notify('Datos de demostración restablecidos correctamente.');
              }}
            >
              Restablecer
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Se eliminarán los casos, entrevistas, intervenciones, promociones y usuarios creados durante la demo, y se cargarán nuevamente los datos de
          ejemplo originales. ¿Desea continuar?
        </p>
      </Modal>
      <Toasts />
    </div>
  );
}
