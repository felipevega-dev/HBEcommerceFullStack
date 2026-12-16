import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import ContactForm from '@/components/store/contact-form'
import { BrandIcon } from '@/components/ui/brand-icon'
import { getStorePublicInfo } from '@/lib/store-contact'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: "Contacto — Harry's Boutique",
  description:
    'Escríbenos para resolver tus dudas sobre tallas, productos, personalización y envíos.',
}

export default async function ContactPage() {
  const info = await getStorePublicInfo()
  const contactItems = [
    info.whatsapp && {
      label: 'WhatsApp',
      value: `+${info.whatsapp}`,
      href: buildWhatsAppUrl(info.whatsapp),
      icon: 'phone' as const,
    },
    info.email && {
      label: 'Email',
      value: info.email,
      href: `mailto:${info.email}`,
      icon: 'message' as const,
    },
    info.instagramUrl && {
      label: 'Instagram',
      value: info.instagramHandle ?? 'Instagram',
      href: info.instagramUrl,
      icon: 'camera' as const,
    },
  ].filter((item) => !!item)

  return (
    <div>
      <section className="ui-container py-10 sm:py-16 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="ui-card p-6 sm:p-9">
            <div className="mb-8">
              <p className="ui-eyebrow">Mensaje directo</p>
              <h1 className="ui-display mt-3 text-3xl sm:text-4xl">Cuéntanos qué necesitas</h1>
              <p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">
                Completa el formulario y revisaremos tu mensaje lo antes posible.
              </p>
            </div>
            <Suspense>
              <ContactForm whatsapp={info.whatsapp} />
            </Suspense>
          </div>

          <div className="flex flex-col gap-5">
            <div>
              <p className="ui-eyebrow">Canales de atención</p>
              <h2
                className="mt-3 text-4xl leading-none text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Hablemos sin vueltas.
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {contactItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith('http') ? '_blank' : undefined}
                  rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="ui-card flex items-center gap-4 p-5 transition-transform hover:-translate-y-0.5"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-panel-soft)] text-[var(--color-ink)]">
                    <BrandIcon name={item.icon} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
                      {item.label}
                    </span>
                    <span className="mt-1 block truncate text-sm font-medium text-[var(--color-text-primary)]">
                      {item.value}
                    </span>
                  </span>
                </a>
              ))}
            </div>

            <div className="ui-card bg-white p-6">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-background)] text-[var(--color-accent-strong)]">
                  <BrandIcon name="location" className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-medium text-[var(--color-text-primary)]">
                    {info.address ?? 'Chile'}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[var(--color-text-secondary)]">
                    Envíos a todo Chile. Respondemos de lunes a viernes, de 9:00 a 18:00.
                  </p>
                  {info.mapsUrl && (
                    <a
                      href={info.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-sm font-semibold underline underline-offset-4"
                    >
                      Ver en el mapa
                    </a>
                  )}
                </div>
              </div>
            </div>

            <Link
              href="/envios"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-accent-strong)]"
            >
              Revisa información de envíos y cambios
              <BrandIcon name="chevron-right" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
