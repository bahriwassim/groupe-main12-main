-- Add delivery type, pickup location, and delivery address fields to orders table
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_type TEXT,
  ADD COLUMN IF NOT EXISTS pickup_location TEXT,
  ADD COLUMN IF NOT EXISTS delivery_address TEXT;

-- Add pack related fields to order_items table
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS pack_id TEXT,
  ADD COLUMN IF NOT EXISTS pack_name TEXT;

