-- ================================================================
-- MIGRATION 003: STRICT ROW LEVEL SECURITY (RLS) HARDENING
-- Removes permissive USING (true) write policies and locks down
-- customer order isolation + server-verified admin writes.
-- Uses (select auth.uid()) subquery caching across all policies.
-- ================================================================

-- Ensure RLS is enabled on every public table
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_provider_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_pincodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pincode_courier_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Remove all pre-existing policies on application tables cleanly
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'admin_users',
        'categories',
        'products',
        'orders',
        'order_items',
        'coupons',
        'reviews',
        'banners',
        'delivery_providers',
        'delivery_provider_notes',
        'delivery_pincodes',
        'pincode_courier_availability',
        'store_locations',
        'shipping_settings',
        'site_settings',
        'shipments',
        'shipment_events',
        'payment_transactions'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END;
$$;

-- Helper view/expression pattern note:
-- Active admins are verified via public.admin_users matching (select auth.uid()).
-- All server APIs using SUPABASE_SERVICE_ROLE_KEY enforce admin authorization server-side.

-- 1. ADMIN_USERS
CREATE POLICY "admin_users_self_select"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- 2. CATEGORIES (Public catalog read, admin-only write)
CREATE POLICY "categories_public_select"
  ON public.categories
  FOR SELECT
  USING (true);

CREATE POLICY "categories_admin_all"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 3. PRODUCTS (Public catalog read, admin-only write)
CREATE POLICY "products_public_select"
  ON public.products
  FOR SELECT
  USING (true);

CREATE POLICY "products_admin_all"
  ON public.products
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 4. BANNERS (Public storefront read, admin-only write)
CREATE POLICY "banners_public_select"
  ON public.banners
  FOR SELECT
  USING (true);

CREATE POLICY "banners_admin_all"
  ON public.banners
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 5. COUPONS (Public read active coupons for validation, admin-only write)
CREATE POLICY "coupons_public_select_active"
  ON public.coupons
  FOR SELECT
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "coupons_admin_all"
  ON public.coupons
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 6. REVIEWS (Public read, authenticated insert bound to own uid, owner/admin delete)
CREATE POLICY "reviews_public_select"
  ON public.reviews
  FOR SELECT
  USING (true);

CREATE POLICY "reviews_auth_insert_own"
  ON public.reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "reviews_owner_or_admin_delete"
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 7. DELIVERY PROVIDERS (Public active read; admin_notes strictly isolated in delivery_provider_notes)
CREATE POLICY "delivery_providers_public_select"
  ON public.delivery_providers
  FOR SELECT
  USING (
    is_enabled = true
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "delivery_provider_notes_admin_all"
  ON public.delivery_provider_notes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "delivery_providers_admin_all"
  ON public.delivery_providers
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 8. DELIVERY PINCODES & SERVICEABILITY (Public active read, admin write)
CREATE POLICY "delivery_pincodes_public_select"
  ON public.delivery_pincodes
  FOR SELECT
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "delivery_pincodes_admin_all"
  ON public.delivery_pincodes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "pca_public_select"
  ON public.pincode_courier_availability
  FOR SELECT
  USING (true);

CREATE POLICY "pca_admin_all"
  ON public.pincode_courier_availability
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 9. STORE LOCATIONS, SHIPPING SETTINGS & SITE SETTINGS
CREATE POLICY "store_locations_public_select"
  ON public.store_locations
  FOR SELECT
  USING (
    is_active = true
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "store_locations_admin_all"
  ON public.store_locations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "shipping_settings_public_select"
  ON public.shipping_settings
  FOR SELECT
  USING (true);

CREATE POLICY "shipping_settings_admin_all"
  ON public.shipping_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "site_settings_public_select"
  ON public.site_settings
  FOR SELECT
  USING (true);

CREATE POLICY "site_settings_admin_all"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 10. ORDERS & ORDER_ITEMS (Strict customer ownership; ZERO client inserts/updates)
CREATE POLICY "orders_customer_select_own_or_admin"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "orders_admin_update"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "order_items_customer_select_own_or_admin"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 11. SHIPMENTS & SHIPMENT EVENTS (Customer read-only own; admin manage; zero client tampering)
CREATE POLICY "shipments_customer_select_own_or_admin"
  ON public.shipments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shipments.order_id AND o.user_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "shipments_admin_all"
  ON public.shipments
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "shipment_events_customer_select_own_or_admin"
  ON public.shipment_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.shipments s
      JOIN public.orders o ON o.id = s.order_id
      WHERE s.id = shipment_events.shipment_id AND o.user_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "shipment_events_admin_insert"
  ON public.shipment_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- 12. PAYMENT TRANSACTIONS (Admin read only; writes strictly via server service_role)
CREATE POLICY "payment_transactions_admin_select"
  ON public.payment_transactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );
