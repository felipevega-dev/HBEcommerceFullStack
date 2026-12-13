import type { Metadata } from 'next'
import { AboutPageClient } from '@/components/store/about-page-client'
import { prisma } from '@/lib/prisma'
import { ABOUT_CONTENT_SETTING_KEY, parseAboutContent } from '@/lib/about-content'

export const metadata: Metadata = {
  title: "Nosotros - Harry's Boutique",
  description:
    "Conoce la historia de Harry's Boutique, tu tienda de ropa y accesorios para mascotas.",
}

// Revalidated on a timer and on demand from the admin (see src/lib/cache.ts).
export const revalidate = 300

export default async function AboutPage() {
  let settingValue: string | undefined

  try {
    const setting = await prisma.settings.findUnique({
      where: { key: ABOUT_CONTENT_SETTING_KEY },
      select: { value: true },
    })
    settingValue = setting?.value
  } catch (error) {
    console.warn('[AboutPage] Using default about content:', error)
  }

  const content = parseAboutContent(settingValue)

  return <AboutPageClient content={content} />
}
