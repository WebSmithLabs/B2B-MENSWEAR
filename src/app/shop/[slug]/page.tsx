import type { Metadata } from 'next';
import ProductDetailClient from './ProductDetailClient';
import { getProductStaticParams } from '@/lib/staticParams';
import { createAnonOrUserClient } from '@/lib/server/supabaseAdmin';
import { SITE_NAME, getSiteUrl } from '@/lib/seo';

export const dynamicParams = true;
export const revalidate = 300;

export function generateStaticParams() {
  return getProductStaticParams();
}

async function fetchProductSeoRow(slug: string) {
  if (!slug || slug === '__empty__') return null;
  const client = createAnonOrUserClient();
  if (!client) return null;

  const { data, error } = await client
    .from('products')
    .select('id, name, slug, description, fabric, category, price, images, stock, rating, review_count')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) return null;
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await fetchProductSeoRow(params.slug);
  if (!product) {
    return {
      title: 'Garment Details',
      robots: { index: false, follow: false },
    };
  }

  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const description =
    String(product.description || '').trim() ||
    `${product.name} in ${product.fabric || 'premium menswear fabric'} at B2B MENSWEAR. Shop online for ₹${Number(product.price).toLocaleString('en-IN')}.`;

  return {
    title: product.name,
    description: description.slice(0, 160),
    alternates: {
      canonical: `/shop/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | ${SITE_NAME}`,
      description: description.slice(0, 160),
      url: `${getSiteUrl()}/shop/${product.slug}`,
      siteName: SITE_NAME,
      type: 'website',
      images: images.map((url: string) => ({ url, alt: product.name })),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${SITE_NAME}`,
      description: description.slice(0, 160),
      images: images.slice(0, 1),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await fetchProductSeoRow(params.slug);
  const siteUrl = getSiteUrl();
  const images = product && Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const reviewCount = Number(product?.review_count ?? 0);
  const ratingValue = Number(product?.rating ?? 0);

  const productJsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description,
        image: images,
        sku: product.id,
        category: product.category,
        material: product.fabric,
        brand: {
          '@type': 'Brand',
          name: SITE_NAME,
        },
        offers: {
          '@type': 'Offer',
          url: `${siteUrl}/shop/${product.slug}`,
          priceCurrency: 'INR',
          price: Number(product.price),
          availability:
            Number(product.stock ?? 0) > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
        ...(reviewCount > 0 && ratingValue > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(ratingValue.toFixed(1)),
                reviewCount,
              },
            }
          : {}),
      }
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      <ProductDetailClient />
    </>
  );
}
