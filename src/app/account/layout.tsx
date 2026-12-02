import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'My Account',
  description: 'Manage your B2B MENSWEAR profile, orders, wishlist, and addresses.',
  path: '/account',
  noIndex: true,
});

export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
