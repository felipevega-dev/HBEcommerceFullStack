import { Navbar } from '@/components/store/navbar'
import { Footer } from '@/components/store/footer'
import { CartDrawer } from '@/components/store/cart-drawer'
import { WhatsAppButton } from '@/components/store/whatsapp-button'
import { getPricingSettings } from '@/lib/commerce-settings'
import { getStorePublicInfo } from '@/lib/store-contact'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [info, pricing] = await Promise.all([getStorePublicInfo(), getPricingSettings()])

  return (
    <div className="flex min-h-svh flex-col bg-[var(--color-background)]">
      <Navbar instagramUrl={info.instagramUrl} />
      <main id="contenido" className="ui-store-main flex-grow">
        {children}
      </main>
      <Footer info={info} />
      <CartDrawer pricing={pricing} />
      {info.whatsapp && <WhatsAppButton number={info.whatsapp} />}
      <ToastContainer position="bottom-right" autoClose={3000} theme="light" />
    </div>
  )
}
