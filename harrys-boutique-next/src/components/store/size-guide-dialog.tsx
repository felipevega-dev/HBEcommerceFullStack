'use client'

import { useRef, useState } from 'react'
import { recommendSize, type SizeGuideRow } from '@/lib/size-guide'

const FIELDS = [
  { key: 'neck', label: 'Cuello' },
  { key: 'chest', label: 'Pecho' },
  { key: 'back', label: 'Largo' },
] as const

export function SizeGuideDialog({
  rows,
  availableSizes,
  onSelect,
}: {
  rows: SizeGuideRow[]
  availableSizes: string[]
  onSelect: (size: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [values, setValues] = useState({ neck: '', chest: '', back: '' })

  const measurements = Object.fromEntries(
    FIELDS.map(({ key }) => [key, Number(values[key].replace(',', '.')) || undefined]),
  )
  const hasMeasurements = Object.values(measurements).some(Boolean)
  const suggested = recommendSize(rows, measurements)
  const canSelect = suggested !== null && availableSizes.includes(suggested)

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 text-sm font-semibold text-[var(--color-gold-dark)] underline underline-offset-4 hover:text-[var(--color-ink)]"
      >
        ¿Qué talla es?
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="size-guide-title"
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[1.25rem] bg-[var(--color-surface)] p-0 text-[var(--color-text-primary)] backdrop:bg-black/50"
      >
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h2 id="size-guide-title" className="ui-display text-2xl">
              Encuentra su talla
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4"
            >
              Cerrar
            </button>
          </div>
          <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
            Mide a tu mascota de pie, en centímetros: el contorno del cuello, la parte más ancha del
            pecho y el largo desde el cuello hasta la base de la cola.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {FIELDS.map(({ key, label }) => (
              <label key={key} className="text-sm font-medium">
                {label}
                <input
                  type="text"
                  inputMode="decimal"
                  value={values[key]}
                  onChange={(event) => setValues({ ...values, [key]: event.target.value })}
                  placeholder="cm"
                  className="ui-field mt-1 w-full"
                />
              </label>
            ))}
          </div>

          <div aria-live="polite" className="mt-4 min-h-11 text-sm">
            {hasMeasurements &&
              (suggested ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p>
                    Te recomendamos la talla <strong>{suggested}</strong>
                    {!canSelect && ', pero no está disponible en este producto'}.
                  </p>
                  {canSelect && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(suggested)
                        dialog.current?.close()
                      }}
                      className="ui-button ui-button-primary ui-button-sm"
                    >
                      Elegir {suggested}
                    </button>
                  )}
                </div>
              ) : (
                <p>Esas medidas superan nuestras tallas. Escríbenos para revisar un encargo.</p>
              ))}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-stitch-line)]">
                  <th className="py-2 pr-3 font-semibold">Talla</th>
                  {FIELDS.map(({ key, label }) => (
                    <th key={key} className="py-2 pr-3 font-semibold">
                      {label} (cm)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.size}
                    className={`border-b border-[var(--color-stitch-line)] ${row.size === suggested ? 'bg-[var(--color-panel-soft)] font-semibold' : ''}`}
                  >
                    <td className="py-2 pr-3">{row.size}</td>
                    {FIELDS.map(({ key }) => (
                      <td key={key} className="py-2 pr-3 tabular-nums">
                        {row[key] || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  )
}
