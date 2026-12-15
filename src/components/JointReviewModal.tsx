import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { openJointReviews } from '../lib/dictamen';
import { ticketNumber } from '../lib/ticket';
import type { Ticket } from '../types';
import { Button, Field, Modal, Textarea } from './ui';

/** Registrar que Dirección y Convivencia revisaron el caso en conjunto y, opcionalmente, cerrarlo. */
export function JointReviewModal({ ticket, open, onClose }: { ticket: Ticket; open: boolean; onClose: () => void }) {
  const { resolveJointReview, notify } = useStore();
  const [acuerdo, setAcuerdo] = useState('');
  const [cerrar, setCerrar] = useState(true);

  useEffect(() => {
    if (open) {
      setAcuerdo('');
      setCerrar(true);
    }
  }, [open]);

  const pendientes = openJointReviews(ticket);

  const confirm = () => {
    resolveJointReview(ticket.id, { acuerdo, cerrar });
    notify(cerrar ? `Revisión conjunta registrada. Caso ${ticketNumber(ticket)} cerrado.` : 'Revisión conjunta registrada.');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Revisión conjunta realizada · ${ticketNumber(ticket)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={confirm}>
            <CheckCircle2 className="h-4 w-4" /> {cerrar ? 'Registrar y cerrar caso' : 'Registrar revisión'}
          </Button>
        </>
      }
    >
      <p className="text-sm font-medium text-slate-900">{ticket.titulo}</p>
      {pendientes.map((p) => (
        <div key={p.id} className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
            <AlertTriangle className="h-3.5 w-3.5" /> Alerta de {p.authorName}
          </p>
          {p.text}
        </div>
      ))}
      <Field label="Acuerdo de la revisión conjunta (opcional)" className="mt-4">
        <Textarea value={acuerdo} onChange={(e) => setAcuerdo(e.target.value)} placeholder="Ej: Se mantienen las medidas del dictamen y se agrega acompañamiento de Pastoral…" />
      </Field>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
        <input type="checkbox" checked={cerrar} onChange={(e) => setCerrar(e.target.checked)} className="mt-0.5 rounded border-slate-300 text-brand-700" />
        <span className="text-sm">
          <span className="font-medium text-slate-900">Cerrar el caso</span>
          <span className="block text-xs text-slate-500">Quedará como "Cerrado / Revisión conjunta" en la bandeja, la Hoja de Vida y el historial.</span>
        </span>
      </label>
    </Modal>
  );
}
