import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/store/legal-page'
import { getPricingSettings } from '@/lib/commerce-settings'
import { getDirectShippingSummary } from '@/lib/purchase-channel-content'
import { getStorePublicInfo } from '@/lib/store-contact'

export const metadata: Metadata = {
  title: "Términos y condiciones — Harry's Boutique",
  description: 'Condiciones de compra, pago, despacho, cambios y garantía de Harry’s Boutique.',
}

// Revalidated on a timer and on demand from the admin (see src/lib/cache.ts).
export const revalidate = 300

export default async function TermsPage() {
  const [pricing, info] = await Promise.all([getPricingSettings(), getStorePublicInfo()])

  const sections: LegalSection[] = [
    {
      title: 'Quiénes somos',
      paragraphs: [
        `Harry’s Boutique es una tienda de ropa y accesorios para mascotas de ${info.address ?? 'Chile'}. Estas condiciones se aplican a las compras hechas en este sitio.`,
        'Los productos con botón de Mercado Libre se compran en esa plataforma y siguen sus condiciones de pago, despacho y devolución.',
      ],
    },
    {
      title: 'Productos y precios',
      items: [
        'Los precios están en pesos chilenos. El costo de envío se muestra antes de confirmar.',
        'Los colores pueden verse algo distintos según tu pantalla.',
        'Revisa la talla antes de comprar. Si tienes dudas, pregúntanos.',
      ],
    },
    {
      title: 'Pedido y pago',
      items: [
        'Al finalizar la compra verás los medios de pago disponibles.',
        'Con transferencia, preparamos el pedido cuando recibimos el pago.',
        'Un pedido enviado por WhatsApp queda confirmado cuando te respondemos y acordamos el pago y la entrega.',
        'Si un producto se agota después de tu compra, te avisaremos para elegir otro o devolverte el dinero.',
      ],
    },
    {
      title: 'Despacho',
      paragraphs: [
        getDirectShippingSummary(pricing),
        'Los plazos estimados por zona están en la página de envíos y cuentan desde que el pedido está preparado.',
      ],
    },
    {
      title: 'Retracto y cambios',
      paragraphs: [
        'Puedes arrepentirte de una compra a distancia de productos estándar dentro de los 10 días siguientes a recibirla, si la prenda está sin uso.',
        'Los productos hechos a tu medida pueden tener condiciones distintas. Te las informaremos antes de confirmar el encargo.',
      ],
    },
    {
      title: 'Garantía legal',
      paragraphs: [
        'Si el producto tiene una falla, puedes pedir cambio, reparación o devolución del dinero dentro de los seis meses siguientes a recibirlo, según la ley chilena de protección al consumidor.',
        'Nada en estas condiciones limita los derechos que te da esa ley. También puedes acudir al SERNAC.',
      ],
    },
    {
      title: 'Uso seguro de las prendas',
      paragraphs: [
        'Usa las prendas con supervisión. Retíralas si aprietan, molestan o si tu mascota intenta morderlas.',
      ],
    },
  ]

  return (
    <LegalPage
      title="Términos y condiciones"
      intro="Lo que necesitas saber antes de comprar con nosotros, en palabras simples."
      updatedAt="16 de diciembre de 2026"
      sections={sections}
      contactEmail={info.email}
    />
  )
}
