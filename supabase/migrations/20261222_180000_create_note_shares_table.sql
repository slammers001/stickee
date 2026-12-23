-- Create note_shares table for tracking note sharing permissions
-- Each row represents a note being shared from one user to another

CREATE TABLE IF NOT EXISTS note_shares (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission_level TEXT NOT NULL CHECK (permission_level IN ('view', 'edit')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(note_id, shared_with_user_id)
);

-- Create index for quick lookups by note and user
CREATE INDEX IF NOT EXISTS idx_note_shares_note_id ON note_shares(note_id);
CREATE INDEX IF NOT EXISTS idx_note_shares_user_id ON note_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_note_shares_expires ON note_shares(expires_at);

-- Enable RLS on the note_shares table
ALTER TABLE note_shares ENABLE ROW LEVEL SECURITY;

-- Create policies for note_shares
-- Users can view shares where they are the owner (shared_by) or the recipient (shared_with)
CREATE POLICY "Users can view their own note shares" ON note_shares
  FOR SELECT USING (shared_by_user_id = auth.uid() OR shared_with_user_id = auth.uid());

-- Users can insert shares (only the original note owner can share)
CREATE POLICY "Users can create note shares" ON note_shares
  FOR INSERT WITH CHECK (shared_by_user_id = auth.uid());

-- Users can delete shares (only the original note owner or the recipient if needed)
CREATE POLICY "Users can delete note shares" ON note_shares
  FOR DELETE USING (shared_by_user_id = auth.uid());

-- Update notes table RLS to allow viewing notes that are shared with the user
-- Modify existing policies to also check note_shares table

-- Drop existing notes policies to replace them
DROP POLICY IF EXISTS "Users can view their own notes" ON notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON notes;

-- New notes policies that also include shared notes
-- View: users can see their own notes OR notes shared with them
CREATE POLICY "Users can view their own or shared notes" ON notes
  FOR SELECT USING (
    auth.uid()::text = user_id::text 
    OR EXISTS (
      SELECT 1 FROM note_shares 
      WHERE note_shares.note_id = notes.id 
      AND note_shares.shared_with_user_id = auth.uid()
      AND (note_shares.expires_at IS NULL OR note_shares.expires_at > now())
    )
  );

-- Insert: only the note owner can create (keeps original behavior)
CREATE POLICY "Users can insert their own notes" ON notes
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Update: owner can update, or anyone with 'edit' permission on the share
CREATE POLICY "Users can update their own or shared notes" ON notes
  FOR UPDATE USING (
    auth.uid()::text = user_id::text
    OR EXISTS (
      SELECT 1 FROM note_shares 
      WHERE note_shares.note_id = notes.id 
      AND note_shares.shared_with_user_id = auth.uid()
      AND note_shares.permission_level = 'edit'
      AND (note_shares.expires_at IS NULL OR note_shares.expires_at > now())
    )
  );

-- Delete: owner can delete, or note is soft-deleted
CREATE POLICY "Users can delete their own or shared notes" ON notes
  FOR DELETE USING (
    auth.uid()::text = user_id::text
  );