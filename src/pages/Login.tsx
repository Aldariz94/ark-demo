import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useStore } from '../lib/store';
import { SCHOOL_NAME, SCHOOL_SUBTITLE } from '../lib/config';
import { Button, Input } from '../components/ui';
import { SchoolLogo } from '../components/SchoolLogo';

const DEFAULT_EMAIL = 'direccion@colegio.example';
const DEFAULT_PASSWORD = 'Ark2026!';

export function Login() {
  const { login } = useStore();
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASSWORD);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError('Ingrese su correo institucional y contraseña.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const ok = login(email);
      setLoading(false);
      if (!ok) setError('Correo o contraseña incorrectos.');
    }, 900);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Panel institucional */}
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-700/40" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-gold-500/10" />
        <div className="relative">
          <div className="flex items-center gap-4">
            <SchoolLogo size={56} />
            <div className="text-5xl font-bold tracking-[0.18em]">A.R.K.</div>
          </div>
          <p className="mt-3 text-sm italic text-brand-200">Accompaniment, Record &amp; Knowledge System</p>
        </div>
        <div className="relative max-w-md">
          <p className="text-2xl font-semibold leading-snug">Acompañar, registrar y conocer la historia de cada estudiante.</p>
          <p className="mt-4 text-sm leading-relaxed text-brand-200">
            Gestión de convivencia escolar con hoja de vida longitudinal, intervención directiva y bitácora de entrevistas.
          </p>
        </div>
        <div className="relative text-xs text-brand-200/80">
          <p className="font-semibold text-white">{SCHOOL_NAME}</p>
          <p>{SCHOOL_SUBTITLE}</p>
        </div>
      </div>

      {/* Formulario */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center lg:hidden">
            <div className="text-4xl font-bold tracking-[0.18em] text-brand-900">A.R.K.</div>
            <p className="mt-1 text-xs italic text-slate-500">Accompaniment, Record &amp; Knowledge System</p>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-slate-500">Ingrese con su cuenta institucional de {SCHOOL_NAME}.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">Correo institucional</span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">Contraseña</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  className="pl-9 pr-10"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                  aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded border-slate-300 text-brand-700" />
                Recordarme
              </label>
              <button type="button" className="text-brand-700 hover:underline" onClick={() => setInfo('Para recuperar su contraseña, contacte al administrador del sistema.')}>
                ¿Olvidó su contraseña?
              </button>
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {info && <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{info}</p>}

            <Button type="submit" className="w-full py-2.5" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Verificando credenciales…
                </>
              ) : (
                'Ingresar'
              )}
            </Button>
          </form>

          <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Conexión segura · Acceso solo para personal autorizado
          </p>
        </div>
      </div>
    </div>
  );
}
