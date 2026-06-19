
-- Migration: Add lifecycle safety and quality controls

-- 1. Add compliance_status to customers
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'compliance_status') THEN
        ALTER TABLE customers ADD COLUMN compliance_status text DEFAULT 'compliant';
    END IF;
END $$;

-- 2. Ensure checklist_results exists in production_validations for traceability
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_validations' AND column_name = 'checklist_results') THEN
        ALTER TABLE production_validations ADD COLUMN checklist_results jsonb;
    END IF;
END $$;

-- 3. Add safety_requirements to order_quality_details
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'order_quality_details' AND column_name = 'safety_requirements') THEN
        ALTER TABLE order_quality_details ADD COLUMN safety_requirements text;
    END IF;
END $$;

-- 4. Create regional_regulations table
CREATE TABLE IF NOT EXISTS regional_regulations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    region text NOT NULL,
    validation_type text NOT NULL,
    required_checks jsonb NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Seed some default regulations (optional, but helpful for simulation)
INSERT INTO regional_regulations (region, validation_type, required_checks)
VALUES 
('Tunis', 'hygiene', '["Propreté équipements", "Personnel", "Température", "Absence contaminants"]'),
('Sousse', 'hygiene', '["Propreté équipements", "Personnel", "Température", "Emballage"]'),
('Tunis', 'delivery', '["Température transport", "État emballage", "Heure livraison", "Signature client"]')
ON CONFLICT DO NOTHING;
