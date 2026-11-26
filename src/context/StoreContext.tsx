'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, Category, CartItem, Order, Coupon, ProductReview, Banner, UserProfile, CustomerAddress } from '@/types';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES, INITIAL_COUPONS, INITIAL_REVIEWS, INITIAL_BANNERS } from '@/data/initialData';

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

  // User & Auth
  user: UserProfile | null;
  login: (email: string, name?: string) => void;
  logout: () => void;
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
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>(INITIAL_REVIEWS);
  const [banners, setBanners] = useState<Banner[]>(INITIAL_BANNERS);
  const [user, setUser] = useState<UserProfile | null>(null);

  // UI states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const storedProducts = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'products');
      if (storedProducts) setProducts(JSON.parse(storedProducts));

      const storedCart = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'cart');
      if (storedCart) setCart(JSON.parse(storedCart));

      const storedWishlist = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'wishlist');
      if (storedWishlist) setWishlist(JSON.parse(storedWishlist));

      const storedOrders = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'orders');
      if (storedOrders) {
        setOrders(JSON.parse(storedOrders));
      } else {
        // Seed default demo order
        const demoOrder: Order = {
          id: 'ord-1001',
          orderNumber: 'B2B-89421',
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
          customer: {
            name: 'Rohit Sharma',
            email: 'rohit@example.com',
            phone: '+91 98765 43210',
          },
          shippingAddress: {
            id: 'addr-1',
            name: 'Rohit Sharma',
            phone: '+91 98765 43210',
            street: 'Flat 402, Signature Towers, High Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
            landmark: 'Near Oberoi Mall',
            isDefault: true,
            type: 'home',
          },
          items: [
            {
              productId: 'prod-1',
              name: 'Monochrome Luxury Supima T-Shirt',
              price: 1499,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=500&q=80',
              size: 'L',
              color: 'Pitch Black',
              quantity: 2,
            },
            {
              productId: 'prod-3',
              name: 'Artisan Oxford Tailored Shirt',
              price: 2499,
              image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=500&q=80',
              size: '42',
              color: 'Crisp White',
              quantity: 1,
            },
          ],
          subtotal: 5497,
          discount: 500,
          couponCode: 'FLAT500',
          shippingFee: 0,
          tax: 250,
          total: 5247,
          paymentMethod: 'razorpay',
          paymentStatus: 'paid',
          paymentId: 'pay_MOKZ9817263',
          orderStatus: 'Shipped',
          trackingNumber: 'DTDC-88492019IN',
          estimatedDelivery: 'Nov 29, 2026',
        };
        setOrders([demoOrder]);
        localStorage.setItem(LOCAL_STORAGE_PREFIX + 'orders', JSON.stringify([demoOrder]));
      }

      const storedUser = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        // Default authenticated demo user
        const demoUser: UserProfile = {
          id: 'user-demo-1',
          name: 'Rohit Sharma',
          email: 'rohit@example.com',
          phone: '+91 98765 43210',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          addresses: [
            {
              id: 'addr-1',
              name: 'Rohit Sharma',
              phone: '+91 98765 43210',
              street: 'Flat 402, Signature Towers, High Street',
              city: 'Mumbai',
              state: 'Maharashtra',
              pincode: '400001',
              landmark: 'Near Oberoi Mall',
              isDefault: true,
              type: 'home',
            },
          ],
        };
        setUser(demoUser);
        localStorage.setItem(LOCAL_STORAGE_PREFIX + 'user', JSON.stringify(demoUser));
      }

      const storedReviews = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'reviews');
      if (storedReviews) setReviews(JSON.parse(storedReviews));

      const storedCoupons = localStorage.getItem(LOCAL_STORAGE_PREFIX + 'coupons');
      if (storedCoupons) setCoupons(JSON.parse(storedCoupons));
    } catch (e) {
      console.warn('LocalStorage hydration error:', e);
    }
  }, []);

  // Sync state changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'products', JSON.stringify(products));
    } catch (e) {}
  }, [products]);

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
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'orders', JSON.stringify(orders));
    } catch (e) {}
  }, [orders]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(LOCAL_STORAGE_PREFIX + 'user', JSON.stringify(user));
      } else {
        localStorage.removeItem(LOCAL_STORAGE_PREFIX + 'user');
      }
    } catch (e) {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'reviews', JSON.stringify(reviews));
    } catch (e) {}
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PREFIX + 'coupons', JSON.stringify(coupons));
    } catch (e) {}
  }, [coupons]);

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

  // Products CRUD
  const addProduct = (newProdData: Omit<Product, 'id' | 'createdAt'>): Product => {
    const id = 'prod-' + Date.now();
    const createdProd: Product = {
      ...newProdData,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setProducts((prev) => [createdProd, ...prev]);
    showToast(`Product "${createdProd.name}" created successfully`, 'success');
    return createdProd;
  };

  const updateProduct = (id: string, updated: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );
    showToast('Product updated successfully', 'success');
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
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
    showToast(`Category "${newCat.name}" added`, 'success');
    return newCat;
  };

  const updateCategory = (id: string, updated: Partial<Category>) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
    showToast('Category updated', 'success');
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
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
    showToast(`Coupon ${coupon.code} created`, 'success');
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    if (appliedCoupon?.code === code) setAppliedCoupon(null);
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
    clearCart();
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: Order['orderStatus']) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: status } : o))
    );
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
    showToast('Banner updated', 'success');
  };

  // Auth & Profile
  const login = (email: string, name = 'Valued Customer') => {
    const existing = user?.email === email ? user : null;
    if (existing) {
      setUser(existing);
    } else {
      const newUser: UserProfile = {
        id: 'user-' + Date.now(),
        email,
        name: name || email.split('@')[0],
        phone: '+91 98765 00000',
        addresses: [],
      };
      setUser(newUser);
    }
    showToast(`Welcome back, ${name}!`, 'success');
  };

  const logout = () => {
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
        user,
        login,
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
