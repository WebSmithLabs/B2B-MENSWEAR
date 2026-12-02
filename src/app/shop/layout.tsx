import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_NAME, buildPageMetadata } from '@/lib/seo';

const base = buildPageMetadata({
  title: 'Shop Menswear Collection',
  description:
    "Browse B2B MENSWEAR's curated collection of formal shirts, T-shirts, tailored trousers, selvedge denim, jackets, and everyday essentials.",
  path: '/shop',
});

export const metadata: Metadata = {
  ...base,
  title: {
    default: 'Shop Menswear Collection',
    template: `%s | ${SITE_NAME}`,
  },
};

export default function ShopLayout({ children }: { children: ReactNode }) {
  return children;
}
