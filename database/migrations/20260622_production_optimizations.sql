-- ========================================
-- MIGRATION: Optimisations Production
-- Essoukri Artisans Pâtissiers
-- ========================================

BEGIN;

-- ========================================
-- 1. AJOUT DE LA VALIDATION HYGIÈNE PAR ARTICLE
-- ========================================

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_order_items' AND column_name = 'hygiene_status'
    ) THEN
        ALTER TABLE production_order_items ADD COLUMN hygiene_status VARCHAR(50) DEFAULT 'pending';
        COMMENT ON COLUMN production_order_items.hygiene_status IS 'Statut de validation hygiène: pending, validated, rejected';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_order_items' AND column_name = 'hygiene_validated_at'
    ) THEN
        ALTER TABLE production_order_items ADD COLUMN hygiene_validated_at TIMESTAMPTZ;
        COMMENT ON COLUMN production_order_items.hygiene_validated_at IS 'Date de validation hygiène';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_order_items' AND column_name = 'hygiene_validated_by'
    ) THEN
        ALTER TABLE production_order_items ADD COLUMN hygiene_validated_by UUID REFERENCES auth.users(id);
        COMMENT ON COLUMN production_order_items.hygiene_validated_by IS 'Utilisateur qui a validé l''hygiène';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_order_items' AND column_name = 'hygiene_notes'
    ) THEN
        ALTER TABLE production_order_items ADD COLUMN hygiene_notes TEXT;
        COMMENT ON COLUMN production_order_items.hygiene_notes IS 'Notes de validation hygiène';
    END IF;
END $$;

-- ========================================
-- 2. AJOUT DE COLONNES POUR LE SUIVI DE GÉNÉRATION AUTOMATIQUE
-- ========================================

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_orders' AND column_name = 'auto_generated'
    ) THEN
        ALTER TABLE production_orders ADD COLUMN auto_generated BOOLEAN DEFAULT FALSE;
        COMMENT ON COLUMN production_orders.auto_generated IS 'Indique si l''OF a été généré automatiquement';
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'production_orders' AND column_name = 'generated_from_dates'
    ) THEN
        ALTER TABLE production_orders ADD COLUMN generated_from_dates JSONB;
        COMMENT ON COLUMN production_orders.generated_from_dates IS 'Dates des commandes utilisées pour générer l''OF';
    END IF;
END $$;

-- ========================================
-- 3. INDEX POUR AMÉLIORER LES PERFORMANCES
-- ========================================

CREATE INDEX IF NOT EXISTS idx_production_order_items_hygiene_status ON production_order_items(hygiene_status);
CREATE INDEX IF NOT EXISTS idx_production_orders_auto_generated ON production_orders(auto_generated);
CREATE INDEX IF NOT EXISTS idx_production_orders_laboratory ON production_orders(laboratory);

-- ========================================
-- 4. AJOUTER UNE TABLE POUR L'HISTORIQUE DES VALIDATIONS DÉTAILLÉES
-- ========================================

CREATE TABLE IF NOT EXISTS production_item_validation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    production_order_item_id UUID NOT NULL REFERENCES production_order_items(id) ON DELETE CASCADE,
    validation_type VARCHAR(50) NOT NULL, -- 'production', 'quality', 'hygiene'
    action VARCHAR(50) NOT NULL, -- 'validate', 'reject', 'partial_validate'
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    quantity_validated INTEGER,
    notes TEXT,
    validated_by UUID REFERENCES auth.users(id),
    validated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_production_item_validation_history_item_id ON production_item_validation_history(production_order_item_id);
CREATE INDEX IF NOT EXISTS idx_production_item_validation_history_validated_by ON production_item_validation_history(validated_by);
CREATE INDEX IF NOT EXISTS idx_production_item_validation_history_created_at ON production_item_validation_history(created_at DESC);

-- RLS pour la table d'historique
ALTER TABLE production_item_validation_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Auth users can view validation history" ON production_item_validation_history;
CREATE POLICY "Auth users can view validation history"
  ON production_item_validation_history FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Auth users can insert validation history" ON production_item_validation_history;
CREATE POLICY "Auth users can insert validation history"
  ON production_item_validation_history FOR INSERT TO authenticated WITH CHECK (true);

-- ========================================
-- 5. AJOUTER DES TRIGGERS POUR L'AUDIT
-- ========================================

-- Trigger pour production_order_items
DROP TRIGGER IF EXISTS audit_production_order_items_trigger ON production_order_items;
CREATE TRIGGER audit_production_order_items_trigger
  AFTER INSERT OR UPDATE OR DELETE ON production_order_items
  FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

-- Trigger pour la nouvelle table d'historique
DROP TRIGGER IF EXISTS audit_production_item_validation_history_trigger ON production_item_validation_history;
CREATE TRIGGER audit_production_item_validation_history_trigger
  AFTER INSERT OR UPDATE OR DELETE ON production_item_validation_history
  FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

COMMIT;

-- Message de succès
DO $$
BEGIN
  RAISE NOTICE '✅ Migration des optimisations de production terminée avec succès !';
END $$;
