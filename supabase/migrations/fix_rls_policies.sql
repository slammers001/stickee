-- Fix RLS policies for issues table
-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view their own issues" ON issues;
DROP POLICY IF EXISTS "Users can insert their own issues" ON issues;
DROP POLICY IF EXISTS "Users can update their own issues" ON issues;
DROP POLICY IF EXISTS "Users can delete their own issues" ON issues;

-- Only authenticated users can access their own issues
CREATE POLICY "Users can view their own issues" ON issues
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own issues" ON issues
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own issues" ON issues
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own issues" ON issues
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Alternative: Temporarily disable RLS for testing
-- ALTER TABLE issues DISABLE ROW LEVEL SECURITY;

-- Check current RLS status
-- SELECT rlsenabled FROM pg_tables WHERE tablename = 'issues';
