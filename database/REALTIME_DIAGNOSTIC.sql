-- 🛡️ DIAGNOSTIC ET ACTIVATION COMPLÈTE DU REALTIME

-- 1. Activer le Realtime pour la table notifications
BEGIN;
  -- S'assurer que la publication existe
  DO $$
  BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
          CREATE PUBLICATION supabase_realtime;
      END IF;
  END $$;

  -- Ajouter la table à la publication (si pas déjà fait)
  ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'La table notifications est déjà dans la publication.';
END;
COMMIT;

-- 2. Configurer REPLICA IDENTITY (Crucial pour les UPDATE/DELETE)
ALTER TABLE notifications REPLICA IDENTITY FULL;

-- 3. Vérifier les types d'événements autorisés pour le Realtime
-- Normalement géré par Supabase, mais on s'assure que INSERT et UPDATE sont actifs
-- Note: Dans Supabase Dashboard, vérifiez aussi "Realtime" -> "Manage" 

-- 4. Audit de sécurité (RLS)
-- S'assurer que les utilisateurs authentifiés ont le droit de SELECTIONNER
-- (Le Realtime respecte le RLS : si vous ne pouvez pas SELECT, vous ne recevrez pas le Realtime)
DROP POLICY IF EXISTS "Users can view all notifications" ON notifications;
CREATE POLICY "Users can view all notifications"
  ON notifications
  FOR SELECT
  TO authenticated
  USING (true);

-- 5. Test de vérification immédiat
-- Vérifiez si la table est bien dans la liste :
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
