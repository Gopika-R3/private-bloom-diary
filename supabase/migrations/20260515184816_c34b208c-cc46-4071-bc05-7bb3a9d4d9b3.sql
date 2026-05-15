
UPDATE storage.buckets SET public = false WHERE id = 'media';

DROP POLICY IF EXISTS "media owner delete" ON storage.objects;
DROP POLICY IF EXISTS "media owner insert" ON storage.objects;
DROP POLICY IF EXISTS "media owner update" ON storage.objects;
DROP POLICY IF EXISTS "media public read individual" ON storage.objects;
DROP POLICY IF EXISTS "media: list own folder" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can delete" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can update" ON storage.objects;
DROP POLICY IF EXISTS "media: owner can upload" ON storage.objects;

CREATE POLICY "media owner select"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text);

CREATE POLICY "media owner insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text);

CREATE POLICY "media owner update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text)
WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text);

CREATE POLICY "media owner delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (auth.uid())::text);
