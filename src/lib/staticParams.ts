import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// "output: export" requires at least one prerendered param per dynamic route.
// Emit a placeholder slug when the catalog is empty or unreachable; the
// detail page renders its "Product Not Found" state for it.
const EMPTY_PARAMS = [{ slug: '__empty__' }];

/**
 * Returns build-time slug params for static export of dynamic product routes.
 */
export async function getProductStaticParams(): Promise<Array<{ slug: string }>> {
  if (!isSupabaseConfigured() || !supabase) return EMPTY_PARAMS;

  const { data, error } = await supabase.from('products').select('slug');
  if (error) {
    console.error('Failed to fetch product slugs for static params:', error);
    return EMPTY_PARAMS;
  }

  const slugs = (data ?? []).map((product) => ({ slug: product.slug as string }));
  return slugs.length > 0 ? slugs : EMPTY_PARAMS;
}
