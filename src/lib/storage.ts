import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const PRODUCT_IMAGES_BUCKET = 'product-images';

/**
 * Uploads a file to Supabase Storage and returns its public URL.
 * Files are stored under the given folder prefix (e.g. 'products', 'banners').
 */
export async function uploadImageToStorage(
  file: File,
  folder = 'uploads'
): Promise<string> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase storage is not configured');
  }

  const ext = file.name.split('.').pop() || 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, file, { upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
