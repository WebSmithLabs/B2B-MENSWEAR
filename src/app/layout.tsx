import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { QuickViewModal } from '@/components/product/QuickViewModal';
import { SearchModal } from '@/components/search/SearchModal';
import { ToastContainer } from '@/components/ui/ToastContainer';

export const metadata: Metadata = {
  title: 'B2B MENS WEAR | Modern Luxury Men\'s Fashion & Clothing',
  description: 'Discover your perfect look with B2B Mens Wear. Mastercrafted men\'s fashion, Italian-cut blazers, Supima t-shirts, selvedge denim, luxury shirts, and genuine leather outerwear.',
  keywords: 'mens fashion, luxury menswear, B2B mens wear, formal suits, casual wear, leather jackets, selvedge denim, online shopping India',
  openGraph: {
    title: 'B2B MENS WEAR | Style That Defines You',
    description: 'Modern luxury men\'s clothing brand with premium fabrics, tailoring, and all-India express delivery.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-brand-black antialiased selection:bg-brand-red selection:text-white">
        <StoreProvider>
          <Navbar />
          <main className="flex-grow min-w-0 w-full">
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <QuickViewModal />
          <SearchModal />
          <ToastContainer />
        </StoreProvider>
      </body>
    </html>
  );
}
