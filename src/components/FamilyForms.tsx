import { useEffect, useState } from 'react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { useStore } from '../lib/store';
import { COURSES } from '../lib/courses';
import { PARENTESCOS, type Adult, type ApoderadoTipo, type Parentesco } from '../types';
import { isValidRut, normalizeRut, toISODate } from '../lib/utils';
import { Button, Field, Input, Modal, Select } from './ui';

export interface FamiliarDraft {
  nombre: string;
  parentesco: Parentesco;
  apoderado: ApoderadoTipo | '';
  rut: string;
  telefono: string;
}

export const emptyFamiliar = (): FamiliarDraft => ({ nombre: '', parentesco: 'Madre', apoderado: '', rut: '', telefono: '' });

export function familiarToAdult(f: FamiliarDraft): Omit<Adult, 'id' | 'linkedStudentId'> {
  return {
    nombre: f.nombre.trim(),
    tipo: 'Familiar',
    parentesco: f.parentesco,
    apoderado: f.apoderado || undefined,
    rut: f.rut.trim() || undefined,
    telefono: f.telefono.trim() || undefined,
  };
}

/** Campos de un adulto vinculado (familiar, apoderado/a u otro adulto responsable). */
export function FamiliarFields({ value, onChange }: { value: FamiliarDraft; onChange: (v: FamiliarDraft) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label="Nombre completo" required className="sm:col-span-2">
        <Input value={value.nombre} onChange={(e) => onChange({ ...value, nombre: e.target.value })} placeholder="Ej: Osvaldo Soto Cofré" />
      </Field>
      <Field label="Parentesco / relación" required>
        <Select value={value.parentesco} onChange={(e) => onChange({ ...value, parentesco: e.target.value as Parentesco })}>
          {PARENTESCOS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Select>
      </Field>
      <Field label="¿Es apoderado/a?">
        <Select value={value.apoderado} onChange={(e) => onChange({ ...value, apoderado: e.target.value as ApoderadoTipo | '' })}>
          <option value="">No es apoderado/a</option>
          <option value="Titular">Apoderado/a titular</option>
          <option value="Suplente">Apoderado/a suplente</option>
        </Select>
      </Field>
      <Field label="RUT (opcional)">
        <Input value={value.rut} onChange={(e) => onChange({ ...value, rut: e.target.value })} placeholder="12.345.678-9" />
      </Field>
      <Field label="Teléfono (opcional)">
        <Input value={value.telefono} onChange={(e) => onChange({ ...value, telefono: e.target.value })} placeholder="+56 9 …" />
      </Field>
    </div>
  );
}

function validarFamiliar(f: FamiliarDraft): string | null {
  if (f.nombre.trim().length < 3) return 'Escriba el nombre completo del adulto.';
  if (f.rut.trim() && !isValidRut(f.rut)) return `El RUT de ${f.nombre || 'un adulto'} no es válido.`;
  return null;
}

/** Ventana para ingresar un estudiante nuevo junto a sus adultos vinculados. */
export function NewStudentModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { db, addStudent, notify } = useStore();
  const [f, setF] = useState({ nombres: '', apellido1: '', apellido2: '', rut: '', fechaNacimiento: '', courseIndex: '' });
  const [adultos, setAdultos] = useState<FamiliarDraft[]>([]);

  useEffect(() => {
    if (open) {
      setF({ nombres: '', apellido1: '', apellido2: '', rut: '', fechaNacimiento: '', courseIndex: '' });
      setAdultos([]);
    }
  }, [open]);

  const save = () => {
    if (f.nombres.trim().length < 2 || f.apellido1.trim().length < 2) return notify('Ingrese nombres y primer apellido del estudiante.', 'error');
    if (f.courseIndex === '') return notify('Seleccione el curso del estudiante.', 'error');
    if (!isValidRut(f.rut)) return notify('Ingrese un RUT válido para el estudiante.', 'error');
    if (db.students.some((s) => normalizeRut(s.rut) === normalizeRut(f.rut))) return notify('Ya existe un estudiante con ese RUT.', 'error');
    const filled = adultos.filter((a) => a.nombre.trim());
    for (const a of filled) {
      const err = validarFamiliar(a);
      if (err) return notify(err, 'error');
    }
    const s = addStudent({ ...f, courseIndex: Number(f.courseIndex) }, filled.map(familiarToAdult));
    notify(`${s.nombres} ${s.apellidos} fue ingresado/a en ${COURSES[Number(f.courseIndex)]}${filled.length ? ` con ${filled.length} adulto(s) vinculado(s)` : ''}.`);
    onCreated(s.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="Nuevo estudiante"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save}>Guardar estudiante</Button>
        </>
      }
    >
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Datos del estudiante</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Nombres" required className="sm:col-span-3">
          <Input value={f.nombres} onChange={(e) => setF({ ...f, nombres: e.target.value })} placeholder="Ej: Benjamín Ignacio" />
        </Field>
        <Field label="Primer apellido" required>
          <Input value={f.apellido1} onChange={(e) => setF({ ...f, apellido1: e.target.value })} placeholder="Ej: Soto" />
        </Field>
        <Field label="Segundo apellido">
          <Input value={f.apellido2} onChange={(e) => setF({ ...f, apellido2: e.target.value })} placeholder="Ej: Cofré" />
        </Field>
        <Field label="RUT" required>
          <Input value={f.rut} onChange={(e) => setF({ ...f, rut: e.target.value })} placeholder="12.345.678-9" />
        </Field>
        <Field label="Curso" required>
          <Select value={f.courseIndex} onChange={(e) => setF({ ...f, courseIndex: e.target.value })}>
            <option value="">Seleccione curso…</option>
            {COURSES.map((c, i) => (
              <option key={c} value={i}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Fecha de nacimiento (opcional)">
          <Input type="date" max={toISODate(new Date())} value={f.fechaNacimiento} onChange={(e) => setF({ ...f, fechaNacimiento: e.target.value })} />
        </Field>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Apoderados y adultos vinculados <span className="font-normal normal-case text-slate-400">(opcional)</span></p>
        <Button variant="secondary" size="sm" onClick={() => setAdultos((l) => [...l, l.length === 0 ? { ...emptyFamiliar(), apoderado: 'Titular' } : emptyFamiliar()])}>
          <Plus className="h-4 w-4" /> {adultos.length ? 'Agregar otro adulto' : 'Agregar adulto'}
        </Button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Padres, apoderados, abuelos u otros adultos responsables. No es obligatorio: puede guardar al alumno sin adultos y agregarlos más adelante desde su Hoja de Vida o con la carga masiva.</p>
      <div className="mt-3 space-y-3">
        {adultos.map((a, i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Adulto {i + 1}</span>
              <button type="button" onClick={() => setAdultos((l) => l.filter((_, j) => j !== i))} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Quitar">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <FamiliarFields value={a} onChange={(v) => setAdultos((l) => l.map((x, j) => (j === i ? v : x)))} />
          </div>
        ))}
        {adultos.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500">Sin adultos vinculados por ahora.</p>}
      </div>
    </Modal>
  );
}

/** Ventana para agregar un adulto vinculado a un estudiante existente. */
export function AddFamiliarModal({ open, onClose, studentId, studentName }: { open: boolean; onClose: () => void; studentId: string; studentName: string }) {
  const { addAdult, notify } = useStore();
  const [f, setF] = useState<FamiliarDraft>(emptyFamiliar);
  useEffect(() => {
    if (open) setF(emptyFamiliar());
  }, [open]);
  const save = () => {
    const err = validarFamiliar(f);
    if (err) return notify(err, 'error');
    addAdult({ ...familiarToAdult(f), linkedStudentId: studentId });
    notify(`${f.nombre.trim()} quedó vinculado/a a ${studentName} (${f.parentesco}).`);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Agregar adulto vinculado a ${studentName}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save}>
            <UserPlus className="h-4 w-4" /> Agregar
          </Button>
        </>
      }
    >
      <FamiliarFields value={f} onChange={setF} />
    </Modal>
  );
}
