import Link from 'next/link'

export interface LegalSection {
  title: string
  paragraphs?: string[]
  items?: string[]
}

export function LegalPage({
  title,
  intro,
  updatedAt,
  sections,
  contactEmail,
}: {
  title: string
  intro: string
  updatedAt: string
  sections: LegalSection[]
  contactEmail: string | null
}) {
  return (
    <main className="mx-auto max-w-3xl py-10 sm:py-16">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex gap-2 text-sm text-[var(--color-text-muted)]">
          <li>
            <Link href="/" className="transition-colors hover:text-[var(--color-text-primary)]">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-[var(--color-text-primary)]">
            {title}
          </li>
        </ol>
      </nav>

      <h1 className="ui-display text-4xl leading-tight sm:text-5xl">{title}</h1>
      <p className="mt-5 text-base leading-8 text-[var(--color-text-secondary)]">{intro}</p>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">Actualizado el {updatedAt}.</p>

      <div className="mt-10 space-y-9">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              {section.title}
            </h2>
            {section.items && (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-[var(--color-text-secondary)]">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {section.paragraphs?.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <section>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Contacto</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]">
            {contactEmail && (
              <>
                Correo:{' '}
                <a href={`mailto:${contactEmail}`} className="underline underline-offset-4">
                  {contactEmail}
                </a>
                .{' '}
              </>
            )}
            También puedes usar{' '}
            <Link href="/contact" className="underline underline-offset-4">
              la página de contacto
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  )
}
