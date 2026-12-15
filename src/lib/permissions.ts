import type { Perfil, Permission } from '../types';

export interface PermissionDef {
  key: Permission;
  label: string;
  descripcion: string;
  grupo: string;
}

export const PERMISSIONS: PermissionDef[] = [
  { key: 'dashboard.view', label: 'Ver Dashboard ejecutivo', descripcion: 'Acceso a KPIs y estadísticas globales', grupo: 'General' },
  { key: 'casos.create', label: 'Crear casos', descripcion: 'Reportar nuevos casos de convivencia', grupo: 'Casos' },
  { key: 'casos.view_own', label: 'Ver casos propios', descripcion: 'Solo los casos que el usuario reportó', grupo: 'Casos' },
  { key: 'casos.view_all', label: 'Ver todos los casos', descripcion: 'Acceso completo a la bandeja del colegio', grupo: 'Casos' },
  { key: 'casos.manage', label: 'Gestionar casos', descripcion: 'Cambiar estado y prioridad de los casos', grupo: 'Casos' },
  { key: 'interviews.manage', label: 'Registrar entrevistas', descripcion: 'Agregar entrevistas a la bitácora del caso', grupo: 'Seguimiento' },
  { key: 'convivencia.dictamen', label: 'Emitir dictamen de convivencia', descripcion: 'Registrar conclusiones y medidas propuestas del caso', grupo: 'Seguimiento' },
  { key: 'directiva.intervene', label: 'Nota de Dirección', descripcion: 'Visto bueno, observación o alerta de revisión conjunta sobre dictámenes', grupo: 'Seguimiento' },
  { key: 'students.view', label: 'Ver Hoja de Vida', descripcion: 'Consultar historial longitudinal de estudiantes', grupo: 'Estudiantes' },
  { key: 'students.manage', label: 'Registrar estudiantes y familias', descripcion: 'Ingresar alumnos y adultos vinculados (apoderados, familiares)', grupo: 'Estudiantes' },
  { key: 'students.promote', label: 'Promover / cambiar curso', descripcion: 'Simular promoción o repitencia de año escolar', grupo: 'Estudiantes' },
  { key: 'users.view', label: 'Ver usuarios', descripcion: 'Consultar la lista de usuarios y sus permisos', grupo: 'Administración' },
  { key: 'users.manage', label: 'Gestionar usuarios', descripcion: 'Crear y editar datos de usuarios', grupo: 'Administración' },
  { key: 'users.delete', label: 'Eliminar usuarios', descripcion: 'Dar de baja definitiva a un usuario', grupo: 'Administración' },
  { key: 'permissions.manage', label: 'Cambiar permisos', descripcion: 'Agregar o quitar permisos a los usuarios', grupo: 'Administración' },
];

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);

export const PERFIL_TEMPLATES: Record<Exclude<Perfil, 'Personalizado'>, Permission[]> = {
  // El dictamen es de Convivencia Escolar: la Directora no dictamina, deja notas o alertas de revisión conjunta.
  Directora: ALL_PERMISSIONS.filter((p) => p !== 'convivencia.dictamen'),
  'Encargada de Convivencia': [
    'dashboard.view',
    'casos.create',
    'casos.view_own',
    'casos.view_all',
    'casos.manage',
    'interviews.manage',
    'convivencia.dictamen',
    'students.view',
    'students.promote',
    'students.manage',
    'users.view',
  ],
  'Inspector General': [
    'dashboard.view',
    'casos.create',
    'casos.view_own',
    'casos.view_all',
    'casos.manage',
    'interviews.manage',
    'convivencia.dictamen',
    'students.view',
    'students.manage',
  ],
  'Inspector / Informante': ['casos.create', 'casos.view_own'],
};

export const PERFILES: Perfil[] = ['Directora', 'Encargada de Convivencia', 'Inspector General', 'Inspector / Informante', 'Personalizado'];

export function templateFor(perfil: Perfil): Permission[] | null {
  return perfil === 'Personalizado' ? null : [...PERFIL_TEMPLATES[perfil]];
}
