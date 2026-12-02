import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Frequently Asked Questions',
  description:
    'Answers on sizing, fabric care, Indian courier PIN code delivery, free local store pickup in Tenkasi, payments, and returns at B2B MENSWEAR.',
  path: '/faq',
});

export default function FaqLayout({ children }: { children: ReactNode }) {
  return children;
}
