import ProductAliasRedirectClient from './ProductAliasRedirectClient';
import { getProductStaticParams } from '@/lib/staticParams';

export function generateStaticParams() {
  return getProductStaticParams();
}

export default function ProductAliasRedirectPage() {
  return <ProductAliasRedirectClient />;
}
