import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'About B2B MENSWEAR',
  description:
    'Learn about B2B MENSWEAR in Tenkasi, Tamil Nadu — timeless tailored silhouettes, breathable premium textiles, and transparent Indian delivery.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: ReactNode }) {
  return children;
}
