import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BarChart3, ChevronDown, CalendarCheck2, CheckCircle2, Clock, FolderOpen, Gavel, Hourglass, Inbox, PlusCircle } from 'lucide-react';
import { plazoInfo } from '../lib/plazo';
import { openJointReviews, unreviewedDictamenes } from '../lib/dictamen';
import { navigate, useStore } from '../lib/store';
import { COURSES, NIVELES } from '../lib/courses';
import { ESTADOS, type Estado } from '../types';
import { Button, Card, EmptyState, NoAccess, PageHeader } from '../components/ui';
import { TicketRow } from '../components/TicketRow';
import { PlazoLegend } from '../components/Plazo';
import { cx } from '../lib/utils';

type Tone = 'blue' | 'yellow' | 'red' | 'orange' | 'emerald' | 'violet' | 'indigo';

/** Cada indicador tiene su propio color para distinguirlos de un vistazo. */
const TONES: Record<Tone, { card: string; bar: string; icon: string; num: string; label: string }> = {
  blue: { card: 'border-blue-200 bg-blue-50', bar: 'bg-blue-600', icon: 'bg-blue-600 text-white', num: 'text-blue-700', label: 'text-blue-900' },
  yellow: { card: 'border-amber-200 bg-amber-50', bar: 'bg-amber-400', icon: 'bg-amber-400 text-amber-950', num: 'text-amber-700', label: 'text-amber-900' },
  red: { card: 'border-red-200 bg-red-50', bar: 'bg-red-600', icon: 'bg-red-600 text-white', num: 'text-red-700', label: 'text-red-900' },
  orange: { card: 'border-orange-200 bg-orange-50', bar: 'bg-orange-500', icon: 'bg-orange-500 text-white', num: 'text-orange-700', label: 'text-orange-900' },
  emerald: { card: 'border-emerald-200 bg-emerald-50', bar: 'bg-emerald-600', icon: 'bg-emerald-600 text-white', num: 'text-emerald-700', label: 'text-emerald-900' },
  violet: { card: 'border-violet-200 bg-violet-50', bar: 'bg-violet-600', icon: 'bg-violet-600 text-white', num: 'text-violet-700', label: 'text-violet-900' },
  indigo: { card: 'border-indigo-200 bg-indigo-50', bar: 'bg-indigo-600', icon: 'bg-indigo-600 text-white', num: 'text-indigo-700', label: 'text-indigo-900' },
};

/** Tarjeta compacta de indicador, con color propio. Las alertas sin pendientes se muestran atenuadas. */
function Tile({
  label,
  value,
  icon,
  tone,
  hint,
  href,
  alert,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: Tone;
  hint: string;
  href?: string;
  alert?: boolean;
}) {
  const muted = alert && value === 0;
  const t = TONES[tone];
  const body = (
    <div
      className={cx(
        'relative flex h-full flex-col overflow-hidden rounded-xl border px-3 pb-3 pt-4 shadow-card transition',
        muted ? 'border-slate-200 bg-white' : t.card,
        href && value > 0 && 'hover:-translate-y-0.5 hover:shadow-md',
      )}
    >
      <span className={cx('absolute inset-x-0 top-0 h-1.5', muted ? 'bg-slate-200' : t.bar)} aria-hidden />
      <div className="flex items-center gap-2">
        <div className={cx('shrink-0 rounded-md p-1', muted ? 'bg-slate-100 text-slate-400' : t.icon)}>{icon}</div>
        <p className={cx('min-w-0 text-xs font-semibold leading-tight', muted ? 'text-slate-500' : t.label)}>{label}</p>
      </div>
      <p className={cx('mt-1 text-3xl font-bold tabular-nums tracking-tight', muted ? 'text-slate-300' : t.num)}>{value}</p>
      <p className={cx('mt-auto flex items-center justify-between gap-1 pt-1 text-xs', muted ? 'text-slate-400' : t.label)}>
        <span className="min-w-0 opacity-80">{muted ? 'Sin pendientes' : hint}</span>
        {href && value > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-70" />}
      </p>
    </div>
  );
  return href && value > 0 ? (
    <a href={href} className="block h-full" title={`Ver casos: ${label}`}>
      {body}
    </a>
  ) : (
    body
  );
}

function Bars({ rows, max }: { rows: { label: string; value: number }[]; max: number }) {
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="group grid grid-cols-[minmax(0,8.5rem)_1fr_1.25rem] items-center gap-2" title={`${r.label}: ${r.value} caso(s)`}>
          <span className="truncate text-xs text-slate-600">{r.label}</span>
          <div className="h-2.5 rounded bg-slate-100">
            <div
              className="h-full rounded-r bg-brand-600 transition-all group-hover:bg-brand-800"
              style={{ width: max ? `${(r.value / max) * 100}%` : 0, minWidth: r.value ? 4 : 0 }}
            />
          </div>
          <span className="text-right text-xs font-medium tabular-nums text-slate-700">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function MiniCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</h3>
        {action}
      </div>
      <div className="px-4 py-3">{children}</div>
    </Card>
  );
}

const ESTADO_BAR: Record<Estado, string> = {
  Abierto: 'bg-blue-600',
  'En seguimiento': 'bg-amber-500',
  Derivado: 'bg-violet-600',
  Cerrado: 'bg-slate-400',
};

export function Dashboard() {
  const { can, visibleTickets, me } = useStore();
  const [dist, setDist] = useState<'nivel' | 'curso'>('nivel');
  const cy = new Date().getFullYear();
  const [scope, setScope] = useState<'actual' | 'todo'>('actual');
  const [statsOpen, setStatsOpen] = useState(() => localStorage.getItem('ark-stats-open') === '1');

  const tickets = useMemo(() => (scope === 'actual' ? visibleTickets.filter((t) => t.year === cy) : visibleTickets), [visibleTickets, scope, cy]);

  const kpis = useMemo(() => {
    const now = new Date();
    const interviewsMonth = visibleTickets
      .flatMap((t) => t.interviews)
      .filter((i) => {
        const d = new Date(i.fecha);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length;
    return {
      abiertos: tickets.filter((t) => t.estado === 'Abierto').length,
      seguimiento: tickets.filter((t) => t.estado === 'En seguimiento').length,
      criticos: visibleTickets.filter((t) => t.prioridad === 'Crítica' && t.estado !== 'Cerrado').length,
      entrevistas: interviewsMonth,
    };
  }, [tickets, visibleTickets]);

  const byCourse = COURSES.map((c, i) => ({ label: c, value: tickets.filter((t) => t.courseIndex === i).length }));
  const byNivel = NIVELES.map((n) => ({ label: n.nombre, value: tickets.filter((t) => n.indices.includes(t.courseIndex)).length }));
  const rows = dist === 'nivel' ? byNivel : byCourse;
  const max = Math.max(1, ...rows.map((r) => r.value));

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    tickets.forEach((t) => m.set(t.categoria, (m.get(t.categoria) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));
  }, [tickets]);

  if (!can('dashboard.view')) return <NoAccess />;

  const total = tickets.length || 1;
  const monthName = new Date().toLocaleDateString('es-CL', { month: 'long' });
  const sinNota = visibleTickets.filter((t) => unreviewedDictamenes(t).length > 0).length;
  const conjuntas = visibleTickets.filter((t) => openJointReviews(t).length > 0).length;
  const showConjunta = can('directiva.intervene') || can('convivencia.dictamen');
  const showDictamen = can('directiva.intervene');
  const plazos = visibleTickets.map((t) => plazoInfo(t).estado);
  const vencidos = plazos.filter((e) => e === 'vencido').length;
  const urgentes = plazos.filter((e) => e === 'rojo').length;
  const sinAlertas = vencidos + urgentes + kpis.criticos + (showConjunta ? conjuntas : 0) + (showDictamen ? sinNota : 0) === 0;

  return (
    <div>
      <PageHeader
        title="Dashboard Ejecutivo"
        subtitle={`Bienvenida/o, ${me.nombre.split(' ')[0]}. Resumen de convivencia escolar ${scope === 'actual' ? `del año ${cy}` : 'histórico'}.`}
        actions={
          <>
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-sm">
              {(['actual', 'todo'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setScope(s)}
                  className={cx('rounded-md px-3 py-1.5 font-medium', scope === s ? 'bg-brand-800 text-white' : 'text-slate-600 hover:bg-slate-50')}
                >
                  {s === 'actual' ? `Año ${cy}` : 'Histórico'}
                </button>
              ))}
            </div>
            {can('casos.create') && (
              <Button onClick={() => navigate('/nuevo')}>
                <PlusCircle className="h-4 w-4" /> Nuevo caso
              </Button>
            )}
          </>
        }
      />

      {/* Indicadores fijos + alertas que solo aparecen cuando hay pendientes */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
        <Tile label="Abiertos" value={kpis.abiertos} icon={<FolderOpen className="h-4 w-4" />} tone="blue" hint="Por gestionar" href="#/tickets?estado=Abierto" />
        <Tile label="Seguimiento" value={kpis.seguimiento} icon={<Hourglass className="h-4 w-4" />} tone="yellow" hint="En curso" href="#/tickets?estado=En seguimiento" />
        <Tile label="Entrevistas" value={kpis.entrevistas} icon={<CalendarCheck2 className="h-4 w-4" />} tone="emerald" hint={`En ${monthName}`} />
        {vencidos > 0 ? (
          <Tile label="Vencidos" value={vencidos} icon={<Clock className="h-4 w-4" />} tone="red" hint={urgentes ? `+${urgentes} urgentes` : 'Fuera de plazo'} href="#/tickets?alerta=plazo" />
        ) : (
          urgentes > 0 && <Tile label="Urgentes" value={urgentes} icon={<Clock className="h-4 w-4" />} tone="red" hint="0–5 días restantes" href="#/tickets?alerta=plazo" />
        )}
        {kpis.criticos > 0 && <Tile label="Críticos" value={kpis.criticos} icon={<AlertTriangle className="h-4 w-4" />} tone="orange" hint="No cerrados" href="#/tickets?alerta=criticos" />}
        {showConjunta && conjuntas > 0 && (
          <Tile label="Rev. conjunta" value={conjuntas} icon={<AlertTriangle className="h-4 w-4" />} tone="violet" hint="Por realizar" href="#/tickets?alerta=conjunta" />
        )}
        {showDictamen && sinNota > 0 && <Tile label="Dictámenes" value={sinNota} icon={<Gavel className="h-4 w-4" />} tone="indigo" hint="Sin nota" href="#/tickets?alerta=dictamen" />}
        {sinAlertas && (
          <div className="flex h-full items-center gap-3 rounded-xl border border-dashed border-emerald-300 bg-white px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              <span className="block font-semibold">Sin alertas</span>
              <span className="text-xs text-emerald-700/80">Nada vencido, crítico ni pendiente</span>
            </span>
          </div>
        )}
      </div>

      {/* Estadísticas: plegadas por defecto para dar espacio a los casos */}
      <details
        className="group mt-5 rounded-xl border border-slate-200 bg-white shadow-card"
        open={statsOpen}
        onToggle={(e) => {
          const open = (e.currentTarget as HTMLDetailsElement).open;
          setStatsOpen(open);
          localStorage.setItem('ark-stats-open', open ? '1' : '0');
        }}
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
          <BarChart3 className="h-5 w-5 text-brand-600" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-900">Estadísticas del período</span>
            <span className="block text-xs text-slate-500">
              Estado de {tickets.length} casos, distribución por nivel o curso y principales categorías
            </span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-4 lg:grid-cols-3">
          <MiniCard title={`Estado · ${tickets.length} casos`}>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {ESTADOS.map((e) => {
                const n = tickets.filter((t) => t.estado === e).length;
                return n ? <div key={e} className={ESTADO_BAR[e]} style={{ width: `${(n / total) * 100}%` }} title={`${e}: ${n}`} /> : null;
              })}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {ESTADOS.map((e) => (
                <li key={e} className="flex items-center gap-1.5 text-slate-600">
                  <span className={cx('h-2 w-2 rounded-sm', ESTADO_BAR[e])} />
                  {e}
                  <span className="ml-auto font-semibold tabular-nums text-slate-800">{tickets.filter((t) => t.estado === e).length}</span>
                </li>
              ))}
            </ul>
          </MiniCard>

          <MiniCard
            title="Distribución"
            action={
              <div className="flex rounded-md bg-slate-100 p-0.5 text-xs font-medium">
                {(['nivel', 'curso'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setDist(k)}
                    className={cx('rounded px-2 py-0.5', dist === k ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-700')}
                  >
                    {k === 'nivel' ? 'Nivel' : 'Curso'}
                  </button>
                ))}
              </div>
            }
          >
            <Bars rows={rows} max={max} />
          </MiniCard>

          <MiniCard title="Principales categorías">
            {byCat.length ? <Bars rows={byCat} max={Math.max(1, ...byCat.map((c) => c.value))} /> : <p className="text-xs text-slate-500">Sin datos.</p>}
          </MiniCard>
        </div>
      </details>

      <div className="mt-5">
        {/* Casos recientes: foco principal */}
        <Card>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Casos recientes</h2>
              <div className="mt-1">
                <PlazoLegend />
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/tickets')}>
              Ver bandeja completa <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {tickets.slice(0, 8).map((t) => (
              <TicketRow key={t.id} t={t} />
            ))}
            {tickets.length === 0 && <EmptyState icon={<Inbox className="h-6 w-6" />} title="No hay casos en este período" />}
          </div>
        </Card>

      </div>
    </div>
  );
}
