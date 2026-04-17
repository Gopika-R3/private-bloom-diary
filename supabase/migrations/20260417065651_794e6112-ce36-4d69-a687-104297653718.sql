
-- Fix function search_path
CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Replace the over-broad SELECT policy with a focused RPC
DROP POLICY IF EXISTS "Anyone authenticated can lookup by invite code" ON public.profiles;

CREATE OR REPLACE FUNCTION public.find_profile_by_invite(_code TEXT)
RETURNS TABLE(user_id UUID, display_name TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id, display_name
  FROM public.profiles
  WHERE invite_code = upper(_code)
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.find_profile_by_invite(TEXT) TO authenticated;
