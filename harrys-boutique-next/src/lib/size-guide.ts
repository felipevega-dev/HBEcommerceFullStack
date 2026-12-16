export type SizeGuideRow = { size: string; neck: string; chest: string; back: string }

/**
 * Parses the admin size guide: one size per line as "Talla; cuello; pecho; largo" in centimetres.
 * Lines without a size and a chest measurement are ignored, as is an optional header line.
 */
export function parseSizeGuide(value: string | null | undefined): SizeGuideRow[] {
  return (value ?? '')
    .split(/\r?\n/)
    .map((line) => line.split(/[;|\t]/).map((cell) => cell.trim()))
    .filter((cells) => cells[0] && /\d/.test(cells[2] ?? ''))
    .map(([size, neck = '', chest = '', back = '']) => ({ size, neck, chest, back }))
}

function maxOf(range: string) {
  const numbers = range.replace(/,/g, '.').match(/\d+(\.\d+)?/g)
  return numbers ? Math.max(...numbers.map(Number)) : null
}

/** Smallest size that fits every measurement given, or null when none does. */
export function recommendSize(
  rows: SizeGuideRow[],
  measurements: { neck?: number; chest?: number; back?: number },
) {
  const entries = Object.entries(measurements).filter(
    (entry): entry is [keyof typeof measurements, number] => Number(entry[1]) > 0,
  )
  if (entries.length === 0) return null

  const fitting = rows
    .filter((row) =>
      entries.every(([key, value]) => {
        const max = maxOf(row[key])
        return max === null || value <= max
      }),
    )
    .sort((a, b) => (maxOf(a.chest) ?? 0) - (maxOf(b.chest) ?? 0))

  return fitting[0]?.size ?? null
}
