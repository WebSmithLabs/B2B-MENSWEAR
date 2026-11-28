'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, Category, CartItem, Order, Coupon, ProductReview, Banner, UserProfile, CustomerAddress } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  productFromRow, productToRow,
  categoryFromRow, categoryToRow,
  couponFromRow, couponToRow,
  reviewFromRow, reviewToRow,
  bannerFromRow, bannerToRow,
  orderFromRow, orderToRow,
} from '@/lib/supabaseMappers';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextType {
  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Product;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getProductBySlug: (slug: string) => Product | undefined;
  getProductById: (id: string) => Product | undefined;

  // Categories
  categories: Category[];
  addCategory: (category: Omit<Category, 'id'>) => Category;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => void;

  // Cart
  cart: CartItem[];
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Coupons
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  addCoupon: (coupon: Coupon) => void;
  deleteCoupon: (code: string) => void;

  // Orders
  orders: Order[];
  createOrder: (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'trackingNumber' | 'estimatedDelivery'>) => Order;
  updateOrderStatus: (orderId: string, status: Order['orderStatus']) => void;
  getOrderById: (orderId: string) => Order | undefined;

  // Reviews
  reviews: ProductReview[];
  addReview: (review: Omit<ProductReview, 'id' | 'createdAt'>) => void;
  getProductReviews: (productId: string) => ProductReview[];

  // Banners
  banners: Banner[];
  updateBanner: (id: string, banner: Partial<Banner>) => void;
  addBanner: (banner: Omit<Banner, 'id'>) => Banner;
  deleteBanner: (id: string) => void;

  // User & Auth (Supabase Auth)
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (email: string, password: string, name: string, phone?: string) => Promise<{ success: boolean; message: string }>;
  loginWithOAuth: (provider: 'google') => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => void;
  addAddress: (address: Omit<CustomerAddress, 'id'>) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Quick View
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // Search & Navigation
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // UI Toasts
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;

  // Helper
  formatPrice: (amount: number) => string;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const LOCAL_STORAGE_PREFIX = 'b2b_mens_wear_';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);

  // UI states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Toast notifier
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load all remote data from Supabase on mount
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured() || !client) return;

    const loadRemoteData = async () => {
      const [productsRes, categoriesRes, couponsRes, reviewsRes, bannersRes, ordersRes] =
        await Promise.all([
          client.from('products').select('*').order('created_at', { ascending: false }),
          client.from('categories').select('*'),
          client.from('coupons').select('*'),
          client.from('reviews').select('*').order('created_at', { ascending: false }),
          client.from('banners').select('*'),
          client.from('orders').select('*').order('created_at', { ascending: false }),
        ]);

      if (productsRes.error) console.error('Failed to load products:', productsRes.error);
      else setProducts((productsRes.data ?? []).map(productFromRow));

      if (categoriesRes.error) console.error('Failed to load categories:', categoriesRes.error);
      else setCategories((categoriesRes.data ?? []).map(categoryFromRow));

      if (couponsRes.error) console.error('Failed to load coupons:', couponsRes.error);
      else setCoupons((couponsRes.data ?? []).map(couponFromRow));

      if (reviewsRes.error) console.error('Failed to load reviews:', reviewsRes.error);
      else setReviews((reviewsRes.data ?? []).map(reviewFromRow));

      if (bannersRes.error) console.error('Failed to load banners:', bannersRes.error);
      else setBanners((bannersRes.data ?? []).map(bannerFromRow));

      if (ordersRes.error) console.error('Failed to load orders:', ordersRes.error);
      else setOrders((ordersRes.data ?? []).map(orderFromRow));
    };

    loadRemoteData();
  }, []);

  // Hydrate client-only state from localStorage on mount
  useEffect(() => {
    try {
      const storedCart = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'cart');
      if (storedCart) setCart(JSON.parse(storedCart));

      const storedWishlist = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'wishlist');
      if (storedWishlist) setWishlist(JSON.parse(storedWishlist));
    } catch (e) {
      console.warn('LocalStorage hydration error:', e);
    }
  }, []);

  // Supabase Auth: restore session and keep `user` in sync
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    const applyAuthUser = (authUser: any) => {
      if (!authUser) {
        setUser(null);
        return;
      }
      let stored: any = null;
      try {
        stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_PREFIX + 'profile_' + authUser.id) || 'null');
      } catch (e) {}
      setUser({
        id: authUser.id,
        email: authUser.email || '',
        name:
          stored?.name ||
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          (authUser.email ? authUser.email.split('@')[0] : 'Customer'),
        phone: stored?.phone || authUser.user_metadata?.phone || '',
        avatar: authUser.user_metadata?.avatar_url || stored?.avatar,
        addresses: Array.isArray(stored?.addresses) ? stored.addresses : [],
      });
    };

    supabase.auth.getSession().then(({ data }) => applyAuthUser(data.session?.user ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      applyAuthUser(session?.user ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  // Sync client-only state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'cart', JSON.stringify(cart));
    } catch (e) {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'wishlist', JSON.stringify(wishlist));
    } catch (e) {}
  }, [wishlist]);

  useEffect(() => {
    try {
      if (user) {
        // Persist profile extras (name/phone/addresses) per Supabase auth user
        localStorage.setItem(
          LOCAL_STORAGE_PREFIX + 'profile_' + user.id,
          JSON.stringify({
            name: user.name,
            phone: user.phone,
            avatar: user.avatar,
            addresses: user.addresses,
          })
        );
      }
    } catch (e) {}
  }, [user]);

  // Products CRUD
  const addProduct = (newProdData: Omit<Product, 'id' | 'createdAt'>): Product => {
    const id = 'prod-' + Date.now();
    const createdProd: Product = {
      ...newProdData,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setProducts((prev) => [createdProd, ...prev]);

    if (supabase) {
      supabase
        .from('products')
        .insert({
          ...productToRow(createdProd),
          created_at: new Date().toISOString(),
        })
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save product:', error);
            showToast('Failed to save product to database', 'error');
          }
        });
    }

    showToast(`Product "${createdProd.name}" created successfully`, 'success');
    return createdProd;
  };

  const updateProduct = (id: string, updated: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );

    if (supabase) {
      supabase
        .from('products')
        .update(productToRow(updated))
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to update product:', error);
            showToast('Failed to update product in database', 'error');
          }
        });
    }

    showToast('Product updated successfully', 'success');
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));

    if (supabase) {
      supabase
        .from('products')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to delete product:', error);
            showToast('Failed to delete product from database', 'error');
          }
        });
    }

    showToast('Product removed', 'info');
  };

  const getProductBySlug = (slug: string) => {
    return products.find((p) => p.slug === slug || p.id === slug);
  };

  const getProductById = (id: string) => {
    return products.find((p) => p.id === id);
  };

  // Categories CRUD
  const addCategory = (categoryData: Omit<Category, 'id'>): Category => {
    const id = 'cat-' + Date.now();
    const newCat = { ...categoryData, id };
    setCategories((prev) => [...prev, newCat]);

    if (supabase) {
      supabase
        .from('categories')
        .insert({ ...categoryToRow(newCat), created_at: new Date().toISOString() })
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save category:', error);
            showToast('Failed to save category to database', 'error');
          }
        });
    }

    showToast(`Category "${newCat.name}" added`, 'success');
    return newCat;
  };

  const updateCategory = (id: string, updated: Partial<Category>) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );

    if (supabase) {
      supabase
        .from('categories')
        .update(categoryToRow(updated))
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to update category:', error);
            showToast('Failed to update category in database', 'error');
          }
        });
    }

    showToast('Category updated', 'success');
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));

    if (supabase) {
      supabase
        .from('categories')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to delete category:', error);
            showToast('Failed to delete category from database', 'error');
          }
        });
    }

    showToast('Category removed', 'info');
  };

  // Cart operations
  const addToCart = (product: Product, size: string, color: string, quantity = 1) => {
    const cartItemId = `${product.id}_${size}_${color}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === cartItemId);
      if (existing) {
        const newQty = Math.min(existing.quantity + quantity, product.stock);
        return prev.map((item) =>
          item.id === cartItemId ? { ...item, quantity: newQty } : item
        );
      }
      const newItem: CartItem = {
        id: cartItemId,
        productId: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.images[0],
        size,
        color,
        quantity,
        maxStock: product.stock,
      };
      return [...prev, newItem];
    });
    showToast(`Added "${product.name}" (${size}) to cart`, 'success');
  };

  const updateCartQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === cartItemId
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
    showToast('Item removed from cart', 'info');
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  // Cart calculations
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      discount = Math.round((subtotal * appliedCoupon.discountValue) / 100);
    } else {
      discount = appliedCoupon.discountValue;
    }
  }

  // Free shipping over 1999, else 149 (unless coupon FREESHIP applied)
  const shippingFee =
    subtotal === 0
      ? 0
      : subtotal >= 1999 || appliedCoupon?.code === 'FREESHIP'
      ? 0
      : 149;

  // Estimated tax (GST ~5% on clothing included or computed)
  const tax = Math.round((subtotal - discount) * 0.05);
  const total = Math.max(0, subtotal - discount + shippingFee);

  // Wishlist operations
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Removed from wishlist', 'info');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Saved to your wishlist', 'success');
        return [...prev, productId];
      }
    });
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // Coupon operations
  const applyCoupon = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === cleanCode && c.isActive);
    if (!found) {
      return { success: false, message: 'Invalid or expired coupon code' };
    }
    if (subtotal < found.minSpend) {
      return {
        success: false,
        message: `Minimum spend of ₹${found.minSpend} required for this coupon`,
      };
    }
    setAppliedCoupon(found);
    showToast(`Coupon "${found.code}" applied!`, 'success');
    return { success: true, message: `Applied: ${found.description}` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast('Coupon removed', 'info');
  };

  const addCoupon = (coupon: Coupon) => {
    setCoupons((prev) => [...prev.filter((c) => c.code !== coupon.code), coupon]);

    if (supabase) {
      supabase
        .from('coupons')
        .upsert(couponToRow(coupon))
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save coupon:', error);
            showToast('Failed to save coupon to database', 'error');
          }
        });
    }

    showToast(`Coupon ${coupon.code} created`, 'success');
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    if (appliedCoupon?.code === code) setAppliedCoupon(null);

    if (supabase) {
      supabase
        .from('coupons')
        .delete()
        .eq('code', code)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to delete coupon:', error);
            showToast('Failed to delete coupon from database', 'error');
          }
        });
    }

    showToast('Coupon deleted', 'info');
  };

  // Orders
  const createOrder = (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'trackingNumber' | 'estimatedDelivery'>): Order => {
    const id = 'ord-' + Date.now();
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const orderNumber = `B2B-${randomDigits}`;
    const trackingNumber = `DTDC-${Math.floor(10000000 + Math.random() * 90000000)}IN`;

    const newOrder: Order = {
      ...orderData,
      id,
      orderNumber,
      createdAt: new Date().toISOString(),
      trackingNumber,
      estimatedDelivery: new Date(Date.now() + 86400000 * 4).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (supabase) {
      supabase
        .from('orders')
        .insert(orderToRow(newOrder))
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save order:', error);
            showToast('Failed to save order to database', 'error');
          }
        });
    }

    clearCart();
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: Order['orderStatus']) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: status } : o))
    );

    if (supabase) {
      supabase
        .from('orders')
        .update({ order_status: status })
        .eq('id', orderId)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to update order status:', error);
            showToast('Failed to update order in database', 'error');
          }
        });
    }

    showToast(`Order status updated to ${status}`, 'success');
  };

  const getOrderById = (orderId: string) => {
    return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  };

  // Reviews
  const addReview = (reviewData: Omit<ProductReview, 'id' | 'createdAt'>) => {
    const id = 'rev-' + Date.now();
    const newRev: ProductReview = {
      ...reviewData,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setReviews((prev) => [newRev, ...prev]);

    if (supabase) {
      supabase
        .from('reviews')
        .insert(reviewToRow(newRev))
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save review:', error);
            showToast('Failed to save review to database', 'error');
          }
        });
    }

    // Recalculate product rating
    const prodReviews = [...reviews.filter((r) => r.productId === reviewData.productId), newRev];
    const avg = prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length;
    updateProduct(reviewData.productId, {
      rating: parseFloat(avg.toFixed(1)),
      reviewCount: prodReviews.length,
    });

    showToast('Thank you for your review!', 'success');
  };

  const getProductReviews = (productId: string) => {
    return reviews.filter((r) => r.productId === productId);
  };

  // Banners
  const updateBanner = (id: string, bannerData: Partial<Banner>) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...bannerData } : b))
    );

    if (supabase) {
      supabase
        .from('banners')
        .update(bannerToRow(bannerData))
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to update banner:', error);
            showToast('Failed to update banner in database', 'error');
          }
        });
    }

    showToast('Banner updated', 'success');
  };

  const addBanner = (bannerData: Omit<Banner, 'id'>): Banner => {
    const id = 'banner-' + Date.now();
    const newBanner = { ...bannerData, id };
    setBanners((prev) => [...prev, newBanner]);

    if (supabase) {
      supabase
        .from('banners')
        .insert({ ...bannerToRow(newBanner), created_at: new Date().toISOString() })
        .then(({ error }) => {
          if (error) {
            console.error('Failed to save banner:', error);
            showToast('Failed to save banner to database', 'error');
          }
        });
    }

    showToast('Banner added', 'success');
    return newBanner;
  };

  const deleteBanner = (id: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== id));

    if (supabase) {
      supabase
        .from('banners')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Failed to delete banner:', error);
            showToast('Failed to delete banner from database', 'error');
          }
        });
    }

    showToast('Banner removed', 'info');
  };

  // Auth & Profile (Supabase Auth)
  const login = async (email: string, password: string): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, message: 'Authentication is not configured' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { success: false, message: error.message };
    return { success: true, message: 'Signed in successfully' };
  };

  const register = async (
    email: string,
    password: string,
    name: string,
    phone?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, message: 'Authentication is not configured' };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name, phone: phone || '' },
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin + '/account' : undefined,
      },
    });
    if (error) return { success: false, message: error.message };
    if (!data.session) {
      return { success: true, message: 'Account created — please check your email to confirm, then sign in.' };
    }
    return { success: true, message: 'Account created successfully' };
  };

  const loginWithOAuth = async (
    provider: 'google'
  ): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, message: 'Authentication is not configured' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: typeof window !== 'undefined' ? window.location.origin + '/account' : undefined,
      },
    });
    if (error) return { success: false, message: error.message };
    return { success: true, message: 'Redirecting to provider...' };
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    showToast('Logged out successfully', 'info');
  };

  const updateProfile = (profileData: Partial<UserProfile>) => {
    if (!user) return;
    setUser({ ...user, ...profileData });
    showToast('Profile updated', 'success');
  };

  const addAddress = (addrData: Omit<CustomerAddress, 'id'>) => {
    if (!user) return;
    const id = 'addr-' + Date.now();
    const newAddr = { ...addrData, id };
    const updated = [...user.addresses, newAddr];
    setUser({ ...user, addresses: updated });
    showToast('Address saved', 'success');
  };

  const removeAddress = (id: string) => {
    if (!user) return;
    setUser({
      ...user,
      addresses: user.addresses.filter((a) => a.id !== id),
    });
    showToast('Address deleted', 'info');
  };

  const setDefaultAddress = (id: string) => {
    if (!user) return;
    setUser({
      ...user,
      addresses: user.addresses.map((a) => ({
        ...a,
        isDefault: a.id === id,
      })),
    });
    showToast('Default address updated', 'success');
  };

  // Helper
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        getProductBySlug,
        getProductById,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
        discount,
        shippingFee,
        tax,
        total,
        isCartOpen,
        setIsCartOpen,
        wishlist,
        toggleWishlist,
        isInWishlist,
        coupons,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        addCoupon,
        deleteCoupon,
        orders,
        createOrder,
        updateOrderStatus,
        getOrderById,
        reviews,
        addReview,
        getProductReviews,
        banners,
        updateBanner,
        addBanner,
        deleteBanner,
        user,
        login,
        register,
        loginWithOAuth,
        logout,
        updateProfile,
        addAddress,
        removeAddress,
        setDefaultAddress,
        quickViewProduct,
        setQuickViewProduct,
        isSearchOpen,
        setIsSearchOpen,
        searchQuery,
        setSearchQuery,
        toasts,
        showToast,
        removeToast,
        formatPrice,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
