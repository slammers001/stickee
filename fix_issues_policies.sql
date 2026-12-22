-- ============================================================
-- Fix: Drop existing policies (if any) then recreate them
-- This handles "policy already exists" error
-- Also fixes "0 rows" issue by ensuring auth.uid() comparison works
-- ============================================================

-- Step 1: Safely drop existing policies (ignore if they don't exist)
DO $$
BEGIN
  DROP POLICY IF EXISTS "Users can view their own issues" ON issues;
  DROP POLICY IF EXISTS "Users can insert their own issues" ON issues;
  DROP POLICY IF EXISTS "Users can update their own issues" ON issues;
  DROP POLICY IF EXISTS "Users can delete their own issues" ON issues;
EXCEPTION
  WHEN undefined_object THEN NULL; -- policy didn't exist, that's fine
END$$;

-- Step 2: Create new restrictive policies using auth.uid()
-- These enforce: only the row owner (auth.uid() = user_id) can access

CREATE POLICY "Users can view their own issues" ON issues
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own issues" ON issues
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own issues" ON issues
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own issues" ON issues
  FOR DELETE USING (auth.uid() = user_id);

-- Step 3: Verify the policies work (should return your issues, not 0 rows)
-- Run this after the migration to confirm:
--
-- SELECT count(*) FROM issues WHERE auth.uid()::text = user_id::text;
--
-- If you get 0 rows, check that:
--   1. You are logged in via Supabase Auth (auth.uid() is not null)
--   2. The issue's user_id matches your auth user's ID
--   3. The issues table has RLS enabled (it should be on by default)