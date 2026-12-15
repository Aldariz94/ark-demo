import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Gavel, Lock, MessageSquarePlus, Stamp } from 'lucide-react';
import { useStore } from '../lib/store';
import { dictamenEstado, responsesFor, type DictamenEstado } from '../lib/dictamen';
import { RESPUESTA_TIPOS, type RespuestaTipo, type Ticket } from '../types';
import { cx, fmtDateTime } from '../lib/utils';
import { Avatar, Badge, Button, Field, Textarea } from './ui';
import { JointReviewModal } from './JointReviewModal';

const ESTADO_STYLE: Record<DictamenEstado, string> = {
  'Sin nota de Dirección': 'bg-slate-100 text-slate-600 ring-slate-200',
  'Visto bueno de Dirección': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Revisión conjunta solicitada': 'bg-amber-50 text-amber-800 ring-amber-300',
  'Revisado en conjunto': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Con observación de Dirección': 'bg-sky-50 text-sky-800 ring-sky-200',
};

const RESP_STYLE: Record<RespuestaTipo, string> = {
  'Visto bueno': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Revisar en conjunto': 'bg-amber-50 text-amber-800 ring-amber-300',
  Observación: 'bg-sky-50 text-sky-800 ring-sky-200',
};

const RESP_HELP: Record<RespuestaTipo, string> = {
  'Visto bueno': 'Dirección toma conocimiento y está de acuerdo con el dictamen.',
  'Revisar en conjunto': 'Genera una alerta para que Dirección y Convivencia revisen el caso juntos. No modifica el dictamen.',
  Observación: 'Dirección deja un comentario o sugerencia. No modifica el dictamen.',
};

const PLACEHOLDER: Record<RespuestaTipo, string> = {
  'Visto bueno': 'Ej: Conforme con lo propuesto por Convivencia…',
  'Revisar en conjunto': 'Ej: Me gustaría que revisemos juntos las medidas antes de comunicarlas a la familia…',
  Observación: 'Ej: Como sugerencia, considerar…',
};

function Signature({ name, cargo, at, label }: { name: string; cargo: string; at: string; label: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3">
      <div className="flex items-center gap-2">
        <Avatar name={name} size="sm" tone="gold" />
        <div className="text-xs">
          <p className="font-semibold italic text-brand-900" style={{ fontFamily: 'Georgia, serif' }}>
            {name}
          </p>
          <p className="text-slate-500">{cargo}</p>
        </div>
      </div>
      <span className="text-xs text-slate-500">
        {label} el {fmtDateTime(at)}
      </span>
    </div>
  );
}

export function DictamenSection({ ticket, canSeeReserved }: { ticket: Ticket; canSeeReserved: boolean }) {
  const { can, me, addDictamen, addIntervention, notify } = useStore();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [showDictForm, setShowDictForm] = useState(false);
  const [conclusion, setConclusion] = useState('');
  const [medidas, setMedidas] = useState('');
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [respTipo, setRespTipo] = useState<RespuestaTipo>('Visto bueno');
  const [respText, setRespText] = useState('');

  const dictamenes = [...ticket.dictamenes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const canDictar = can('convivencia.dictamen');
  const canNota = can('directiva.intervene');

  const submitDictamen = () => {
    if (conclusion.trim().length < 10) return notify('Escriba la conclusión del dictamen (mínimo 10 caracteres).', 'error');
    addDictamen(ticket.id, conclusion, medidas);
    setConclusion('');
    setMedidas('');
    setShowDictForm(false);
    notify('Dictamen de Convivencia emitido.');
  };

  const submitNota = (dictamenId: string) => {
    if (respText.trim().length < 5) return notify('Escriba la nota de Dirección antes de firmar.', 'error');
    addIntervention(ticket.id, dictamenId, respTipo, respText);
    notify(respTipo === 'Revisar en conjunto' ? 'Alerta de revisión conjunta enviada a Convivencia.' : 'Nota de Dirección firmada y registrada.');
    setRespText('');
    setRespTipo('Visto bueno');
    setOpenFor(null);
  };

  return (
    <section className="overflow-hidden rounded-xl border-2 border-brand-200 bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-brand-50/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-brand-800 p-2 text-white">
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Dictamen de Convivencia Escolar</h2>
            <p className="text-xs text-brand-700">Lo emite Convivencia Escolar · Dirección puede dejar notas o solicitar una revisión conjunta</p>
          </div>
        </div>
        {canSeeReserved && canDictar && !showDictForm && (
          <Button size="sm" onClick={() => setShowDictForm(true)}>
            <Gavel className="h-4 w-4" /> Emitir dictamen
          </Button>
        )}
      </div>

      <div className="space-y-5 p-5">
        {!canSeeReserved ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4" /> Contenido reservado al equipo directivo y de convivencia.
          </p>
        ) : (
          <>
            {showDictForm && (
              <div className="rounded-lg border border-brand-200 bg-white p-4">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-900">
                  <Gavel className="h-4 w-4" /> Nuevo dictamen de Convivencia Escolar
                </p>
                <div className="space-y-3">
                  <Field label="Conclusión / análisis del caso" required>
                    <Textarea value={conclusion} onChange={(e) => setConclusion(e.target.value)} placeholder="Ej: Se acredita falta grave según el Reglamento Interno…" />
                  </Field>
                  <Field label="Medidas">
                    <Textarea className="min-h-[70px]" value={medidas} onChange={(e) => setMedidas(e.target.value)} placeholder="Ej: Medida formativa, derivación a Psicología, citación de apoderados…" />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Se firmará como <strong className="text-slate-700">{me.nombre}</strong> · {me.cargo}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setShowDictForm(false)}>
                      Cancelar
                    </Button>
                    <Button size="sm" onClick={submitDictamen}>
                      Emitir dictamen
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {dictamenes.length === 0 && !showDictForm && (
              <p className="text-sm text-slate-500">
                Aún no hay dictamen de Convivencia Escolar para este caso.
                {!canDictar && ' Lo emite el/la Encargado/a de Convivencia o Inspectoría General.'}
              </p>
            )}

            {dictamenes.map((dc, idx) => {
              const estado = dictamenEstado(ticket, dc);
              const notes = responsesFor(ticket, dc);
              const formOpen = openFor === dc.id;
              return (
                <div key={dc.id} className="space-y-3">
                  <article className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-800">
                        <Gavel className="h-3.5 w-3.5" /> Dictamen {dictamenes.length > 1 && `N° ${idx + 1}`}
                      </span>
                      <Badge className={ESTADO_STYLE[estado]}>{estado}</Badge>
                    </div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{dc.conclusion}</p>
                    {dc.medidas && dc.medidas !== '—' && (
                      <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <strong>Medidas:</strong> {dc.medidas}
                      </p>
                    )}
                    <Signature name={dc.authorName} cargo={dc.authorCargo} at={dc.createdAt} label="Emitido" />
                  </article>

                  {notes.map((r) => {
                    const joint = r.tipo === 'Revisar en conjunto';
                    const open = joint && !r.resueltaAt;
                    return (
                      <article
                        key={r.id}
                        className={cx('ml-4 rounded-lg border p-4 sm:ml-8', open ? 'border-amber-300 bg-amber-50/60' : 'border-gold-300/70 bg-gold-100/30')}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className={cx('flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide', open ? 'text-amber-800' : 'text-gold-700')}>
                            {open ? <AlertTriangle className="h-3.5 w-3.5" /> : <Stamp className="h-3.5 w-3.5" />}
                            {open ? 'Alerta de Dirección · revisar en conjunto' : 'Nota de Dirección'}
                          </span>
                          <Badge className={RESP_STYLE[r.tipo]}>{r.tipo}</Badge>
                        </div>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{r.text}</p>
                        {joint && r.resueltaAt && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Revisión conjunta realizada · registrada por {r.resueltaPor} el {fmtDateTime(r.resueltaAt)}
                          </p>
                        )}
                        {joint && r.acuerdo && (
                          <p className="mt-1 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                            <strong>Acuerdo:</strong> {r.acuerdo}
                          </p>
                        )}
                        {open && (canDictar || canNota) && (
                          <div className="mt-3">
                            <Button size="sm" onClick={() => setReviewOpen(true)}>
                              <CheckCircle2 className="h-4 w-4" /> Revisión conjunta realizada
                            </Button>
                          </div>
                        )}
                        <Signature name={r.authorName} cargo={r.authorCargo} at={r.createdAt} label="Firmado" />
                      </article>
                    );
                  })}

                  {canNota &&
                    (formOpen ? (
                      <div className="ml-4 rounded-lg border border-gold-300 bg-white p-4 sm:ml-8">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gold-700">Nota de Dirección sobre este dictamen</p>
                        <div className="grid grid-cols-3 gap-2">
                          {RESPUESTA_TIPOS.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setRespTipo(t)}
                              className={cx(
                                'rounded-lg border px-2 py-2 text-xs font-medium transition sm:text-sm',
                                respTipo === t ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                              )}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-xs text-slate-500">{RESP_HELP[respTipo]}</p>
                        <Textarea className="mt-3" value={respText} onChange={(e) => setRespText(e.target.value)} placeholder={PLACEHOLDER[respTipo]} />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-500">
                            Se firmará como <strong className="text-slate-700">{me.nombre}</strong> · {me.cargo}
                          </span>
                          <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setOpenFor(null)}>
                              Cancelar
                            </Button>
                            <Button variant="gold" size="sm" onClick={() => submitNota(dc.id)}>
                              <Stamp className="h-4 w-4" /> Firmar nota
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="ml-4 sm:ml-8">
                        <Button
                          variant={notes.length === 0 ? 'gold' : 'ghost'}
                          size="sm"
                          onClick={() => {
                            setOpenFor(dc.id);
                            setRespText('');
                            setRespTipo('Visto bueno');
                          }}
                        >
                          <MessageSquarePlus className="h-4 w-4" /> Agregar nota de Dirección
                        </Button>
                      </div>
                    ))}
                </div>
              );
            })}
          </>
        )}
        {ticket.cierre?.tipo === 'Revisión conjunta' && (
          <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4" /> Caso cerrado tras revisión conjunta Dirección – Convivencia · {ticket.cierre.por} · {fmtDateTime(ticket.cierre.at)}
          </p>
        )}
      </div>
      <JointReviewModal ticket={ticket} open={reviewOpen} onClose={() => setReviewOpen(false)} />
    </section>
  );
}
