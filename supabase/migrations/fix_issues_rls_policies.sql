-- Update RLS policies for issues table to work with public.users system
-- This migration fixes the issue where issues weren't saving because RLS policies were checking auth.uid() instead of public.users

-- Drop existing policies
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
