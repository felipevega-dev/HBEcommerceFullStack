'use client'

import { usePathname } from 'next/navigation'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

export function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.96L2 22l5.2-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.08.89.9-3-.2-.31a8.2 8.2 0 1 1 6.86 3.75Zm4.5-6.14c-.25-.12-1.46-.72-1.68-.8-.23-.08-.4-.12-.56.12-.17.25-.64.8-.78.97-.15.16-.29.18-.53.06a6.7 6.7 0 0 1-3.35-2.93c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43-.06-.12-.56-1.35-.77-1.84-.2-.49-.4-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.12.16 1.75 2.67 4.24 3.74 1.57.68 2.19.74 2.97.62.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

export function WhatsAppButton({ number }: { number: string }) {
  const pathname = usePathname() ?? ''
  if (pathname.startsWith('/checkout')) return null

  return (
    <a
      href={buildWhatsAppUrl(number, "Hola, tengo una consulta para Harry's Boutique.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      // Product pages use the bottom of the screen for the buy bar on mobile.
      className={`fixed bottom-5 right-5 z-30 h-14 w-14 place-items-center rounded-full bg-[#128c4b] text-white shadow-[var(--shadow-hover)] transition-transform hover:scale-105 ${pathname.startsWith('/product/') ? 'hidden lg:grid' : 'grid'}`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  )
}
