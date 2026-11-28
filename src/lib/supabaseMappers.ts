import { Product, Category, Coupon, ProductReview, Banner, Order } from '@/types';

type Row = Record<string, any>;

export const productFromRow = (row: Row): Product => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description ?? '',
  details: Array.isArray(row.details) ? row.details : [],
  fabric: row.fabric ?? '',
  category: row.category ?? '',
  price: Number(row.price) || 0,
  originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
  discountPercentage: row.discount_percentage ?? 0,
  isNew: row.is_new ?? false,
  isBestSeller: row.is_best_seller ?? false,
  isFeatured: row.is_featured ?? false,
  images: Array.isArray(row.images) ? row.images : [],
  sizes: Array.isArray(row.sizes) ? row.sizes : [],
  colors: Array.isArray(row.colors) ? row.colors : [],
  stock: row.stock ?? 0,
  rating: Number(row.rating) || 5,
  reviewCount: row.review_count ?? 0,
  createdAt: row.created_at ? String(row.created_at).split('T')[0] : '',
});

export const productToRow = (p: Partial<Product> & { id?: string }): Row => {
  const row: Row = {};
  if (p.id !== undefined) row.id = p.id;
  if (p.name !== undefined) row.name = p.name;
  if (p.slug !== undefined) row.slug = p.slug;
  if (p.description !== undefined) row.description = p.description;
  if (p.details !== undefined) row.details = p.details;
  if (p.fabric !== undefined) row.fabric = p.fabric;
  if (p.category !== undefined) row.category = p.category;
  if (p.price !== undefined) row.price = p.price;
  if (p.originalPrice !== undefined) row.original_price = p.originalPrice;
  if (p.discountPercentage !== undefined) row.discount_percentage = p.discountPercentage;
  if (p.isNew !== undefined) row.is_new = p.isNew;
  if (p.isBestSeller !== undefined) row.is_best_seller = p.isBestSeller;
  if (p.isFeatured !== undefined) row.is_featured = p.isFeatured;
  if (p.images !== undefined) row.images = p.images;
  if (p.sizes !== undefined) row.sizes = p.sizes;
  if (p.colors !== undefined) row.colors = p.colors;
  if (p.stock !== undefined) row.stock = p.stock;
  if (p.rating !== undefined) row.rating = p.rating;
  if (p.reviewCount !== undefined) row.review_count = p.reviewCount;
  return row;
};

export const categoryFromRow = (row: Row): Category => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description ?? '',
  image: row.image ?? '',
  itemCount: row.item_count ?? 0,
  featured: row.featured ?? false,
});

export const categoryToRow = (c: Partial<Category> & { id?: string }): Row => {
  const row: Row = {};
  if (c.id !== undefined) row.id = c.id;
  if (c.name !== undefined) row.name = c.name;
  if (c.slug !== undefined) row.slug = c.slug;
  if (c.description !== undefined) row.description = c.description;
  if (c.image !== undefined) row.image = c.image;
  if (c.itemCount !== undefined) row.item_count = c.itemCount;
  if (c.featured !== undefined) row.featured = c.featured;
  return row;
};

export const couponFromRow = (row: Row): Coupon => ({
  code: row.code,
  discountType: row.discount_type,
  discountValue: Number(row.discount_value),
  minSpend: Number(row.min_spend) || 0,
  description: row.description ?? '',
  expiryDate: row.expiry_date ?? '',
  isActive: row.is_active ?? true,
});

export const couponToRow = (c: Coupon): Row => ({
  code: c.code,
  discount_type: c.discountType,
  discount_value: c.discountValue,
  min_spend: c.minSpend,
  description: c.description,
  expiry_date: c.expiryDate,
  is_active: c.isActive,
});

export const reviewFromRow = (row: Row): ProductReview => ({
  id: row.id,
  productId: row.product_id,
  userName: row.user_name,
  rating: row.rating,
  title: row.title ?? '',
  comment: row.comment ?? '',
  verifiedPurchase: row.verified_purchase ?? true,
  createdAt: row.created_at ? String(row.created_at).split('T')[0] : '',
});

export const reviewToRow = (r: Omit<ProductReview, 'id' | 'createdAt'> & { id?: string }): Row => ({
  ...(r.id ? { id: r.id } : {}),
  product_id: r.productId,
  user_name: r.userName,
  rating: r.rating,
  title: r.title,
  comment: r.comment,
  verified_purchase: r.verifiedPurchase,
});

export const bannerFromRow = (row: Row): Banner => ({
  id: row.id,
  title: row.title ?? '',
  subtitle: row.subtitle ?? '',
  ctaText: row.cta_text ?? '',
  ctaLink: row.cta_link ?? '',
  image: row.image ?? '',
  badge: row.badge ?? undefined,
  isActive: row.is_active ?? true,
});

export const bannerToRow = (b: Partial<Banner> & { id?: string }): Row => {
  const row: Row = {};
  if (b.id !== undefined) row.id = b.id;
  if (b.title !== undefined) row.title = b.title;
  if (b.subtitle !== undefined) row.subtitle = b.subtitle;
  if (b.ctaText !== undefined) row.cta_text = b.ctaText;
  if (b.ctaLink !== undefined) row.cta_link = b.ctaLink;
  if (b.image !== undefined) row.image = b.image;
  if (b.badge !== undefined) row.badge = b.badge;
  if (b.isActive !== undefined) row.is_active = b.isActive;
  return row;
};

export const orderFromRow = (row: Row): Order => ({
  id: row.id,
  orderNumber: row.order_number,
  createdAt: row.created_at ?? '',
  customer: row.customer ?? { name: '', email: '', phone: '' },
  shippingAddress: row.shipping_address,
  items: Array.isArray(row.items) ? row.items : [],
  subtotal: Number(row.subtotal) || 0,
  discount: Number(row.discount) || 0,
  couponCode: row.coupon_code ?? undefined,
  shippingFee: Number(row.shipping_fee) || 0,
  tax: Number(row.tax) || 0,
  total: Number(row.total) || 0,
  paymentMethod: row.payment_method ?? 'cod',
  paymentStatus: row.payment_status ?? 'pending',
  paymentId: row.payment_id ?? undefined,
  orderStatus: row.order_status ?? 'Processing',
  trackingNumber: row.tracking_number ?? '',
  estimatedDelivery: row.estimated_delivery ?? '',
});

export const orderToRow = (o: Order): Row => ({
  id: o.id,
  order_number: o.orderNumber,
  customer: o.customer,
  shipping_address: o.shippingAddress,
  items: o.items,
  subtotal: o.subtotal,
  discount: o.discount,
  coupon_code: o.couponCode ?? null,
  shipping_fee: o.shippingFee,
  tax: o.tax,
  total: o.total,
  payment_method: o.paymentMethod,
  payment_status: o.paymentStatus,
  payment_id: o.paymentId ?? null,
  order_status: o.orderStatus,
  tracking_number: o.trackingNumber,
  estimated_delivery: o.estimatedDelivery,
  created_at: o.createdAt,
});
