import ProductAliasRedirectClient from './ProductAliasRedirectClient';
import { getProductStaticParams } from '@/lib/staticParams';

export const dynamicParams = true;

export function generateStaticParams() {
  return getProductStaticParams();
}

export default function ProductAliasRedirectPage() {
  return <ProductAliasRedirectClient />;
}
