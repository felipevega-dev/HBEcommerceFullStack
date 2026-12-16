import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/store/legal-page'
import { getStorePublicInfo } from '@/lib/store-contact'

export const metadata: Metadata = {
  title: "Política de privacidad — Harry's Boutique",
  description:
    'Qué datos usa Harry’s Boutique, para qué los usa y cómo puedes pedir su eliminación.',
}

// Revalidated on a timer and on demand from the admin (see src/lib/cache.ts).
export const revalidate = 300

const usesAnalytics = Boolean(process.env.NEXT_PUBLIC_GA_ID)

const sections: LegalSection[] = [
  {
    title: 'Qué datos usamos',
    items: [
      'Para un pedido: nombre, correo, teléfono, dirección y productos comprados.',
      'Si creas una cuenta: nombre, correo, contraseña cifrada, direcciones guardadas y favoritos.',
      'Si entras con Google: el nombre y el correo de tu cuenta. No recibimos tu contraseña.',
      'Si nos escribes: los datos y el mensaje que nos envías.',
    ],
  },
  {
    title: 'Para qué los usamos',
    items: [
      'Preparar, cobrar y despachar tu pedido.',
      'Responder consultas, cambios y garantías.',
      'Mantener tu cuenta y proteger el sitio de usos indebidos.',
    ],
    paragraphs: ['No vendemos tus datos.'],
  },
  {
    title: 'Con quién los compartimos',
    paragraphs: [
      'Solo con los servicios que necesitamos para operar: alojamiento del sitio y base de datos, envío de correos, medios de pago y empresas de despacho. Algunos guardan información fuera de Chile.',
      'Si pagas con Mercado Pago, los datos de tu tarjeta los recibe esa empresa. Nosotros no los vemos ni los guardamos.',
    ],
  },
  {
    title: 'Cookies y datos en tu navegador',
    paragraphs: [
      'Usamos cookies para mantener tu sesión iniciada. El carrito y los datos del formulario de compra se guardan en tu navegador para que no los pierdas.',
      ...(usesAnalytics
        ? [
            'También usamos Google Analytics, que instala cookies para medir las visitas. Puedes bloquearlas en tu navegador y seguir comprando.',
          ]
        : []),
    ],
  },
  {
    title: 'Cuánto tiempo los guardamos',
    paragraphs: [
      'Guardamos los datos de los pedidos mientras los necesitemos para garantías y obligaciones legales. Los de tu cuenta, hasta que pidas eliminarla.',
    ],
  },
  {
    title: 'Tus derechos',
    paragraphs: [
      'Puedes pedirnos una copia de tus datos, corregirlos, eliminarlos u oponerte a su uso. Escríbenos desde el correo de tu cuenta o pedido para confirmar que eres tú.',
    ],
  },
]

export default async function PrivacyPage() {
  const info = await getStorePublicInfo()

  return (
    <LegalPage
      title="Política de privacidad"
      intro="Pedimos solo los datos necesarios para venderte y atenderte bien."
      updatedAt="16 de diciembre de 2026"
      sections={sections}
      contactEmail={info.email}
    />
  )
}
