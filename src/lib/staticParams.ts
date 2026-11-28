import { INITIAL_PRODUCTS } from '@/data/initialData';

/**
 * Returns build-time slug params for static export of dynamic product routes.
 */
export function getProductStaticParams(): Array<{ slug: string }> {
  return INITIAL_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}
