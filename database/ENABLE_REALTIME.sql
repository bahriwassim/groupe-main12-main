-- Enable Realtime for notifications table
BEGIN;
  -- Ensure the table is part of the supabase_realtime publication
  ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
COMMIT;

-- Verify
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications';
