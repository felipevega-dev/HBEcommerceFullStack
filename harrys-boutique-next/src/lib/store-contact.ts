import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { getDefaultSettingsMap } from '@/lib/store-settings'
import { parseSizeGuide } from '@/lib/size-guide'
import { normalizeWhatsAppNumber } from '@/lib/whatsapp'

const PUBLIC_KEYS = [
  'store_email',
  'whatsapp_number',
  'store_address',
  'instagram_url',
  'google_maps_url',
  'size_guide',
]

function instagramHandle(url: string) {
  try {
    const name = new URL(url).pathname.split('/').filter(Boolean)[0]
    return name ? `@${name.toLowerCase()}` : null
  } catch {
    return null
  }
}

/** Contact data and size guide the owner edits in /admin/settings. Safe to show publicly. */
export const getStorePublicInfo = cache(async () => {
  let map: Record<string, string> = getDefaultSettingsMap()

  try {
    const settings = await prisma.settings.findMany({
      where: { key: { in: PUBLIC_KEYS } },
      select: { key: true, value: true },
    })
    map = { ...map, ...Object.fromEntries(settings.map(({ key, value }) => [key, value])) }
  } catch (error) {
    console.warn('[StoreContact] Using default contact settings', error)
  }

  const instagramUrl = map.instagram_url || null
  return {
    email: map.store_email || null,
    whatsapp: normalizeWhatsAppNumber(map.whatsapp_number),
    address: map.store_address || null,
    instagramUrl,
    instagramHandle: instagramUrl ? instagramHandle(instagramUrl) : null,
    mapsUrl: map.google_maps_url || null,
    sizeGuide: parseSizeGuide(map.size_guide),
  }
})

export type StorePublicInfo = Awaited<ReturnType<typeof getStorePublicInfo>>
