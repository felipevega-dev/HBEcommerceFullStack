'use client'

import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { BrandIcon } from '@/components/ui/brand-icon'

type Mode = 'login' | 'register'

interface Errors {
  name?: string
  email?: string
  password?: string
}

const passwordRules = [
  { label: '8 caracteres', test: (value: string) => value.length >= 8 },
  { label: 'Una mayúscula', test: (value: string) => /[A-ZÁÉÍÓÚÑ]/.test(value) },
  { label: 'Un número', test: (value: string) => /\d/.test(value) },
]

const LOGIN_ERRORS: Record<string, string> = {
  google_existing:
    'Ya tienes una cuenta con ese correo. Ingresa con tu contraseña o recupérala si la olvidaste.',
  google_staff: 'Las cuentas del equipo ingresan con correo y contraseña.',
  google_email: 'Google no confirmó tu correo. Prueba con otra cuenta o usa tu contraseña.',
}

/** Only same-site paths: a full URL here would let a crafted link send customers elsewhere. */
function getSafeCallbackUrl(value: string | null) {
  return value && /^\/(?![/\\])/.test(value) ? value : '/'
}

export function LoginPageClient({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = getSafeCallbackUrl(searchParams.get('callbackUrl'))
  const errorCode = searchParams.get('error')
  const loginError = errorCode
    ? (LOGIN_ERRORS[errorCode] ?? 'No pudimos iniciar tu sesión. Intenta de nuevo.')
    : null
  const isCheckoutFlow = callbackUrl.includes('checkout') || callbackUrl.includes('cart')

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)

  const isPasswordStrong = passwordRules.every((rule) => rule.test(password))

  const validate = (): boolean => {
    const newErrors: Errors = {}

    if (mode === 'register' && !name.trim()) {
      newErrors.name = 'El nombre es requerido'
    }

    if (!email.trim()) {
      newErrors.email = 'El email es requerido'
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Ingresa un email válido'
    }

    if (!password) {
      newErrors.password = 'La contraseña es requerida'
    } else if (mode === 'register' && !isPasswordStrong) {
      newErrors.password = 'La contraseña debe cumplir los requisitos'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
        })
        const data = await res.json()

        if (!data.success) {
          toast.error(data.message ?? 'No pudimos crear la cuenta')
          setLoading(false)
          return
        }

        toast.success('Cuenta creada. Iniciando sesión...')
      }

      const result = await signIn('credentials', {
        email: email.trim(),
        password,
        redirect: false,
      })

      if (result?.error) {
        toast.error('Credenciales inválidas. Revisa tu email y contraseña.')
        return
      }

      setRedirecting(true)
      toast.success(mode === 'register' ? 'Bienvenido/a a Harry’s Boutique' : 'Sesión iniciada')
      router.push(callbackUrl)
      router.refresh()
    } catch {
      toast.error('Error de conexión. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode)
    setErrors({})
    setName('')
    setEmail('')
    setPassword('')
    setShowPassword(false)
  }

  const handlePasswordReset = async () => {
    const normalizedEmail = email.trim()

    if (!normalizedEmail || !/\S+@\S+\.\S+/.test(normalizedEmail)) {
      setErrors((current) => ({ ...current, email: 'Ingresa tu email para recuperar la cuenta' }))
      toast.info('Primero ingresa el email de tu cuenta.')
      return
    }

    setResetLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.message ?? 'No pudimos iniciar la recuperación. Intenta de nuevo.')
        return
      }
      toast.success(data.message ?? 'Si existe una cuenta, enviaremos instrucciones por email.')
    } catch {
      toast.error('No pudimos iniciar la recuperación. Intenta de nuevo.')
    } finally {
      setResetLoading(false)
    }
  }

  const inputBase = 'ui-field w-full'

  return (
    <div className="min-h-[calc(100svh-200px)] px-4 py-10 sm:py-14">
      <div className="ui-editorial-panel ui-editorial-panel-cream mx-auto grid w-full max-w-5xl overflow-hidden lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="hidden bg-[var(--color-panel)] p-10 lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="ui-eyebrow">Harry&apos;s Boutique</p>
            <h1 className="ui-display mt-4 max-w-sm text-4xl leading-tight">
              Tu cuenta, compras y favoritos en un solo lugar.
            </h1>
          </div>

          <div className="space-y-4 text-sm text-[var(--color-text-secondary)]">
            <div className="flex items-start gap-3">
              <BrandIcon
                name="shopping-bag"
                className="mt-0.5 h-5 w-5 text-[var(--color-gold-dark)]"
              />
              <p>Continúa compras pendientes y revisa el historial de pedidos.</p>
            </div>
            <div className="flex items-start gap-3">
              <BrandIcon name="heart" className="mt-0.5 h-5 w-5 text-[var(--color-gold-dark)]" />
              <p>Guarda favoritos para encontrar rápido las prendas de tu mascota.</p>
            </div>
            <div className="flex items-start gap-3">
              <BrandIcon name="shipping" className="mt-0.5 h-5 w-5 text-[var(--color-gold-dark)]" />
              <p>Agiliza el checkout con tus datos listos para la próxima compra.</p>
            </div>
          </div>
        </aside>

        <section className="p-6 sm:p-8 lg:p-10">
          <div className="mb-7 text-center">
            <h2 className="ui-display text-3xl">
              {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              {isCheckoutFlow
                ? 'Ingresa para continuar con tu compra.'
                : mode === 'login'
                  ? 'Ingresa a tu cuenta para continuar.'
                  : 'Crea una cuenta para comprar más rápido.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-lg bg-[var(--color-surface)] p-1">
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => switchMode(tab)}
                className={`rounded-md px-4 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/30 ${
                  mode === tab
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-sm'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </button>
            ))}
          </div>

          {loginError && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-[var(--color-error)]/30 bg-[var(--color-panel-soft)] p-3 text-sm text-[var(--color-error)]"
            >
              {loginError}
            </p>
          )}

          {googleEnabled && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRedirecting(true)
                  signIn('google', { redirectTo: callbackUrl }).catch(() => {
                    setRedirecting(false)
                    toast.error('No pudimos conectar con Google. Intenta de nuevo.')
                  })
                }}
                disabled={loading || redirecting}
                className="ui-button ui-button-secondary w-full justify-center gap-3"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z"
                  />
                </svg>
                Continuar con Google
              </button>
              <div className="my-5 flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                <span className="h-px flex-1 bg-[var(--color-stitch-line)]" />o con tu correo
                <span className="h-px flex-1 bg-[var(--color-stitch-line)]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[var(--color-text-primary)]">
                  Nombre
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`${inputBase} ${
                    errors.name
                      ? 'border-red-400 focus:ring-red-200'
                      : 'border-[var(--color-border)] focus:border-[var(--color-accent)] focus:ring-[var(--color-accent)]/20'
                  }`}
                  placeholder="Tu nombre"
                  autoComplete="name"
                />
                {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--color-text-primary)]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputBase} ${
                  errors.email
                    ? 'border-red-400 focus:ring-red-200'
                    : 'border-[var(--color-border)] focus:border-[var(--color-accent)] focus:ring-[var(--color-accent)]/20'
                }`}
                placeholder="tu@email.com"
                autoComplete="email"
              />
              {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label className="block text-sm font-medium text-[var(--color-text-primary)]">
                  Contraseña
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={resetLoading}
                    className="text-xs font-medium text-[var(--color-accent)] transition-colors hover:text-[var(--color-accent-dark)]"
                  >
                    {resetLoading ? 'Enviando...' : 'Olvidé mi contraseña'}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputBase} pr-11 ${
                    errors.password
                      ? 'border-red-400 focus:ring-red-200'
                      : 'border-[var(--color-border)] focus:border-[var(--color-accent)] focus:ring-[var(--color-accent)]/20'
                  }`}
                  placeholder="Ingresa tu contraseña"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  <BrandIcon name="eye" className="h-5 w-5" strokeWidth={1.8} />
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}

              {mode === 'register' && (
                <div className="grid gap-2 pt-1 sm:grid-cols-3">
                  {passwordRules.map((rule) => {
                    const passed = rule.test(password)
                    return (
                      <div
                        key={rule.label}
                        className={`flex items-center gap-1.5 text-xs ${
                          passed ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        <BrandIcon
                          name={passed ? 'check-circle' : 'circle'}
                          className="h-3.5 w-3.5"
                        />
                        {rule.label}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="space-y-4 pt-2">
              <button
                type="submit"
                disabled={loading || redirecting}
                className="ui-button ui-button-primary w-full"
              >
                {loading || redirecting ? (
                  <>
                    <BrandIcon name="loader" className="h-4 w-4 animate-spin" />
                    {redirecting ? 'Redirigiendo...' : 'Procesando...'}
                  </>
                ) : mode === 'register' ? (
                  'Crear cuenta'
                ) : (
                  'Iniciar sesión'
                )}
              </button>

              <p className="text-center text-xs leading-5 text-[var(--color-text-muted)]">
                Al continuar, aceptas los{' '}
                <Link href="/terminos" className="underline underline-offset-4">
                  términos
                </Link>{' '}
                y la{' '}
                <Link href="/privacidad" className="underline underline-offset-4">
                  política de privacidad
                </Link>
                .
              </p>
            </div>
          </form>

          {isCheckoutFlow && (
            <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
              ¿Prefieres no crear una cuenta?{' '}
              <Link
                href="/checkout"
                className="font-semibold text-[var(--color-text-primary)] underline-offset-4 hover:underline"
              >
                Continuar como invitado
              </Link>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
