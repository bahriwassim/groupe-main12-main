-- ================================================
-- SECURITY HARDENING: ENFORCE RLS ON ALL TABLES
-- ================================================

BEGIN;

-- 1. Enable RLS on all tables
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing overly permissive policies if any
DROP POLICY IF EXISTS "Allow all access to orders" ON orders;
DROP POLICY IF EXISTS "Users can view all notifications" ON notifications;
DROP POLICY IF EXISTS "System can create notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update notifications" ON notifications;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON products;
DROP POLICY IF EXISTS "Auth users can delete products" ON products;
DROP POLICY IF EXISTS "Admins can delete products" ON products;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON order_items;
DROP POLICY IF EXISTS "Auth users can delete order_items" ON order_items;
DROP POLICY IF EXISTS "Admins can delete order_items" ON order_items;

-- 3. Define Security Policies (Authenticated Access Only)

-- Tables: orders
CREATE POLICY "Auth users can view orders" ON orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert orders" ON orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update orders" ON orders FOR UPDATE TO authenticated USING (true);

-- Tables: order_items
CREATE POLICY "Auth users can view order_items" ON order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert order_items" ON order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update order_items" ON order_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can delete order_items" ON order_items FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'Admin'
  )
);

-- Tables: customers
CREATE POLICY "Auth users can view customers" ON customers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert customers" ON customers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update customers" ON customers FOR UPDATE TO authenticated USING (true);

-- Tables: products
CREATE POLICY "Auth users can view products" ON products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert products" ON products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update products" ON products FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can delete products" ON products FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'Admin'
  )
);

-- Tables: production_orders
CREATE POLICY "Auth users can view production_orders" ON production_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert production_orders" ON production_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update production_orders" ON production_orders FOR UPDATE TO authenticated USING (true);

-- Tables: production_order_items
CREATE POLICY "Auth users can view production_order_items" ON production_order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert production_order_items" ON production_order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update production_order_items" ON production_order_items FOR UPDATE TO authenticated USING (true);

-- Tables: notifications
CREATE POLICY "Auth users can view notifications" ON notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert notifications" ON notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update notifications" ON notifications FOR UPDATE TO authenticated USING (true);

COMMIT;

-- Verification
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
