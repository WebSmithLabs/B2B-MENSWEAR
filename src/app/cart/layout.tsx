import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Shopping Cart',
  description: 'Review your B2B MENSWEAR shopping bag.',
  path: '/cart',
  noIndex: true,
});

export default function CartLayout({ children }: { children: ReactNode }) {
  return children;
}
