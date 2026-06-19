-- Enable Realtime for notifications table correctly
DO $$
BEGIN
    -- 1. Create the publication if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;

    -- 2. Add notifications table to the publication if not already added
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
    END IF;
END $$;

-- 3. Ensure REPLICA IDENTITY is set to DEFAULT or FULL to catch updates
ALTER TABLE notifications REPLICA IDENTITY DEFAULT;

-- 4. Verify
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications';
