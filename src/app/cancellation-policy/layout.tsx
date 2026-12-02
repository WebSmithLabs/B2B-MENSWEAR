import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Cancellation Policy',
  description:
    'Learn how and when orders can be cancelled before manual dispatch at B2B MENSWEAR.',
  path: '/cancellation-policy',
});

export default function CancellationPolicyLayout({ children }: { children: ReactNode }) {
  return children;
}
