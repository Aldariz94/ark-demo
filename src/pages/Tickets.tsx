import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, FilterX, Gavel, Inbox, Lock, PlusCircle, Search, X } from 'lucide-react';
import { openJointReviews, unreviewedDictamenes } from '../lib/dictamen';
import { PLAZO_DIAS, PLAZO_LABEL, plazoInfo, type PlazoEstado } from '../lib/plazo';
import { JointReviewModal } from '../components/JointReviewModal';
import { PlazoLegend } from '../components/Plazo';
import type { Ticket } from '../types';
import { getQuery, navigate, useStore } from '../lib/store';
import { COURSES } from '../lib/courses';
import { ESTADOS, PRIORIDADES } from '../types';
import { Button, Card, EmptyState, Input, NoAccess, PageHeader, Select } from '../components/ui';
import { TicketRow } from '../components/TicketRow';
import { normalizeRut, normalizeText } from '../lib/utils';
import { ticketDate } from '../lib/ticket';

const ALERTAS: Record<string, { title: string; text: string; cls: string; icon: React.ReactNode }> = {
  conjunta: {
    title: 'Casos pendientes de revisión conjunta Dirección – Convivencia',
    text: 'Una vez revisados juntos, registre la revisión y, si corresponde, cierre el caso.',
    cls: 'border-amber-300 bg-amber-50 text-amber-900',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
  },
  dictamen: {
    title: 'Casos con dictamen reciente de Convivencia',
    text: 'Dictámenes sin nota de Dirección. Abra cada caso para dejar su visto bueno, observación o alerta de revisión conjunta.',
    cls: 'border-brand-200 bg-brand-50 text-brand-900',
    icon: <Gavel className="h-5 w-5 shrink-0 text-brand-600" />,
  },
  plazo: {
    title: `Casos vencidos y urgentes (plazo máximo: ${PLAZO_DIAS} días)`,
    text: 'Casos abiertos que ya superaron el plazo o a los que les quedan 5 días o menos.',
    cls: 'border-red-200 bg-red-50 text-red-900',
    icon: <Clock className="h-5 w-5 shrink-0 text-red-600" />,
  },
  criticos: {
    title: 'Casos críticos abiertos',
    text: 'Casos de prioridad crítica que aún no se cierran.',
    cls: 'border-red-200 bg-red-50 text-red-900',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />,
  },
};

export function Tickets() {
  const { can, visibleTickets, student, adult } = useStore();
  const q0 = getQuery();
  const [q, setQ] = useState('');
  const [curso, setCurso] = useState('');
  const [estado, setEstado] = useState(q0.get('estado') ?? '');
  const [prioridad, setPrioridad] = useState(q0.get('prioridad') ?? '');
  const [anio, setAnio] = useState('');
  const [alerta, setAlerta] = useState(q0.get('alerta') ?? '');
  const [plazo, setPlazo] = useState('');
  const [reviewing, setReviewing] = useState<Ticket | null>(null);

  useEffect(() => {
    const on = () => {
      const qq = getQuery();
      setEstado(qq.get('estado') ?? '');
      setPrioridad(qq.get('prioridad') ?? '');
      setAlerta(qq.get('alerta') ?? '');
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const plazoCounts = useMemo(() => {
    const m: Partial<Record<PlazoEstado, number>> = {};
    visibleTickets.forEach((t) => {
      const e = plazoInfo(t).estado;
      m[e] = (m[e] ?? 0) + 1;
    });
    return m;
  }, [visibleTickets]);

  const years = useMemo(() => [...new Set(visibleTickets.map((t) => t.year))].sort((a, b) => b - a), [visibleTickets]);

  const filtered = useMemo(() => {
    const nq = normalizeText(q.trim());
    const nr = normalizeRut(q);
    return visibleTickets.filter((t) => {
      if (curso !== '' && t.courseIndex !== Number(curso)) return false;
      if (estado && t.estado !== estado) return false;
      if (prioridad && t.prioridad !== prioridad) return false;
      if (anio && t.year !== Number(anio)) return false;
      if (alerta === 'conjunta' && openJointReviews(t).length === 0) return false;
      if (alerta === 'dictamen' && unreviewedDictamenes(t).length === 0) return false;
      if (alerta === 'criticos' && !(t.prioridad === 'Crítica' && t.estado !== 'Cerrado')) return false;
      const pe = plazoInfo(t).estado;
      if (alerta === 'plazo' && pe !== 'vencido' && pe !== 'rojo') return false;
      if (plazo && pe !== plazo) return false;
      if (!nq) return true;
      if (/^(n°?\s*)?\d+$/.test(nq) && t.numero === Number(nq.replace(/\D/g, ''))) return true;
      if (ticketDate(t).includes(q.trim()) || normalizeText(t.titulo).includes(nq) || normalizeText(t.categoria).includes(nq)) return true;
      const studentHit = t.students.some((ts) => {
        const s = student(ts.studentId);
        if (!s) return false;
        return normalizeText(`${s.nombres} ${s.apellidos}`).includes(nq) || (nr.length >= 3 && normalizeRut(s.rut).includes(nr));
      });
      if (studentHit) return true;
      return t.adults.some((ta) => {
        const a = adult(ta.adultId);
        return !!a && (normalizeText(a.nombre).includes(nq) || (!!a.rut && nr.length >= 3 && normalizeRut(a.rut).includes(nr)));
      });
    });
  }, [visibleTickets, q, curso, estado, prioridad, anio, alerta, plazo, student, adult]);

  if (!can('casos.view_all') && !can('casos.view_own')) return <NoAccess />;

  const hasFilters = q || curso !== '' || estado || prioridad || anio || alerta || plazo;
  const clear = () => {
    setQ('');
    setCurso('');
    setEstado('');
    setPrioridad('');
    setAnio('');
    setAlerta('');
    setPlazo('');
    if (window.location.hash.includes('?')) navigate('/tickets');
  };

  return (
    <div>
      <PageHeader
        title="Bandeja de Casos"
        subtitle={
          can('casos.view_all') ? (
            `${visibleTickets.length} casos registrados en el establecimiento`
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Mostrando solo los {visibleTickets.length} casos que usted reportó
            </span>
          )
        }
        actions={
          can('casos.create') && (
            <Button onClick={() => navigate('/nuevo')}>
              <PlusCircle className="h-4 w-4" /> Nuevo caso
            </Button>
          )
        }
      />

      {alerta && ALERTAS[alerta] && (
        <div className={`mb-4 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${ALERTAS[alerta].cls}`}>
          {ALERTAS[alerta].icon}
          <div className="flex-1">
            <p className="font-semibold">{ALERTAS[alerta].title}</p>
            <p className="text-xs opacity-80">{ALERTAS[alerta].text}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={clear}>
            <X className="h-4 w-4" /> Ver todos los casos
          </Button>
        </div>
      )}

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Alumno, RUT, N° de caso o título…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={curso} onChange={(e) => setCurso(e.target.value)} aria-label="Curso">
            <option value="">Curso: todos</option>
            {COURSES.map((c, i) => (
              <option key={c} value={i}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado">
            <option value="">Estado: todos</option>
            {ESTADOS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </Select>
          <Select value={prioridad} onChange={(e) => setPrioridad(e.target.value)} aria-label="Prioridad">
            <option value="">Prioridad: todas</option>
            {PRIORIDADES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Select value={plazo} onChange={(e) => setPlazo(e.target.value)} aria-label="Plazo">
            <option value="">Plazo: todos</option>
            {(['verde', 'amarillo', 'rojo', 'vencido', 'cerrado-en-plazo', 'cerrado-fuera-de-plazo'] as const).map((k) => (
              <option key={k} value={k}>
                {PLAZO_LABEL[k]} · {plazoCounts[k] ?? 0}
              </option>
            ))}
          </Select>
          <Select value={anio} onChange={(e) => setAnio(e.target.value)} aria-label="Año">
            <option value="">Año: todos</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </Select>
          <Button variant="ghost" onClick={clear} disabled={!hasFilters}>
            <FilterX className="h-4 w-4" /> Limpiar
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {filtered.length} resultado{filtered.length === 1 ? '' : 's'}
          </span>
          <PlazoLegend />
        </div>
        <div className="divide-y divide-slate-100">
          {filtered.map((t) =>
            alerta === 'conjunta' && (can('convivencia.dictamen') || can('directiva.intervene')) && openJointReviews(t).length > 0 ? (
              <div key={t.id} className="flex flex-col sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <TicketRow t={t} />
                </div>
                <div className="px-5 pb-3 sm:pb-0">
                  <Button size="sm" onClick={() => setReviewing(t)}>
                    <CheckCircle2 className="h-4 w-4" /> Revisión conjunta realizada
                  </Button>
                </div>
              </div>
            ) : (
              <TicketRow key={t.id} t={t} />
            ),
          )}
          {filtered.length === 0 && (
            <EmptyState icon={<Inbox className="h-6 w-6" />} title="No se encontraron casos" text="Ajuste los filtros o el texto de búsqueda." />
          )}
        </div>
      </Card>
      {reviewing && <JointReviewModal ticket={visibleTickets.find((x) => x.id === reviewing.id) ?? reviewing} open onClose={() => setReviewing(null)} />}
    </div>
  );
}
