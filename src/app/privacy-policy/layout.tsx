import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'How B2B MENSWEAR collects, stores, and protects customer account, address, and order data.',
  path: '/privacy-policy',
});

export default function PrivacyPolicyLayout({ children }: { children: ReactNode }) {
  return children;
}
