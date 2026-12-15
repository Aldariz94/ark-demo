/* Lectura de planillas (Excel .xlsx, CSV o celdas pegadas) y validación para la carga masiva. */
import { PARENTESCOS, type Adult, type ApoderadoTipo, type Parentesco, type Perfil, type Student, type User } from '../types';
import { formatRut, isValidRut, normalizeRut, normalizeText } from './utils';

export type Table = string[][];

/* ---------------------------------------------------------------- Lectura */

/** Detecta el separador (; , o tabulación) y separa respetando comillas. */
export function parseDelimited(text: string): Table {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const counts = [';', '\t', ','].map((d) => [d, firstLine.split(d).length] as const);
  const delim = counts.sort((a, b) => b[1] - a[1])[0][0];
  const rows: Table = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (q) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') q = true;
    else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function unzip(buf: ArrayBuffer): Promise<Map<string, () => Promise<string>>> {
  const v = new DataView(buf);
  const bytes = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('El archivo no es un Excel válido (.xlsx).');
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const files = new Map<string, () => Promise<string>>();
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const commentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + size);
    files.set(name, async () => dec.decode(method === 8 ? await inflate(raw) : raw));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const byTag = (el: Document | Element, tag: string) => Array.from(el.getElementsByTagNameNS('*', tag));

function colIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Lee la primera hoja de un .xlsx sin librerías externas. */
export async function parseXlsx(buf: ArrayBuffer): Promise<Table> {
  const files = await unzip(buf);
  const xml = async (name: string) => {
    const f = files.get(name);
    return f ? new DOMParser().parseFromString(await f(), 'application/xml') : null;
  };
  let sheetPath = 'xl/worksheets/sheet1.xml';
  const wb = await xml('xl/workbook.xml');
  const rels = await xml('xl/_rels/workbook.xml.rels');
  const first = wb && byTag(wb, 'sheet')[0];
  if (first && rels) {
    const rid = first.getAttribute('r:id') ?? first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = byTag(rels, 'Relationship').find((r) => r.getAttribute('Id') === rid);
    const target = rel?.getAttribute('Target');
    if (target) sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
  }
  if (!files.has(sheetPath)) sheetPath = [...files.keys()].find((k) => /^xl\/worksheets\/[^/]+\.xml$/.test(k)) ?? sheetPath;

  const shared: string[] = [];
  const ss = await xml('xl/sharedStrings.xml');
  if (ss)
    for (const si of byTag(ss, 'si'))
      shared.push(
        byTag(si, 't')
          .filter((t) => t.parentElement?.localName !== 'rPh')
          .map((t) => t.textContent ?? '')
          .join(''),
      );

  const sheet = await xml(sheetPath);
  if (!sheet) throw new Error('No se encontró ninguna hoja en el Excel.');
  const rows: Table = [];
  for (const r of byTag(sheet, 'row')) {
    const row: string[] = [];
    byTag(r, 'c').forEach((c, i) => {
      const ref = c.getAttribute('r');
      const idx = ref ? colIndex(ref) : i;
      const t = c.getAttribute('t');
      const val = byTag(c, 'v')[0]?.textContent ?? '';
      let text = val;
      if (t === 's') text = shared[Number(val)] ?? '';
      else if (t === 'inlineStr') text = byTag(c, 't').map((x) => x.textContent ?? '').join('');
      else if (t === 'b') text = val === '1' ? 'Sí' : 'No';
      // Google Sheets guarda números grandes (RUT, teléfonos) en notación científica: "2.38647215E8".
      else if ((!t || t === 'n') && /e[+-]?\d+$/i.test(val) && Number.isFinite(Number(val))) text = String(Math.round(Number(val)));
      while (row.length < idx) row.push('');
      row[idx] = text.trim();
    });
    if (row.some(Boolean)) rows.push(row);
  }
  return rows;
}

export async function readFile(file: File): Promise<Table> {
  if (/\.xlsx$/i.test(file.name)) return parseXlsx(await file.arrayBuffer());
  if (/\.xls$/i.test(file.name)) throw new Error('El formato .xls antiguo no es compatible. En Excel use "Guardar como" → Libro de Excel (.xlsx) o CSV.');
  const buf = await file.arrayBuffer();
  let text = new TextDecoder('utf-8').decode(buf);
  // Excel en Windows suele guardar CSV en Latin-1: si hay caracteres inválidos se reintenta.
  if (text.includes('�')) text = new TextDecoder('windows-1252').decode(buf);
  return parseDelimited(text);
}

/* ------------------------------------------------------- Columnas y mapeo */

export interface FieldDef {
  key: string;
  label: string;
  required?: boolean;
  group: string;
  aliases: string[];
  /** Encabezados largos, como los de un formulario de matrícula. */
  patterns?: RegExp[];
}

const norm = (s: string) => normalizeText(s).replace(/[^a-z0-9]+/g, ' ').trim();

const adultFields = (k: number): FieldDef[] => {
  const g = k === 1 ? 'Adulto 1 (apoderado/a titular)' : k === 2 ? 'Adulto 2 (apoderado/a suplente)' : `Adulto ${k}`;
  const extra = k === 1 ? ['apoderado', 'nombre apoderado', 'apoderado titular', 'nombre apoderado titular'] : k === 2 ? ['apoderado suplente', 'nombre apoderado suplente'] : [];
  // En la ficha de matrícula: "Nombres del Apoderado Titular", "Parentesco del Apoderado Suplente con…", etc.
  const who = k === 1 ? 'apoderad[oa] titular' : k === 2 ? 'apoderad[oa] suplente' : null;
  const pat = (start: string) => (who ? [new RegExp(`^${start}\\b.*\\b${who}`)] : []);
  return [
    { key: `a${k}_nombre`, label: 'Nombres o nombre completo', group: g, aliases: [`adulto ${k} nombre`, `adulto ${k}`, `adulto ${k} nombre completo`, ...extra], patterns: pat('nombres?') },
    { key: `a${k}_ap1`, label: 'Primer apellido', group: g, aliases: [`adulto ${k} primer apellido`], patterns: pat('primer apellido') },
    { key: `a${k}_ap2`, label: 'Segundo apellido', group: g, aliases: [`adulto ${k} segundo apellido`], patterns: pat('segundo apellido') },
    { key: `a${k}_parentesco`, label: 'Parentesco', group: g, aliases: [`adulto ${k} parentesco`, `parentesco ${k}`, ...(k === 1 ? ['parentesco', 'parentesco apoderado'] : [])], patterns: pat('parentesco') },
    { key: `a${k}_apoderado`, label: '¿Apoderado/a?', group: g, aliases: [`adulto ${k} apoderado`, `adulto ${k} es apoderado`, `adulto ${k} apoderado titular suplente`] },
    { key: `a${k}_rut`, label: 'RUT', group: g, aliases: [`adulto ${k} rut`, ...(k === 1 ? ['rut apoderado'] : k === 2 ? ['rut apoderado suplente'] : [])], patterns: pat('(rut|run)') },
    { key: `a${k}_telefono`, label: 'Teléfono', group: g, aliases: [`adulto ${k} telefono`, `adulto ${k} celular`, ...(k === 1 ? ['telefono apoderado', 'celular apoderado', 'telefono'] : [])], patterns: pat('(telefono|celular)') },
  ];
};

export const MAX_ADULTS = 3;

export const STUDENT_FIELDS: FieldDef[] = [
  { key: 'rut', label: 'RUT', required: true, group: 'Alumno', aliases: ['rut', 'run', 'rut alumno', 'run alumno', 'rut estudiante', 'run estudiante'], patterns: [/^(rut|run)\b.*\b(estudiante|alumn)/] },
  { key: 'nombres', label: 'Nombres', required: true, group: 'Alumno', aliases: ['nombres', 'nombre', 'nombres alumno', 'nombre alumno', 'nombres estudiante', 'nombre estudiante'], patterns: [/^nombres? (del )?(la )?(estudiante|alumn)/] },
  { key: 'apellido1', label: 'Primer apellido', required: true, group: 'Alumno', aliases: ['primer apellido', 'apellido paterno', 'ap paterno', 'paterno', 'apellido 1', 'apellidos', 'apellido'], patterns: [/^primer apellido.*\b(estudiante|alumn)/] },
  { key: 'apellido2', label: 'Segundo apellido', group: 'Alumno', aliases: ['segundo apellido', 'apellido materno', 'ap materno', 'materno', 'apellido 2'], patterns: [/^segundo apellido.*\b(estudiante|alumn)/] },
  { key: 'curso', label: 'Curso', required: true, group: 'Alumno', aliases: ['curso', 'nivel', 'curso actual', 'grado'], patterns: [/^curso\b/] },
  { key: 'fecha', label: 'Fecha de nacimiento', group: 'Alumno', aliases: ['fecha nacimiento', 'fecha de nacimiento', 'f nacimiento', 'nacimiento', 'fec nac'], patterns: [/^fecha de nacimiento.*\b(estudiante|alumn)/] },
  ...[1, 2, 3].flatMap(adultFields),
];

export const STAFF_FIELDS: FieldDef[] = [
  { key: 'nombres', label: 'Nombres', required: true, group: 'Funcionario/a', aliases: ['nombres', 'nombre'] },
  { key: 'apellido1', label: 'Primer apellido', required: true, group: 'Funcionario/a', aliases: ['primer apellido', 'apellido paterno', 'paterno', 'apellido 1', 'apellidos', 'apellido'] },
  { key: 'apellido2', label: 'Segundo apellido', group: 'Funcionario/a', aliases: ['segundo apellido', 'apellido materno', 'materno', 'apellido 2'] },
  { key: 'email', label: 'Correo', group: 'Funcionario/a', aliases: ['correo', 'email', 'e mail', 'mail', 'correo electronico', 'correo institucional'] },
  { key: 'cargo', label: 'Cargo', group: 'Funcionario/a', aliases: ['cargo', 'funcion', 'puesto'] },
  { key: 'perfil', label: 'Perfil en A.R.K.', group: 'Funcionario/a', aliases: ['perfil', 'perfil ark', 'perfil en ark', 'rol', 'tipo de usuario', 'acceso'] },
];

export type Mapping = Record<string, number>;

/** Busca la fila de encabezados (entre las 10 primeras) y asocia columnas a campos por nombre. */
export function autoMap(table: Table, fields: FieldDef[]): { headerRow: number; mapping: Mapping } {
  let best = { headerRow: 0, mapping: {} as Mapping, score: -1 };
  table.slice(0, 10).forEach((row, ri) => {
    const mapping: Mapping = {};
    const used = new Set<number>();
    for (const f of fields) {
      let idx = row.findIndex((h, ci) => !used.has(ci) && f.aliases.includes(norm(h)));
      if (idx < 0 && f.patterns) idx = row.findIndex((h, ci) => !used.has(ci) && f.patterns!.some((re) => re.test(norm(h))));
      if (idx >= 0) {
        mapping[f.key] = idx;
        used.add(idx);
      }
    }
    const score = Object.keys(mapping).length;
    if (score > best.score) best = { headerRow: ri, mapping, score };
  });
  return { headerRow: best.headerRow, mapping: best.mapping };
}

const get = (row: string[], m: Mapping, key: string) => (m[key] !== undefined && m[key] >= 0 ? (row[m[key]] ?? '').trim() : '');

/* --------------------------------------------------------- Interpretación */

/** Reconoce el curso escrito de muchas formas: "1° Básico A", "1 basico", "1ro Medio", "NT1", "Kinder"… */
export function parseCurso(raw: string): number | null {
  const s = normalizeText(raw).replace(/[°º.\-_]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const letra = s.match(/\b([a-h])$/)?.[1];
  if (letra && letra !== 'a') return null;
  if (/pre ?k[ií]?n?der|prekinder|\bnt ?1\b|pre basica 1/.test(s)) return 0;
  if (/k[ií]?nder|\bnt ?2\b/.test(s)) return 1;
  const roman = s.match(/\b(iv|iii|ii|i)\b/)?.[1];
  const n = Number(s.match(/(\d+)/)?.[1]) || (roman ? ['i', 'ii', 'iii', 'iv'].indexOf(roman) + 1 : 0);
  if (!n) return null;
  if (/medi|\bm\b|\bem\b/.test(s)) return n >= 1 && n <= 4 ? 9 + n : null;
  if (/basic|\bb\b|\beb\b/.test(s) || /^\d+\s*(ro|do|er|to|vo|mo|no)?\s*(a)?$/.test(s)) return n >= 1 && n <= 8 ? 1 + n : null;
  return null;
}

export function parseParentesco(raw: string): Parentesco | null {
  const s = normalizeText(raw);
  if (!s.trim()) return null;
  const exact = PARENTESCOS.find((p) => normalizeText(p) === s);
  if (exact) return exact;
  if (/padrastro|madrastra/.test(s)) return 'Padrastro / Madrastra';
  if (/madre|mama/.test(s)) return 'Madre';
  if (/padre|papa/.test(s)) return 'Padre';
  if (/abuel/.test(s)) return 'Abuelo/a';
  if (/\bti[oa]\b/.test(s)) return 'Tío/a';
  if (/herman/.test(s)) return 'Hermano/a';
  if (/tutor/.test(s)) return 'Tutor/a legal';
  if (/prim|sobrin|familiar|cunad/.test(s)) return 'Otro familiar';
  if (/^otr[oa]/.test(s)) return 'Otro adulto';
  return null;
}

export function parseApoderado(raw: string): ApoderadoTipo | '' | null {
  const s = normalizeText(raw).trim();
  if (!s || ['no', 'n', '0', '-'].includes(s)) return '';
  if (/suplent|^2$/.test(s)) return 'Suplente';
  if (/titular|^si$|^s$|^x$|^1$|^apoderad/.test(s)) return 'Titular';
  return null;
}

function parseFecha(raw: string): string | null {
  const s = raw.trim();
  if (!s) return '';
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

/** Excel guarda a veces el RUT como número ("123456789.0"). */
const cleanRut = (r: string) => r.replace(/^(\d+)\.0+$/, '$1');

const fmtRut = (rut: string) => formatRut(Number(normalizeRut(rut).slice(0, -1)));

/** Si solo viene una columna "Apellidos", separa en primer y segundo apellido. */
function splitApellidos(a1: string, a2: string, hasCol2: boolean): [string, string] {
  if (hasCol2 || a2) return [a1, a2];
  const parts = a1.split(/\s+/).filter(Boolean);
  return parts.length === 2 ? [parts[0], parts[1]] : [a1, ''];
}

const cap = (s: string) =>
  s === s.toUpperCase() || s === s.toLowerCase()
    ? s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
    : s;

export type RowStatus = 'nuevo' | 'actualizar' | 'omitir' | 'error';

export interface PreviewRow<T> {
  line: number;
  status: RowStatus;
  data?: T;
  label: string;
  errors: string[];
  warnings: string[];
}

export type AdultDraft = Omit<Adult, 'id' | 'linkedStudentId'>;

export interface StudentImport {
  existingId?: string;
  rut: string;
  nombres: string;
  apellido1: string;
  apellido2: string;
  courseIndex: number;
  fechaNacimiento: string;
  adults: AdultDraft[];
}

export function buildStudentRows(table: Table, headerRow: number, m: Mapping, existing: Student[], updateExisting: boolean): PreviewRow<StudentImport>[] {
  const byRut = new Map(existing.map((s) => [normalizeRut(s.rut), s]));
  // Si un RUT aparece más de una vez (ficha respondida dos veces) se usa la última fila, la más reciente.
  const lastLine = new Map<string, number>();
  table.slice(headerRow + 1).forEach((row, i) => {
    const r = cleanRut(get(row, m, 'rut'));
    if (r && isValidRut(r)) lastLine.set(normalizeRut(r), headerRow + i + 2);
  });
  // Si la columna del adulto se llama "Apoderado…" y no hay columna que lo indique, se asume que es apoderado/a.
  const defaultApoderado = (k: number): ApoderadoTipo | '' => {
    if (m[`a${k}_apoderado`] >= 0) return '';
    const h = norm(table[headerRow]?.[m[`a${k}_nombre`]] ?? '');
    return /apoderad/.test(h) ? (/suplente/.test(h) ? 'Suplente' : 'Titular') : '';
  };
  return table.slice(headerRow + 1).map((row, i) => {
    const line = headerRow + i + 2;
    const errors: string[] = [];
    const warnings: string[] = [];
    const nombres = cap(get(row, m, 'nombres'));
    const [apellido1, apellido2] = splitApellidos(cap(get(row, m, 'apellido1')), cap(get(row, m, 'apellido2')), m.apellido2 !== undefined && m.apellido2 >= 0);
    const rutRaw = cleanRut(get(row, m, 'rut'));
    const cursoRaw = get(row, m, 'curso');
    const label = [[apellido1, apellido2].filter(Boolean).join(' '), nombres].filter(Boolean).join(', ') || '(sin nombre)';

    if (nombres.length < 2) errors.push('Faltan los nombres.');
    if (apellido1.length < 2) errors.push('Falta el primer apellido.');
    if (!rutRaw) errors.push('Falta el RUT.');
    else if (!isValidRut(rutRaw))
      errors.push(/^\d{7,8}$/.test(normalizeRut(rutRaw)) ? `Al RUT le falta el dígito verificador (${rutRaw}).` : `RUT inválido: el dígito verificador no coincide (${rutRaw}).`);
    const courseIndex = parseCurso(cursoRaw);
    if (!cursoRaw) errors.push('Falta el curso.');
    else if (courseIndex === null) errors.push(`Curso no reconocido: "${cursoRaw}".`);
    const fecha = parseFecha(get(row, m, 'fecha'));
    if (fecha === null) warnings.push(`Fecha de nacimiento no reconocida ("${get(row, m, 'fecha')}"), se omite.`);

    const nr = normalizeRut(rutRaw);
    const newer = rutRaw && isValidRut(rutRaw) && lastLine.get(nr) !== line ? lastLine.get(nr) : undefined;

    const adults: AdultDraft[] = [];
    for (let k = 1; k <= MAX_ADULTS; k++) {
      const nombre = cap([get(row, m, `a${k}_nombre`), get(row, m, `a${k}_ap1`), get(row, m, `a${k}_ap2`)].filter(Boolean).join(' '));
      const pRaw = get(row, m, `a${k}_parentesco`);
      const aRaw = get(row, m, `a${k}_apoderado`);
      const rRaw = cleanRut(get(row, m, `a${k}_rut`));
      const tel = get(row, m, `a${k}_telefono`);
      if (!nombre) {
        if (pRaw || rRaw || tel) warnings.push(`Adulto ${k} sin nombre: se omite.`);
        continue;
      }
      let parentesco = parseParentesco(pRaw);
      if (!parentesco) {
        warnings.push(pRaw ? `Parentesco "${pRaw}" de ${nombre} no reconocido: queda como "Otro adulto".` : `Sin parentesco para ${nombre}: queda como "Otro adulto".`);
        parentesco = 'Otro adulto';
      }
      let apoderado = aRaw ? parseApoderado(aRaw) : defaultApoderado(k);
      if (apoderado === null) {
        warnings.push(`"${aRaw}" no indica si ${nombre} es apoderado/a: queda como no apoderado/a.`);
        apoderado = '';
      }
      let rut: string | undefined;
      if (rRaw) {
        if (isValidRut(rRaw)) rut = fmtRut(rRaw);
        else warnings.push(`RUT de ${nombre} inválido (${rRaw}): se omite.`);
      }
      adults.push({ nombre, tipo: 'Familiar', parentesco, apoderado: apoderado || undefined, rut, telefono: tel || undefined });
    }
    if (adults.filter((a) => a.apoderado === 'Titular').length > 1) warnings.push('Hay más de un apoderado/a titular.');

    const prev = rutRaw && isValidRut(rutRaw) ? byRut.get(nr) : undefined;
    let status: RowStatus = errors.length ? 'error' : newer ? 'omitir' : prev ? (updateExisting ? 'actualizar' : 'omitir') : 'nuevo';
    if (status === 'omitir') warnings.unshift(newer ? `RUT repetido: se usa la respuesta más reciente (fila ${newer}).` : 'Ya existe en el sistema: se omite.');
    const data: StudentImport | undefined =
      status === 'error'
        ? undefined
        : { existingId: prev?.id, rut: fmtRut(rutRaw), nombres, apellido1, apellido2, courseIndex: courseIndex!, fechaNacimiento: fecha || '', adults };
    return { line, status, data, label, errors, warnings };
  });
}

export interface StaffImport {
  nombres: string;
  apellido1: string;
  apellido2: string;
  email?: string;
  cargo: string;
  perfil: Exclude<Perfil, 'Personalizado'>;
}

export function parsePerfil(raw: string): StaffImport['perfil'] | null {
  const s = normalizeText(raw);
  if (!s.trim()) return null;
  if (/direct/.test(s)) return 'Directora';
  if (/convivencia|encargad/.test(s)) return 'Encargada de Convivencia';
  if (/inspector[ai]? general|inspectoria general/.test(s)) return 'Inspector General';
  if (/inspector|informante|docente|profesor|asistente/.test(s)) return 'Inspector / Informante';
  return null;
}

export function buildStaffRows(table: Table, headerRow: number, m: Mapping, existing: User[]): PreviewRow<StaffImport>[] {
  const emails = new Set(existing.filter((u) => u.email).map((u) => u.email!.toLowerCase()));
  const names = new Set(existing.map((u) => norm(u.nombre)));
  const seen = new Set<string>();
  return table.slice(headerRow + 1).map((row, i) => {
    const line = headerRow + i + 2;
    const errors: string[] = [];
    const warnings: string[] = [];
    const nombres = cap(get(row, m, 'nombres'));
    const [apellido1, apellido2] = splitApellidos(cap(get(row, m, 'apellido1')), cap(get(row, m, 'apellido2')), m.apellido2 !== undefined && m.apellido2 >= 0);
    const email = get(row, m, 'email').toLowerCase();
    const cargo = get(row, m, 'cargo');
    const pRaw = get(row, m, 'perfil');
    const full = `${nombres} ${apellido1} ${apellido2}`.replace(/\s+/g, ' ').trim();
    if (nombres.length < 2) errors.push('Faltan los nombres.');
    if (apellido1.length < 2) errors.push('Falta el primer apellido.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push(`Correo inválido (${email}).`);
    let perfil = parsePerfil(pRaw);
    if (!perfil) {
      if (pRaw) warnings.push(`Perfil "${pRaw}" no reconocido: queda como Inspector / Informante.`);
      perfil = 'Inspector / Informante';
    }
    if (!email) warnings.push('Sin correo: no podrá iniciar sesión hasta que se le asigne uno.');
    const key = email || norm(full);
    if (!errors.length && seen.has(key)) errors.push('Persona repetida en la planilla.');
    seen.add(key);
    const exists = (email && emails.has(email)) || names.has(norm(full));
    const status: RowStatus = errors.length ? 'error' : exists ? 'omitir' : 'nuevo';
    if (status === 'omitir') warnings.unshift('Ya existe como usuario: se omite.');
    return {
      line,
      status,
      label: full || '(sin nombre)',
      errors,
      warnings,
      data: status === 'error' ? undefined : { nombres, apellido1, apellido2, email: email || undefined, cargo: cargo || '—', perfil },
    };
  });
}

/* --------------------------------------------------------------- Plantillas */

const csv = (rows: string[][]) => '﻿' + rows.map((r) => r.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n');

export function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const STUDENT_HEADERS = [
  'RUT', 'Nombres', 'Primer apellido', 'Segundo apellido', 'Curso', 'Fecha de nacimiento',
  ...[1, 2, 3].flatMap((k) => [`Adulto ${k} nombre`, `Adulto ${k} parentesco`, `Adulto ${k} apoderado`, `Adulto ${k} RUT`, `Adulto ${k} teléfono`]),
];
const STAFF_HEADERS = ['Nombres', 'Primer apellido', 'Segundo apellido', 'Correo', 'Cargo', 'Perfil'];

const blankAdult = ['', '', '', '', ''];

export function studentTemplate(): string {
  return csv([
    STUDENT_HEADERS,
    [formatRut(21345678), 'Martina Ignacia', 'Rojas', 'Fuentes', '3° Básico A', '15-04-2018', 'Carolina Fuentes Díaz', 'Madre', 'Titular', '', '+56 9 1111 2222', 'Pedro Rojas Soto', 'Padre', 'Suplente', '', '', 'Luis Fuentes Mora', 'Abuelo/a', 'No', '', ''],
    [formatRut(22456789), 'Tomás', 'Pérez', 'Lagos', '1° Medio A', '', ...blankAdult, ...blankAdult, ...blankAdult],
  ]);
}

export function staffTemplate(): string {
  return csv([
    STAFF_HEADERS,
    ['Jorge Andrés', 'Muñoz', 'Vera', 'jmunoz@colegio.example', 'Inspector de patio', 'Inspector / Informante'],
    ['Paula', 'Contreras', '', '', 'Profesora jefe 5° Básico A', 'Inspector / Informante'],
  ]);
}

/** Datos de ejemplo para probar la carga, con casos de error y advertencia a propósito. */
export function studentSample(existing: Student[]): Table {
  const r = (n: number) => formatRut(n);
  const ex = existing.find((s) => !s.egresado);
  return [
    STUDENT_HEADERS,
    [r(23456781), 'Florencia Belén', 'Navarro', 'Soto', '2° Básico A', '12/03/2019', 'Daniela Soto Ruiz', 'Madre', 'Titular', r(15678234), '+56 9 5555 0101', 'Hernán Navarro Paz', 'Padre', 'No', '', '', ...blankAdult],
    [r(22987654), 'Joaquín', 'Silva', 'Morales', '5 basico', '', 'Rosa Morales Vidal', 'Abuela', 'Titular', '', '+56 9 5555 0202', 'Andrea Morales Vidal', 'Tía', 'Suplente', '', '', ...blankAdult],
    [r(21876543), 'Sofía Antonia', 'Castro', 'Leiva', '8° Básico A', '', ...blankAdult, ...blankAdult, ...blankAdult],
    [r(20765432), 'BENJAMÍN', 'ARAYA', 'TORO', '2do Medio', '03-09-2010', 'Verónica Toro Pinto', 'Madre', 'Sí', '', '', '', 'Padre', '', '', '', ...blankAdult],
    [r(24567890), 'Emilia', 'Fuentes', '', 'Kinder', '', 'Javiera Fuentes Ríos', 'Madrina', 'Titular', '11.111.111-2', '', ...blankAdult, ...blankAdult],
    [r(19654321), 'Vicente', 'Ortiz', 'Pardo', '4° Medio B', '', ...blankAdult, ...blankAdult, ...blankAdult],
    ['12.345.678-0', 'Agustín', 'Reyes', 'Vega', '6° Básico A', '', ...blankAdult, ...blankAdult, ...blankAdult],
    ...(ex
      ? [[ex.rut, ex.nombres, ex.apellidos.split(' ')[0] ?? '', ex.apellidos.split(' ')[1] ?? '', '4° Básico A', '', 'Patricia Lagos Mena', 'Tutor legal', 'Titular', '', '+56 9 5555 0303', ...blankAdult, ...blankAdult]]
      : []),
  ];
}

export function staffSample(): Table {
  return [
    STAFF_HEADERS,
    ['Jorge Andrés', 'Muñoz', 'Vera', 'jmunoz@colegio.example', 'Inspector de patio', 'Inspector'],
    ['Paula', 'Contreras', 'Ibáñez', 'pcontreras@colegio.example', 'Profesora jefe 5° Básico A', 'Docente'],
    ['Rodrigo', 'Saavedra', 'Lillo', 'rsaavedra@colegio.example', 'Inspector General', 'Inspector General'],
    ['Camila', 'Bravo', '', '', 'Asistente de la educación', ''],
    ['Ignacio', 'Herrera', 'Paz', 'iherrera@colegio', 'Psicólogo', 'Psicólogo'],
  ];
}

