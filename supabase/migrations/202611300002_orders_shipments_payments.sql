-- ================================================================
-- MIGRATION 002: ORDERS NORMALIZATION, SHIPMENTS, PAYMENTS & RPCS
-- Non-destructive alterations + normalized order items, shipments,
-- shipment history events, payment transactions, and atomic RPCs.
-- ================================================================

-- 1. EXTEND EXISTING ORDERS TABLE SAFELY
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_method_code TEXT NOT NULL DEFAULT 'st_courier',
  ADD COLUMN IF NOT EXISTS delivery_method_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delivery_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS shipping_pincode TEXT,
  ADD COLUMN IF NOT EXISTS pickup_store_id UUID REFERENCES public.store_locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pickup_distance_km NUMERIC(8, 3),
  ADD COLUMN IF NOT EXISTS payment_provider TEXT,
  ADD COLUMN IF NOT EXISTS gateway_order_id TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- Replace order_status check constraint safely if present, supporting expanded workflow
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_order_status_check CHECK (
    order_status IN (
      'Pending Payment',
      'Confirmed',
      'Processing',
      'Ready for Pickup',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Returned'
    )
  );

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'refunded')
  );

CREATE INDEX IF NOT EXISTS orders_user_id_idx ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS orders_pickup_store_id_idx ON public.orders (pickup_store_id);
CREATE INDEX IF NOT EXISTS orders_gateway_order_id_idx ON public.orders (gateway_order_id);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON public.orders (created_at DESC);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- 2. REVIEWS: ADD USER_ID & RATING AGGREGATION TRIGGER
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS reviews_product_id_idx ON public.reviews (product_id);
CREATE INDEX IF NOT EXISTS reviews_user_id_idx ON public.reviews (user_id);

CREATE OR REPLACE FUNCTION private.sync_product_review_metrics()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_product_id TEXT;
BEGIN
  v_product_id := COALESCE(NEW.product_id, OLD.product_id);
  IF v_product_id IS NOT NULL THEN
    UPDATE public.products p
    SET
      rating = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM public.reviews r WHERE r.product_id = v_product_id), 5.0),
      review_count = COALESCE((SELECT COUNT(*)::integer FROM public.reviews r WHERE r.product_id = v_product_id), 0)
    WHERE p.id = v_product_id;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_product_review_metrics() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_reviews_sync_metrics ON public.reviews;
CREATE TRIGGER trg_reviews_sync_metrics
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_product_review_metrics();

-- 3. NORMALIZED ORDER ITEMS TABLE (Preserves historical snapshots)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON public.order_items (product_id);

-- 4. SHIPMENTS TABLE (Manual courier booking metadata managed by admin)
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES public.delivery_providers(id) ON DELETE SET NULL,
  provider_code TEXT CHECK (
    provider_code IS NULL OR provider_code IN ('st_courier', 'professional_courier', 'india_post', 'local_pickup')
  ),
  provider_name TEXT NOT NULL DEFAULT '',
  tracking_number TEXT NOT NULL DEFAULT '',
  tracking_url TEXT NOT NULL DEFAULT '',
  shipment_status TEXT NOT NULL DEFAULT 'Not Booked' CHECK (
    shipment_status IN (
      'Not Booked',
      'Booked',
      'Shipped',
      'In Transit',
      'Out for Delivery',
      'Delivered',
      'Delivery Failed',
      'Returned to Origin'
    )
  ),
  booking_date DATE,
  courier_notes TEXT NOT NULL DEFAULT '',
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS shipments_provider_id_idx ON public.shipments (provider_id);
CREATE INDEX IF NOT EXISTS shipments_tracking_number_idx ON public.shipments (tracking_number);

DROP TRIGGER IF EXISTS trg_shipments_updated_at ON public.shipments;
CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- 5. SHIPMENT EVENTS TABLE (Retained immutable tracking timeline)
CREATE TABLE IF NOT EXISTS public.shipment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS shipment_events_shipment_created_idx
  ON public.shipment_events (shipment_id, created_at DESC);

-- 6. PAYMENT TRANSACTIONS (Gateway & webhook idempotency ledger)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'cashfree')),
  provider_order_id TEXT,
  provider_payment_id TEXT,
  webhook_event_id TEXT,
  event_type TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL,
  payload_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS payment_transactions_order_id_idx
  ON public.payment_transactions (order_id);

CREATE INDEX IF NOT EXISTS payment_transactions_provider_order_idx
  ON public.payment_transactions (provider, provider_order_id);

CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_webhook_unique_idx
  ON public.payment_transactions (provider, webhook_event_id)
  WHERE webhook_event_id IS NOT NULL;

-- 7. ATOMIC TRANSACTIONAL ORDER CREATION RPC (Server service_role only)
CREATE OR REPLACE FUNCTION public.create_verified_order(
  p_order_id TEXT,
  p_order_number TEXT,
  p_user_id UUID,
  p_customer JSONB,
  p_shipping_address JSONB,
  p_items JSONB,
  p_subtotal NUMERIC,
  p_discount NUMERIC,
  p_coupon_code TEXT,
  p_shipping_fee NUMERIC,
  p_tax NUMERIC,
  p_total NUMERIC,
  p_delivery_method_code TEXT,
  p_delivery_method_name TEXT,
  p_delivery_snapshot JSONB,
  p_shipping_pincode TEXT,
  p_pickup_store_id UUID,
  p_pickup_distance_km NUMERIC,
  p_payment_method TEXT,
  p_payment_provider TEXT,
  p_payment_status TEXT,
  p_order_status TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item JSONB;
  v_product RECORD;
  v_qty INTEGER;
  v_shipment_id UUID;
  v_provider_id UUID;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Lock products in deterministic sorted ID order to avoid deadlocks
  FOR v_item IN
    SELECT value
    FROM jsonb_array_elements(p_items) AS value
    ORDER BY (value->>'productId') ASC
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_item->>'productId';
    END IF;

    SELECT id, name, stock INTO v_product
    FROM public.products
    WHERE id = (v_item->>'productId')
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_item->>'productId';
    END IF;

    IF COALESCE(v_product.stock, 0) < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for product % (available: %, requested: %)', v_product.name, COALESCE(v_product.stock, 0), v_qty;
    END IF;

    UPDATE public.products
    SET stock = stock - v_qty
    WHERE id = v_product.id;
  END LOOP;

  INSERT INTO public.orders (
    id,
    order_number,
    user_id,
    customer,
    shipping_address,
    items,
    subtotal,
    discount,
    coupon_code,
    shipping_fee,
    tax,
    total,
    delivery_method_code,
    delivery_method_name,
    delivery_snapshot,
    shipping_pincode,
    pickup_store_id,
    pickup_distance_km,
    payment_method,
    payment_provider,
    payment_status,
    order_status,
    tracking_number,
    estimated_delivery
  )
  VALUES (
    p_order_id,
    p_order_number,
    p_user_id,
    p_customer,
    p_shipping_address,
    p_items,
    p_subtotal,
    p_discount,
    p_coupon_code,
    p_shipping_fee,
    p_tax,
    p_total,
    p_delivery_method_code,
    p_delivery_method_name,
    COALESCE(p_delivery_snapshot, '{}'::jsonb),
    p_shipping_pincode,
    p_pickup_store_id,
    p_pickup_distance_km,
    p_payment_method,
    p_payment_provider,
    p_payment_status,
    p_order_status,
    NULL,
    COALESCE(p_delivery_snapshot->>'estimated_days', 'Pending dispatch')
  );

  INSERT INTO public.order_items (
    order_id,
    product_id,
    product_name,
    product_image,
    size,
    color,
    quantity,
    unit_price,
    line_total
  )
  SELECT
    p_order_id,
    elem->>'productId',
    elem->>'name',
    COALESCE(elem->>'image', ''),
    COALESCE(elem->>'size', 'Standard'),
    COALESCE(elem->>'color', 'Standard'),
    (elem->>'quantity')::integer,
    (elem->>'price')::numeric(10, 2),
    ((elem->>'price')::numeric(10, 2) * (elem->>'quantity')::integer)::numeric(10, 2)
  FROM jsonb_array_elements(p_items) AS elem;

  SELECT dp.id INTO v_provider_id
  FROM public.delivery_providers dp
  WHERE dp.code = p_delivery_method_code
  LIMIT 1;

  INSERT INTO public.shipments (
    order_id,
    provider_id,
    provider_code,
    provider_name,
    shipment_status
  )
  VALUES (
    p_order_id,
    v_provider_id,
    CASE
      WHEN p_delivery_method_code IN ('st_courier', 'professional_courier', 'india_post', 'local_pickup')
        THEN p_delivery_method_code
      ELSE NULL
    END,
    p_delivery_method_name,
    'Not Booked'
  )
  RETURNING id INTO v_shipment_id;

  INSERT INTO public.shipment_events (
    shipment_id,
    status,
    description
  )
  VALUES (
    v_shipment_id,
    'Order Placed',
    CASE
      WHEN p_delivery_method_code = 'local_pickup'
        THEN 'Order placed for Local Store Pickup. Awaiting store confirmation.'
      ELSE 'Order placed for manual courier booking via ' || p_delivery_method_name || '.'
    END
  );

  RETURN p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_verified_order(
  TEXT, TEXT, UUID, JSONB, JSONB, JSONB, NUMERIC, NUMERIC, TEXT, NUMERIC, NUMERIC, NUMERIC,
  TEXT, TEXT, JSONB, TEXT, UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_verified_order(
  TEXT, TEXT, UUID, JSONB, JSONB, JSONB, NUMERIC, NUMERIC, TEXT, NUMERIC, NUMERIC, NUMERIC,
  TEXT, TEXT, JSONB, TEXT, UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT
) TO service_role;

-- 8. ATOMIC TRANSACTIONAL ADMIN SHIPMENT UPDATE / MARK AS SHIPPED RPC
CREATE OR REPLACE FUNCTION public.update_order_shipment_atomic(
  p_order_id TEXT,
  p_provider_code TEXT,
  p_tracking_number TEXT,
  p_tracking_url TEXT,
  p_shipment_status TEXT,
  p_booking_date DATE,
  p_courier_notes TEXT,
  p_event_description TEXT,
  p_order_status TEXT,
  p_admin_user_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider_id UUID := NULL;
  v_provider_display_name TEXT := NULL;
  v_shipment_id UUID;
BEGIN
  IF p_provider_code IS NOT NULL AND p_provider_code <> 'local_pickup' THEN
    SELECT id, display_name INTO v_provider_id, v_provider_display_name
    FROM public.delivery_providers
    WHERE code = p_provider_code
    LIMIT 1;
  END IF;

  INSERT INTO public.shipments (
    order_id,
    provider_id,
    provider_code,
    provider_name,
    tracking_number,
    tracking_url,
    shipment_status,
    booking_date,
    courier_notes,
    shipped_at,
    delivered_at
  )
  VALUES (
    p_order_id,
    v_provider_id,
    p_provider_code,
    COALESCE(v_provider_display_name, CASE WHEN p_provider_code = 'local_pickup' THEN 'Local Store Pickup' ELSE COALESCE(p_provider_code, '') END),
    COALESCE(p_tracking_number, ''),
    COALESCE(p_tracking_url, ''),
    p_shipment_status,
    p_booking_date,
    COALESCE(p_courier_notes, ''),
    CASE WHEN p_shipment_status IN ('Shipped', 'In Transit', 'Out for Delivery') THEN timezone('utc'::text, now()) ELSE NULL END,
    CASE WHEN p_shipment_status = 'Delivered' THEN timezone('utc'::text, now()) ELSE NULL END
  )
  ON CONFLICT (order_id) DO UPDATE SET
    provider_id = COALESCE(EXCLUDED.provider_id, public.shipments.provider_id),
    provider_code = COALESCE(EXCLUDED.provider_code, public.shipments.provider_code),
    provider_name = COALESCE(NULLIF(EXCLUDED.provider_name, ''), public.shipments.provider_name),
    tracking_number = COALESCE(EXCLUDED.tracking_number, public.shipments.tracking_number),
    tracking_url = COALESCE(EXCLUDED.tracking_url, public.shipments.tracking_url),
    shipment_status = EXCLUDED.shipment_status,
    booking_date = COALESCE(EXCLUDED.booking_date, public.shipments.booking_date),
    courier_notes = COALESCE(EXCLUDED.courier_notes, public.shipments.courier_notes),
    shipped_at = COALESCE(public.shipments.shipped_at, EXCLUDED.shipped_at),
    delivered_at = COALESCE(EXCLUDED.delivered_at, public.shipments.delivered_at)
  RETURNING id INTO v_shipment_id;

  UPDATE public.orders
  SET
    order_status = COALESCE(NULLIF(p_order_status, ''), order_status),
    tracking_number = CASE
      WHEN COALESCE(NULLIF(trim(p_tracking_number), ''), '') <> '' THEN trim(p_tracking_number)
      ELSE tracking_number
    END
  WHERE id = p_order_id;

  INSERT INTO public.shipment_events (
    shipment_id,
    status,
    description,
    created_by
  )
  VALUES (
    v_shipment_id,
    p_shipment_status,
    COALESCE(NULLIF(trim(p_event_description), ''), 'Shipment updated to ' || p_shipment_status),
    p_admin_user_id
  );

  RETURN v_shipment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_order_shipment_atomic(
  TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, UUID
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_order_shipment_atomic(
  TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, UUID
) TO service_role;
