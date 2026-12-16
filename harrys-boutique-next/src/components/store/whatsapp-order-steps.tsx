const STEPS = [
  ['Envía tu pedido', 'Se abre WhatsApp con los productos, las tallas y el total ya escritos.'],
  ['Te confirmamos', 'Revisamos el stock y la talla contigo, y acordamos el pago y la entrega.'],
  ['Preparamos tu envío', 'Cuando el pago esté listo, despachamos a tu comuna.'],
]

export function WhatsAppOrderSteps() {
  return (
    <section aria-labelledby="whatsapp-order-heading">
      <h2
        id="whatsapp-order-heading"
        className="text-2xl font-medium text-[var(--color-text-primary)]"
      >
        Termina tu compra por WhatsApp
      </h2>
      <ol className="mt-5 space-y-4">
        {STEPS.map(([title, description], index) => (
          <li key={title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--color-panel-soft)] text-sm font-bold text-[var(--color-ink)]"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="font-semibold text-[var(--color-text-primary)]">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-[var(--color-text-secondary)]">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
