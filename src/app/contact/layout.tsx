import type { ReactNode } from 'react';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Contact Store & Customer Support',
  description:
    'Visit B2B MENSWEAR at 95/1, S Car St, Tenkasi, Tamil Nadu 627811 or call +91 95859 87055 (Mon–Sun, 10:00 AM – 9:30 PM). Send inquiries directly online.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
