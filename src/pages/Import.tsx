import { useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, RotateCcw, Upload, XCircle } from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import { COURSES } from '../lib/courses';
import { relacion } from '../lib/adults';
import {
  autoMap,
  buildStaffRows,
  buildStudentRows,
  download,
  staffSample,
  staffTemplate,
  STAFF_FIELDS,
  studentSample,
  studentTemplate,
  STUDENT_FIELDS,
  type Mapping,
  type PreviewRow,
  type RowStatus,
  type StaffImport,
  type StudentImport,
  type Table,
} from '../lib/importer';
import { Badge, Button, Card, CardHeader, NoAccess, PageHeader, Tabs } from '../components/ui';
import { cx } from '../lib/utils';

type Kind = 'alumnos' | 'personal';

export function Import() {
  const { can } = useStore();
  const tabs = [
    ...(can('students.manage') ? [{ key: 'alumnos' as Kind, label: 'Alumnos y apoderados' }] : []),
    ...(can('users.manage') ? [{ key: 'personal' as Kind, label: 'Personal del colegio' }] : []),
  ];
  const [kind, setKind] = useState<Kind>(tabs[0]?.key ?? 'alumnos');
  if (!tabs.length) return <NoAccess />;
  const active = tabs.some((t) => t.key === kind) ? kind : tabs[0].key;

  return (
    <div>
      <PageHeader
        title="Carga masiva de datos"
        subtitle="Importe alumnos con sus apoderados y familiares, o al personal del colegio, desde la ficha de matrícula u otra planilla."
      />
      {tabs.length > 1 && (
        <div className="mb-5">
          <Tabs tabs={tabs} value={active} onChange={setKind} />
        </div>
      )}
      <Importer key={active} kind={active} />
    </div>
  );
}

const STATUS: Record<RowStatus, { label: string; cls: string }> = {
  nuevo: { label: 'Nuevo', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  actualizar: { label: 'Actualizar', cls: 'bg-sky-50 text-sky-800 ring-sky-200' },
  omitir: { label: 'Omitir', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
  error: { label: 'Error', cls: 'bg-red-50 text-red-700 ring-red-200' },
};

function Step({ n, title, subtitle, children, action }: { n: number; title: string; subtitle?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <Card className="mb-5">
      <CardHeader
        icon={<span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white">{n}</span>}
        title={title}
        subtitle={subtitle}
        action={action}
      />
      <div className="p-5">{children}</div>
    </Card>
  );
}

function Importer({ kind }: { kind: Kind }) {
  const { db, importStudents, importUsers, notify } = useStore();
  const fields = kind === 'alumnos' ? STUDENT_FIELDS : STAFF_FIELDS;
  const [table, setTable] = useState<Table | null>(null);
  const [source, setSource] = useState('');
  const [headerRow, setHeaderRow] = useState(0);
  const [mapping, setMapping] = useState<Mapping>({});
  const [updateExisting, setUpdateExisting] = useState(true);
  const [filter, setFilter] = useState<'todas' | 'error' | 'aviso'>('todas');
  const [done, setDone] = useState<string | null>(null);

  const load = (t: Table, name: string) => {
    const auto = autoMap(t, fields);
    setTable(t);
    setSource(name);
    setHeaderRow(auto.headerRow);
    setMapping(auto.mapping);
    setDone(null);
    setFilter('todas');
  };

  const reset = () => {
    setTable(null);
    setSource('');
    setDone(null);
  };

  const rows: PreviewRow<StudentImport | StaffImport>[] = useMemo(() => {
    if (!table) return [];
    return kind === 'alumnos' ? buildStudentRows(table, headerRow, mapping, db.students, updateExisting) : buildStaffRows(table, headerRow, mapping, db.users);
  }, [table, headerRow, mapping, kind, db.students, db.users, updateExisting]);

  const count = (s: RowStatus) => rows.filter((r) => r.status === s).length;
  const toImport = rows.filter((r) => r.status === 'nuevo' || r.status === 'actualizar');
  const conAviso = rows.filter((r) => r.status !== 'error' && r.warnings.length).length;
  const shown = rows.filter((r) => (filter === 'error' ? r.status === 'error' : filter === 'aviso' ? r.status !== 'error' && r.warnings.length > 0 : true));

  const doImport = () => {
    if (kind === 'alumnos') {
      const r = importStudents(toImport.map((x) => x.data as StudentImport));
      const msg = [
        r.creados && `${r.creados} alumno(s) nuevo(s)`,
        r.actualizados && `${r.actualizados} actualizado(s)`,
        r.adultos && `${r.adultos} adulto(s) vinculado(s)`,
      ]
        .filter(Boolean)
        .join(', ');
      setDone(`Se importaron ${msg || 'los datos'}.`);
      notify(`Carga masiva completada: ${msg}.`);
    } else {
      const n = importUsers(toImport.map((x) => x.data as StaffImport));
      setDone(`Se crearon ${n} usuario(s) con los permisos base de su perfil.`);
      notify(`Carga masiva completada: ${n} usuario(s) nuevo(s).`);
    }
  };

  if (done)
    return (
      <Card className="p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <p className="mt-3 text-lg font-semibold text-slate-900">Carga completada</p>
        <p className="mt-1 text-sm text-slate-600">{done}</p>
        {count('error') > 0 && (
          <p className="mt-2 text-sm text-red-700">{count('error')} fila(s) con errores no se importaron. Corríjalas en la planilla y vuelva a subirla: los ya cargados se reconocen por RUT o correo.</p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={reset}>
            <Upload className="h-4 w-4" /> Cargar otra planilla
          </Button>
          <Button onClick={() => navigate(kind === 'alumnos' ? '/estudiantes' : '/usuarios')}>{kind === 'alumnos' ? 'Ir a Hoja de Vida' : 'Ir a Usuarios y Permisos'}</Button>
        </div>
      </Card>
    );

  return (
    <div>
      <Step
        n={1}
        title="Prepare la planilla"
        subtitle={kind === 'alumnos' ? 'Una fila por alumno.' : 'Una fila por funcionario/a.'}
      >
        <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
          <div className="space-y-2 text-sm text-slate-600">
            {kind === 'alumnos' ? (
              <>
                <p>
                  <b className="text-slate-800">Obligatorios:</b> RUT, nombres, primer apellido y curso. <b className="text-slate-800">Opcionales:</b> segundo apellido, fecha de nacimiento y hasta 3 adultos por alumno.
                </p>
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900 ring-1 ring-emerald-200">
                  Los apoderados y familiares son <b>opcionales</b>: si no los tiene, deje esas columnas vacías. Se pueden completar después con otra carga o desde la Hoja de Vida.
                </p>
                <p className="text-xs text-slate-500">
                  Por cada adulto: nombre completo, parentesco (Madre, Padre, Abuelo/a, Tío/a…), si es apoderado/a (Titular, Suplente o No), RUT y teléfono. Si un alumno ya existe (mismo RUT), se actualiza su curso y se agregan los adultos nuevos sin duplicar.
                </p>
              </>
            ) : (
              <>
                <p>
                  <b className="text-slate-800">Obligatorios:</b> nombres y primer apellido. <b className="text-slate-800">Opcionales:</b> segundo apellido, correo, cargo y perfil.
                </p>
                <p className="text-xs text-slate-500">
                  Perfil: Directora, Encargada de Convivencia, Inspector General o Inspector / Informante (si se deja vacío queda como Inspector / Informante). Cada usuario recibe los permisos base de su perfil, que la Dirección puede ajustar después.
                </p>
              </>
            )}
          </div>
          <div className="flex flex-col gap-2 lg:w-56">
            <Button variant="secondary" onClick={() => download(kind === 'alumnos' ? 'plantilla-alumnos.csv' : 'plantilla-personal.csv', kind === 'alumnos' ? studentTemplate() : staffTemplate())}>
              <Download className="h-4 w-4" /> Descargar plantilla
            </Button>
          </div>
        </div>
      </Step>

      <Step n={2} title="Suba el archivo" subtitle="Excel (.xlsx) o CSV." action={table && <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="h-4 w-4" /> Empezar de nuevo</Button>}>
        {table ? (
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <FileSpreadsheet className="h-6 w-6 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{source}</p>
              <p className="text-xs text-slate-500">{table.length - headerRow - 1} fila(s) de datos</p>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => load(kind === 'alumnos' ? studentSample(db.students) : staffSample(), kind === 'alumnos' ? 'ficha-matricula-ejemplo.xlsx' : 'personal-ejemplo.xlsx')}
            className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-6 py-10 text-center transition hover:border-brand-400 hover:bg-slate-50"
          >
            <Upload className="h-8 w-8 text-brand-600" />
            <p className="mt-2 text-sm font-medium text-slate-800">Arrastre aquí la planilla o haga clic para elegirla</p>
            <p className="mt-1 text-xs text-slate-500">En el demo se carga una planilla de ejemplo con datos ficticios.</p>
          </button>
        )}
      </Step>

      {table && (
        <>
          <Step
            n={3}
            title="Revise y confirme"
            subtitle="Nada se guarda hasta que presione Importar. Las filas con error no se importan."
          >
            {(
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {(['nuevo', 'actualizar', 'omitir', 'error'] as RowStatus[])
                    .filter((s) => count(s) > 0 || s === 'nuevo')
                    .map((s) => (
                      <Badge key={s} className={cx(STATUS[s].cls, 'px-2.5 py-1 text-sm')}>
                        {count(s)} {s === 'nuevo' ? 'nuevo(s)' : s === 'actualizar' ? 'a actualizar' : s === 'omitir' ? 'omitido(s)' : 'con error'}
                      </Badge>
                    ))}
                  {conAviso > 0 && <Badge className="bg-amber-50 px-2.5 py-1 text-sm text-amber-800 ring-amber-200">{conAviso} con avisos</Badge>}
                  <div className="ml-auto flex gap-1 rounded-lg bg-slate-100 p-1 text-xs">
                    {(
                      [
                        ['todas', `Todas (${rows.length})`],
                        ['error', `Errores (${count('error')})`],
                        ['aviso', `Avisos (${conAviso})`],
                      ] as const
                    ).map(([k, l]) => (
                      <button key={k} onClick={() => setFilter(k)} className={cx('rounded-md px-2.5 py-1 font-medium', filter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600')}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                {kind === 'alumnos' && (
                  <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                    Actualizar alumnos que ya existen (mismo RUT): curso, nombre y adultos vinculados
                  </label>
                )}

                <div className="mt-4 max-h-[520px] overflow-auto rounded-lg border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-medium">Fila</th>
                        <th className="px-3 py-2 font-medium">Estado</th>
                        <th className="px-3 py-2 font-medium">{kind === 'alumnos' ? 'Alumno' : 'Funcionario/a'}</th>
                        <th className="px-3 py-2 font-medium">{kind === 'alumnos' ? 'Curso' : 'Perfil'}</th>
                        <th className="px-3 py-2 font-medium">{kind === 'alumnos' ? 'Adultos vinculados' : 'Correo · Cargo'}</th>
                        <th className="px-3 py-2 font-medium">Observaciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {shown.map((r) => (
                        <tr key={r.line} className={cx('align-top', r.status === 'error' && 'bg-red-50/40')}>
                          <td className="px-3 py-2 text-xs text-slate-500">{r.line}</td>
                          <td className="px-3 py-2">
                            <Badge className={STATUS[r.status].cls}>{STATUS[r.status].label}</Badge>
                          </td>
                          {kind === 'alumnos' ? <StudentCells r={r as PreviewRow<StudentImport>} /> : <StaffCells r={r as PreviewRow<StaffImport>} />}
                          <td className="px-3 py-2 text-xs">
                            {r.errors.map((e) => (
                              <p key={e} className="flex gap-1 text-red-700">
                                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {e}
                              </p>
                            ))}
                            {r.warnings.map((w) => (
                              <p key={w} className="flex gap-1 text-amber-800">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {w}
                              </p>
                            ))}
                            {!r.errors.length && !r.warnings.length && <span className="text-emerald-700">OK</span>}
                          </td>
                        </tr>
                      ))}
                      {shown.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-3 py-6 text-center text-sm text-slate-500">
                            No hay filas en este filtro.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                  {count('error') > 0 && <p className="mr-auto text-xs text-slate-500">Puede importar ahora las filas válidas y subir después las corregidas: no se duplican.</p>}
                  <Button variant="secondary" onClick={reset}>
                    Cancelar
                  </Button>
                  <Button disabled={!toImport.length} onClick={doImport}>
                    <Upload className="h-4 w-4" /> Importar {toImport.length} {kind === 'alumnos' ? 'alumno(s)' : 'usuario(s)'}
                  </Button>
                </div>
              </>
            )}
          </Step>
        </>
      )}
    </div>
  );
}

function StudentCells({ r }: { r: PreviewRow<StudentImport> }) {
  const d = r.data;
  return (
    <>
      <td className="px-3 py-2">
        <p className="font-medium text-slate-900">{r.label}</p>
        {d && <p className="text-xs text-slate-500">RUT {d.rut}</p>}
      </td>
      <td className="whitespace-nowrap px-3 py-2 text-slate-700">{d ? COURSES[d.courseIndex] : '—'}</td>
      <td className="px-3 py-2 text-xs">
        {d && d.adults.length > 0 ? (
          <ul className="space-y-0.5">
            {d.adults.map((a) => (
              <li key={a.nombre}>
                <span className="font-medium text-slate-800">{a.nombre}</span> <span className="text-slate-500">· {relacion({ ...a, id: '' })}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="italic text-slate-400">{d ? 'Sin adultos (opcional)' : '—'}</span>
        )}
      </td>
    </>
  );
}

function StaffCells({ r }: { r: PreviewRow<StaffImport> }) {
  const d = r.data;
  return (
    <>
      <td className="px-3 py-2 font-medium text-slate-900">{r.label}</td>
      <td className="whitespace-nowrap px-3 py-2 text-slate-700">{d?.perfil ?? '—'}</td>
      <td className="px-3 py-2 text-xs text-slate-600">
        {d ? (
          <>
            <p>{d.email ?? <span className="italic text-slate-400">Sin correo</span>}</p>
            <p className="text-slate-500">{d.cargo}</p>
          </>
        ) : (
          '—'
        )}
      </td>
    </>
  );
}

