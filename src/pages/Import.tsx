import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ClipboardPaste, Download, FileSpreadsheet, FlaskConical, RotateCcw, Upload, XCircle } from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import { COURSES } from '../lib/courses';
import { relacion } from '../lib/adults';
import {
  autoMap,
  buildStaffRows,
  buildStudentRows,
  download,
  parseDelimited,
  readFile,
  staffSample,
  staffTemplate,
  STAFF_FIELDS,
  studentSample,
  studentTemplate,
  STUDENT_FIELDS,
  type FieldDef,
  type Mapping,
  type PreviewRow,
  type RowStatus,
  type StaffImport,
  type StudentImport,
  type Table,
} from '../lib/importer';
import { Badge, Button, Card, CardHeader, NoAccess, PageHeader, Select, Tabs, Textarea } from '../components/ui';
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
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [filter, setFilter] = useState<'todas' | 'error' | 'aviso'>('todas');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = (t: Table, name: string) => {
    if (t.length < 2) {
      setError('La planilla no tiene filas de datos (se necesita una fila de encabezados y al menos una fila con datos).');
      return;
    }
    const auto = autoMap(t, fields);
    // Si el encabezado del curso menciona el año (ej. "Curso … en 2027"), se usa ese año escolar.
    const y = Number((t[auto.headerRow]?.[auto.mapping.curso] ?? '').match(/\b(20\d\d)\b/)?.[1]);
    setYear(y === thisYear + 1 ? y : thisYear);
    setTable(t);
    setSource(name);
    setHeaderRow(auto.headerRow);
    setMapping(auto.mapping);
    setError('');
    setDone(null);
    setFilter('todas');
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      load(await readFile(file), file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer el archivo.');
    }
  };

  const reset = () => {
    setTable(null);
    setSource('');
    setPaste('');
    setError('');
    setDone(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const rows: PreviewRow<StudentImport | StaffImport>[] = useMemo(() => {
    if (!table) return [];
    return kind === 'alumnos' ? buildStudentRows(table, headerRow, mapping, db.students, updateExisting) : buildStaffRows(table, headerRow, mapping, db.users);
  }, [table, headerRow, mapping, kind, db.students, db.users, updateExisting]);

  const count = (s: RowStatus) => rows.filter((r) => r.status === s).length;
  const toImport = rows.filter((r) => r.status === 'nuevo' || r.status === 'actualizar');
  const conAviso = rows.filter((r) => r.status !== 'error' && r.warnings.length).length;
  const shown = rows.filter((r) => (filter === 'error' ? r.status === 'error' : filter === 'aviso' ? r.status !== 'error' && r.warnings.length > 0 : true));
  const missingRequired = fields.filter((f) => f.required && !(mapping[f.key] >= 0));
  const headers = table?.[headerRow] ?? [];

  const doImport = () => {
    if (kind === 'alumnos') {
      const r = importStudents(toImport.map((x) => x.data as StudentImport), year);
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
        subtitle={kind === 'alumnos' ? 'Una fila por alumno. Puede usar la ficha de matrícula tal como está: en el paso 3 se indica qué columna corresponde a cada dato.' : 'Una fila por funcionario/a.'}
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
            <Button variant="ghost" onClick={() => load(kind === 'alumnos' ? studentSample(db.students) : staffSample(), 'Datos de ejemplo')}>
              <FlaskConical className="h-4 w-4" /> Probar con datos de ejemplo
            </Button>
          </div>
        </div>
      </Step>

      <Step n={2} title="Suba el archivo" subtitle="Excel (.xlsx) o CSV. Se lee la primera hoja del libro." action={table && <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="h-4 w-4" /> Empezar de nuevo</Button>}>
        {table ? (
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <FileSpreadsheet className="h-6 w-6 text-emerald-700" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{source}</p>
              <p className="text-xs text-slate-500">
                {table.length - headerRow - 1} fila(s) de datos · encabezados en la fila {headerRow + 1}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              Cambiar archivo
            </Button>
          </div>
        ) : (
          <>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                onFile(e.dataTransfer.files[0]);
              }}
              className={cx(
                'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition',
                drag ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50',
              )}
            >
              <Upload className="h-8 w-8 text-brand-600" />
              <p className="mt-2 text-sm font-medium text-slate-800">Arrastre aquí la planilla o haga clic para elegirla</p>
              <p className="mt-1 text-xs text-slate-500">.xlsx · .csv</p>
            </label>
            <button type="button" onClick={() => setPasteOpen((o) => !o)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
              <ClipboardPaste className="h-4 w-4" /> O pegue las celdas copiadas desde Excel
              <ChevronDown className={cx('h-4 w-4 transition', pasteOpen && 'rotate-180')} />
            </button>
            {pasteOpen && (
              <div className="mt-2 space-y-2">
                <Textarea rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Seleccione en Excel las filas (incluyendo la fila de encabezados), copie con Ctrl+C y pegue aquí con Ctrl+V." className="font-mono text-xs" />
                <Button size="sm" disabled={!paste.trim()} onClick={() => load(parseDelimited(paste), 'Datos pegados')}>
                  Usar datos pegados
                </Button>
              </div>
            )}
          </>
        )}
        <input ref={fileRef} type="file" accept=".xlsx,.csv,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        {error && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </p>
        )}
      </Step>

      {table && (
        <>
          <ColumnMapping fields={fields} headers={headers} mapping={mapping} setMapping={setMapping} missing={missingRequired} />

          <Step
            n={4}
            title="Revise y confirme"
            subtitle="Nada se guarda hasta que presione Importar. Las filas con error no se importan."
          >
            {missingRequired.length > 0 ? (
              <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Indique en el paso 3 la columna de: {missingRequired.map((f) => f.label).join(', ')}.
              </p>
            ) : (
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
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <span>Año escolar de la matrícula:</span>
                    <div className="w-52">
                      <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="py-1">
                        <option value={thisYear}>{thisYear} (año en curso)</option>
                        <option value={thisYear + 1}>{thisYear + 1} (próximo año)</option>
                      </Select>
                    </div>
                    {year > thisYear && <span className="text-xs text-slate-500">Los alumnos que ya existen pasan a {year} y su {thisYear} queda como promovido/a o repitente según el curso.</span>}
                  </div>
                )}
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

function ColumnMapping({ fields, headers, mapping, setMapping, missing }: { fields: FieldDef[]; headers: string[]; mapping: Mapping; setMapping: (m: Mapping) => void; missing: FieldDef[] }) {
  const groups = [...new Set(fields.map((f) => f.group))];
  const recognized = fields.filter((f) => mapping[f.key] >= 0).length;
  return (
    <Card className="mb-5">
      <details open={missing.length > 0 || undefined} className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white">3</span>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-slate-900">Revise las columnas</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {recognized} columna(s) reconocida(s).{' '}
              {missing.length ? <span className="font-medium text-red-700">Faltan columnas obligatorias.</span> : 'Todos los datos obligatorios están. Abra para revisar o corregir la asignación.'}
            </p>
          </div>
          <ChevronDown className="mt-1 h-5 w-5 text-slate-400 transition group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-slate-100 p-5">
          {groups.map((g) => (
            <div key={g}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{g}</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {fields
                  .filter((f) => f.group === g)
                  .map((f) => {
                    const bad = f.required && !(mapping[f.key] >= 0);
                    return (
                      <label key={f.key} className="block">
                        <span className={cx('mb-1 block text-xs font-medium', bad ? 'text-red-700' : 'text-slate-700')}>
                          {f.label}
                          {f.required && <span className="text-red-600"> *</span>}
                        </span>
                        <Select
                          value={mapping[f.key] ?? -1}
                          onChange={(e) => setMapping({ ...mapping, [f.key]: Number(e.target.value) })}
                          className={cx(bad && 'border-red-300 bg-red-50')}
                        >
                          <option value={-1}>— No usar —</option>
                          {headers.map((h, i) => (
                            <option key={i} value={i}>
                              {h || `Columna ${i + 1}`}
                            </option>
                          ))}
                        </Select>
                      </label>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </details>
    </Card>
  );
}
