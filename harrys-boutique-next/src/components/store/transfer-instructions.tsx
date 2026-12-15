export function TransferInstructions({
  details,
  orderNumber,
  amount,
}: {
  details: string
  orderNumber: string
  amount: number
}) {
  return (
    <section
      aria-labelledby="transfer-instructions"
      className="mb-8 max-w-2xl rounded-[1.25rem] border border-[var(--color-stitch-line)] bg-[var(--color-panel)] p-6"
    >
      <h2
        id="transfer-instructions"
        className="text-lg font-semibold text-[var(--color-text-primary)]"
      >
        Transfiere ${amount.toLocaleString('es-CL')} para confirmar tu pedido
      </h2>
      <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[var(--color-text-primary)]">
        {details}
      </p>
      <p className="mt-4 text-sm leading-6 text-[var(--color-text-secondary)]">
        Escribe el número de pedido <strong>#{orderNumber}</strong> en el comentario de la
        transferencia. Prepararemos tu pedido cuando confirmemos el pago.
      </p>
    </section>
  )
}
