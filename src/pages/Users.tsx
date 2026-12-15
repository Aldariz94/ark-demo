import { Fragment, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, KeyRound, Lock, Minus, Pencil, Plus, Power, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import { PERFILES, PERMISSIONS, templateFor } from '../lib/permissions';
import type { Perfil, User } from '../types';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Modal, NoAccess, PageHeader, Select } from '../components/ui';
import { cx, uid } from '../lib/utils';

const EMPTY: User = { id: '', nombres: '', apellido1: '', apellido2: '', nombre: '', cargo: '', email: '', perfil: 'Inspector / Informante', permissions: templateFor('Inspector / Informante')!, activo: true };

export function Users() {
  const { db, me, can, saveUser, deleteUser, notify } = useStore();
  const [editing, setEditing] = useState<User | null>(null);
  const [toDelete, setToDelete] = useState<User | null>(null);
  const [focusPerms, setFocusPerms] = useState(false);
  const permsRef = useRef<HTMLDivElement>(null);
  const editingId = editing ? editing.id || 'nuevo' : null;
  useEffect(() => {
    if (editingId && focusPerms) setTimeout(() => permsRef.current?.scrollIntoView({ block: 'start' }), 0);
  }, [editingId, focusPerms]);

  if (!can('users.view') && !can('users.manage') && !can('permissions.manage')) return <NoAccess />;

  const canManage = can('users.manage');
  const canPerms = can('permissions.manage');
  const canDelete = can('users.delete');
  const groups = [...new Set(PERMISSIONS.map((p) => p.grupo))];

  const openEdit = (u: User, perms: boolean) => {
    setEditing({ ...u, permissions: [...u.permissions] });
    setFocusPerms(perms);
  };

  const save = () => {
    if (!editing) return;
    const nombres = editing.nombres.trim();
    const apellido1 = editing.apellido1.trim();
    const apellido2 = editing.apellido2.trim();
    const email = editing.email?.trim() ?? '';
    if (nombres.length < 2 || apellido1.length < 2) {
      notify('Ingrese nombres y primer apellido.', 'error');
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      notify('El correo ingresado no es válido.', 'error');
      return;
    }
    if (email && db.users.some((u) => u.id !== editing.id && u.email?.toLowerCase() === email.toLowerCase())) {
      notify('Ya existe otro usuario con ese correo.', 'error');
      return;
    }
    const isNew = !editing.id;
    const nombre = [nombres, apellido1, apellido2].filter(Boolean).join(' ');
    saveUser({ ...editing, id: editing.id || uid('u'), nombres, apellido1, apellido2, nombre, email: email || undefined, cargo: editing.cargo.trim() || '—' });
    setEditing(null);
    notify(isNew ? `Usuario ${nombre} creado correctamente.` : `Datos y permisos de ${nombre} actualizados.`);
  };

  return (
    <div>
      <PageHeader
        title="Gestión de Usuarios y Permisos"
        subtitle="Alta, edición y control granular de accesos"
        actions={
          canManage && (
            <>
              <Button variant="secondary" onClick={() => navigate('/carga')}>
                <Upload className="h-4 w-4" /> Carga masiva
              </Button>
              <Button onClick={() => openEdit({ ...EMPTY }, false)}>
                <Plus className="h-4 w-4" /> Nuevo usuario
              </Button>
            </>
          )
        }
      />

      {(!canManage || !canPerms || !canDelete) && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            Su perfil tiene acceso limitado en esta sección:
            {!canManage && ' no puede crear ni editar usuarios;'}
            {!canDelete && ' no puede eliminar usuarios;'}
            {!canPerms && ' no puede cambiar permisos.'}
          </span>
        </div>
      )}

      <Card>
        <CardHeader title="Usuarios del sistema" subtitle={`${db.users.length} usuarios`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Usuario</th>
                <th className="px-5 py-3 font-medium">Cargo</th>
                <th className="px-5 py-3 font-medium">Perfil</th>
                <th className="px-5 py-3 font-medium">Permisos</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.users.map((u) => (
                <tr key={u.id} className={cx(u.id === me.id && 'bg-brand-50/40')}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.nombre} size="sm" />
                      <div>
                        <p className="font-medium text-slate-900">
                          {u.nombre} {u.id === me.id && <span className="text-xs font-normal text-brand-600">(sesión actual)</span>}
                        </p>
                        <p className="text-xs text-slate-500">{u.email || <span className="italic text-slate-400">Sin correo</span>}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{u.cargo}</td>
                  <td className="px-5 py-3">
                    <Badge className={u.perfil === 'Personalizado' ? 'bg-violet-50 text-violet-800 ring-violet-200' : 'bg-brand-50 text-brand-800 ring-brand-200'}>{u.perfil}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      disabled={!canPerms && !canManage}
                      onClick={() => openEdit(u, true)}
                      className="text-xs text-slate-600 underline-offset-2 hover:text-brand-800 hover:underline disabled:no-underline"
                    >
                      {u.permissions.length} de {PERMISSIONS.length}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <Badge className={u.activo ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-200'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="secondary" size="sm" disabled={!canPerms} onClick={() => openEdit(u, true)} title="Agregar o quitar permisos">
                        <KeyRound className="h-4 w-4" /> Permisos
                      </Button>
                      <Button variant="ghost" size="sm" disabled={!canManage} onClick={() => openEdit(u, false)} title="Editar datos">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!canManage || u.id === me.id}
                        onClick={() => {
                          saveUser({ ...u, activo: !u.activo });
                          notify(u.activo ? `Acceso de ${u.nombre} desactivado.` : `Acceso de ${u.nombre} reactivado.`);
                        }}
                        title={u.id === me.id ? 'No puede desactivar su propio usuario' : u.activo ? 'Desactivar acceso (p. ej. si deja el colegio)' : 'Reactivar acceso'}
                      >
                        <Power className={cx('h-4 w-4', u.activo ? 'text-slate-500' : 'text-emerald-600')} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!canDelete || u.id === me.id}
                        onClick={() => setToDelete(u)}
                        title={u.id === me.id ? 'No puede eliminar su propio usuario' : 'Eliminar'}
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <details className="group mt-6 rounded-xl border border-slate-200 bg-white shadow-card">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 hover:bg-slate-50">
          <ShieldCheck className="h-5 w-5 text-brand-600" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-900">Resumen de permisos de todos los usuarios</span>
            <span className="block text-xs text-slate-500">Vista de consulta para comparar accesos. Los permisos se cambian con el botón "Permisos" de cada usuario.</span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="sticky left-0 z-10 min-w-[260px] bg-slate-50 px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Permiso</th>
                {db.users.map((u) => (
                  <th key={u.id} className="min-w-[110px] px-3 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Avatar name={u.nombre} size="sm" tone={u.id === me.id ? 'gold' : 'brand'} />
                      <span className="max-w-[110px] truncate text-xs font-medium text-slate-700">{u.nombre.split(' ').slice(0, 2).join(' ')}</span>
                      <span className="max-w-[110px] truncate text-xs font-normal text-slate-400">{u.perfil}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g}>
                  <tr>
                    <td colSpan={db.users.length + 1} className="sticky left-0 bg-white px-5 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">
                      {g}
                    </td>
                  </tr>
                  {PERMISSIONS.filter((p) => p.grupo === g).map((p) => (
                    <tr key={p.key} className="border-t border-slate-100 hover:bg-slate-50/60">
                      <td className="sticky left-0 z-10 bg-white px-5 py-2.5">
                        <p className="font-medium text-slate-800">{p.label}</p>
                        <p className="text-xs text-slate-500">
                          <code className="rounded bg-slate-100 px-1 text-xs text-slate-600">{p.key}</code> · {p.descripcion}
                        </p>
                      </td>
                      {db.users.map((u) => (
                        <td key={u.id} className="px-3 py-2.5 text-center">
                          {u.permissions.includes(p.key) ? (
                            <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label={`${u.nombre} tiene ${p.key}`} />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label={`${u.nombre} no tiene ${p.key}`} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        wide
        title={editing?.id ? (focusPerms ? `Permisos de ${editing.nombre}` : 'Editar usuario') : 'Nuevo usuario'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar</Button>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nombres" required className="sm:col-span-2">
              <Input value={editing.nombres} onChange={(e) => setEditing({ ...editing, nombres: e.target.value })} placeholder="Ej: María Fernanda" />
            </Field>
            <Field label="Primer apellido" required>
              <Input value={editing.apellido1} onChange={(e) => setEditing({ ...editing, apellido1: e.target.value })} placeholder="Ej: Rojas" />
            </Field>
            <Field label="Segundo apellido">
              <Input value={editing.apellido2} onChange={(e) => setEditing({ ...editing, apellido2: e.target.value })} placeholder="Ej: Méndez" />
            </Field>
            <Field label="Cargo">
              <Input value={editing.cargo} onChange={(e) => setEditing({ ...editing, cargo: e.target.value })} placeholder="Ej: Profesor Jefe 3° Básico A" />
            </Field>
            <Field label="Correo institucional (opcional)" hint="Se usa para iniciar sesión.">
              <Input type="email" value={editing.email ?? ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} placeholder="nombre@colegio.example" />
            </Field>
            <Field label="Perfil" hint={canPerms ? 'Al elegir un perfil se aplican sus permisos base.' : 'Requiere permiso permissions.manage para cambiarlo.'}>
              <Select
                value={editing.perfil}
                disabled={!canPerms || (editing.id === me.id)}
                onChange={(e) => {
                  const perfil = e.target.value as Perfil;
                  const tpl = templateFor(perfil);
                  setEditing({ ...editing, perfil, permissions: tpl ?? editing.permissions });
                }}
              >
                {PERFILES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={editing.activo ? '1' : '0'} disabled={editing.id === me.id} onChange={(e) => setEditing({ ...editing, activo: e.target.value === '1' })}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </Select>
            </Field>
            <div className="sm:col-span-2" ref={permsRef}>
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Permisos <span className="font-normal text-slate-500">({editing.permissions.length} de {PERMISSIONS.length})</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {canPerms ? 'Marque o desmarque lo que esta persona puede hacer. Se aplica al guardar.' : 'Solo lectura: su perfil no puede cambiar permisos.'}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {groups.map((g) => (
                  <div key={g} className="rounded-lg border border-slate-200">
                    <p className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">{g}</p>
                    <div className="divide-y divide-slate-100">
                      {PERMISSIONS.filter((p) => p.grupo === g).map((p) => {
                        const locked = !canPerms || (editing.id === me.id && p.key === 'permissions.manage');
                        const on = editing.permissions.includes(p.key);
                        return (
                          <label key={p.key} className={cx('flex items-center gap-3 px-3 py-2', locked ? 'opacity-70' : 'cursor-pointer hover:bg-slate-50')}>
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300 text-brand-700"
                              disabled={locked}
                              checked={on}
                              onChange={() =>
                                setEditing({
                                  ...editing,
                                  perfil: 'Personalizado',
                                  permissions: on ? editing.permissions.filter((x) => x !== p.key) : [...editing.permissions, p.key],
                                })
                              }
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm text-slate-800">{p.label}</span>
                              <span className="block text-xs text-slate-500">{p.descripcion}</span>
                            </span>
                            <code className="hidden rounded bg-slate-100 px-1 text-xs text-slate-500 sm:inline">{p.key}</code>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {editing.id === me.id && <p className="mt-2 text-xs text-slate-500">No puede quitarse a sí misma el permiso "Cambiar permisos", para no perder el acceso a esta pantalla.</p>}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Eliminar usuario"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (toDelete) {
                  deleteUser(toDelete.id);
                  notify(`Usuario ${toDelete.nombre} eliminado.`);
                }
                setToDelete(null);
              }}
            >
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          ¿Confirma que desea eliminar a <strong>{toDelete?.nombre}</strong>? Los casos que reportó se conservan en el historial.
        </p>
      </Modal>
    </div>
  );
}
