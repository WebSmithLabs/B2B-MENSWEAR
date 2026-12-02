import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Returns & Refunds Policy',
  description:
    'Read B2B MENSWEAR return eligibility windows, garment condition guidelines, and refund processing timelines.',
  path: '/returns-policy',
});

export default function ReturnsPolicyLayout({ children }: { children: ReactNode }) {
  return children;
}
