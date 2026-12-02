import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Menswear Departments & Categories',
  description:
    "Explore active menswear departments at B2B MENSWEAR including shirts, T-shirts, formal wear, trousers, jeans, jackets, and accessories.",
  path: '/categories',
});

export default function CategoriesLayout({ children }: { children: ReactNode }) {
  return children;
}
