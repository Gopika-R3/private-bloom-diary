-- 1. Lock down SECURITY DEFINER functions: remove default PUBLIC execute,
--    grant only what the client actually needs.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_conversation_member(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.find_profile_by_invite(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_invite_code() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_invite_code() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_presence(boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.bump_quest(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_premium_self_update() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.quest_on_journal() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.quest_on_goal_checkin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_entry_xp() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_streak_on_activity() FROM PUBLIC, anon, authenticated;

-- Grant back only the two RPCs the app calls directly from the client (signed-in users only)
GRANT EXECUTE ON FUNCTION public.set_presence(boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.find_profile_by_invite(text) TO authenticated;

-- 2. Restrict listing of media storage objects to the owner's own folder.
--    Public file URLs (getPublicUrl) still work — only programmatic listing is scoped.
DROP POLICY IF EXISTS "Public media read" ON storage.objects;
DROP POLICY IF EXISTS "media public read" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can read media" ON storage.objects;
DROP POLICY IF EXISTS "media: list own folder" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can upload" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can update" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can delete" ON storage.objects;

CREATE POLICY "media: list own folder"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'media'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "media: owner can upload"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "media: owner can update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'media'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "media: owner can delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'media'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
