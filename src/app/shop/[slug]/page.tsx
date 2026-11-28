import ProductDetailClient from './ProductDetailClient';
import { getProductStaticParams } from '@/lib/staticParams';

export function generateStaticParams() {
  return getProductStaticParams();
}

export default function ProductDetailPage() {
  return <ProductDetailClient />;
}
