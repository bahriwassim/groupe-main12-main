-- Add pack-related columns to order_items table
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS pack_id UUID REFERENCES packs(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS pack_name TEXT;

-- Index for pack_id to improve performance
CREATE INDEX IF NOT EXISTS idx_order_items_pack_id ON order_items(pack_id);
