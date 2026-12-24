-- ============================================
-- CSI Operations - Row Level Security (RLS)
-- Hardened RBAC: Authenticated access only
-- ============================================
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
-- Drops old public read policies so anonymous users cannot read member/event data.

-- Enable RLS on all tables
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_coordinators ENABLE ROW LEVEL SECURITY;

-- Remove old public read policies if they exist
DROP POLICY IF EXISTS "Allow public read on members" ON members;
DROP POLICY IF EXISTS "Allow public read on events" ON events;
DROP POLICY IF EXISTS "Allow public read on event_coordinators" ON event_coordinators;

DROP POLICY IF EXISTS "Allow authenticated read on members" ON members;
DROP POLICY IF EXISTS "Allow authenticated read on events" ON events;
DROP POLICY IF EXISTS "Allow authenticated read on event_coordinators" ON event_coordinators;

-- AUTHENTICATED READ access (only logged-in users can read)
CREATE POLICY "Allow authenticated read on members"
    ON members FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated read on events"
    ON events FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated read on event_coordinators"
    ON event_coordinators FOR SELECT
    TO authenticated
    USING (true);

-- AUTHENTICATED WRITE access (only logged-in users can modify)
DROP POLICY IF EXISTS "Allow authenticated insert on members" ON members;
DROP POLICY IF EXISTS "Allow authenticated update on members" ON members;
DROP POLICY IF EXISTS "Allow authenticated delete on members" ON members;

CREATE POLICY "Allow authenticated insert on members"
    ON members FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated update on members"
    ON members FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow authenticated delete on members"
    ON members FOR DELETE
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow authenticated insert on events" ON events;
DROP POLICY IF EXISTS "Allow authenticated update on events" ON events;
DROP POLICY IF EXISTS "Allow authenticated delete on events" ON events;

CREATE POLICY "Allow authenticated insert on events"
    ON events FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated update on events"
    ON events FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow authenticated delete on events"
    ON events FOR DELETE
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow authenticated insert on event_coordinators" ON event_coordinators;
DROP POLICY IF EXISTS "Allow authenticated delete on event_coordinators" ON event_coordinators;

CREATE POLICY "Allow authenticated insert on event_coordinators"
    ON event_coordinators FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated delete on event_coordinators"
    ON event_coordinators FOR DELETE
    TO authenticated
    USING (true);
