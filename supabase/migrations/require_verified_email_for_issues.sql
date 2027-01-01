-- Only authenticated users with verified email addresses can create tickets.
CREATE OR REPLACE FUNCTION public.is_verified_email_user()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = (SELECT auth.uid())
      AND email_confirmed_at IS NOT NULL
      AND COALESCE(raw_user_meta_data->>'is_guest', 'false') <> 'true'
      AND lower(COALESCE(email, '')) NOT LIKE '%@guest.stickee.local'
  );
$$;

REVOKE ALL ON FUNCTION public.is_verified_email_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_verified_email_user() TO authenticated;

DROP POLICY IF EXISTS "Users can insert their own issues" ON public.issues;
CREATE POLICY "Verified users can insert their own issues" ON public.issues
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT public.is_verified_email_user())
  );

-- The legacy SECURITY DEFINER RPC inserts without checking the caller's email.
REVOKE EXECUTE ON FUNCTION public.create_issue(TEXT, TEXT, TEXT, UUID)
  FROM PUBLIC, anon, authenticated;
