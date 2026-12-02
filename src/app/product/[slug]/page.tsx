import type { Metadata } from 'next';
import ProductAliasRedirectClient from './ProductAliasRedirectClient';
import { getProductStaticParams } from '@/lib/staticParams';

export const dynamicParams = true;

export function generateStaticParams() {
  return getProductStaticParams();
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  return {
    alternates: {
      canonical: `/shop/${params.slug}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default function ProductAliasRedirectPage() {
  return <ProductAliasRedirectClient />;
}
