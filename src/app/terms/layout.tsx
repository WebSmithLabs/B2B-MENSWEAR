import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Terms & Conditions',
  description:
    'Terms of service, pricing verification, shipping terms, and user guidelines for B2B MENSWEAR.',
  path: '/terms',
});

export default function TermsLayout({ children }: { children: ReactNode }) {
  return children;
}
