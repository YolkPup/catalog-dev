-- ============================================
-- CATALOGG: Private wardrobe storage policies
-- Run this in Supabase SQL Editor
-- ============================================

-- Ensure the wardrobe bucket exists and is private.
INSERT INTO storage.buckets (id, name, public)
VALUES ('wardrobe', 'wardrobe', false)
ON CONFLICT (id) DO UPDATE
SET public = false;

-- Users can only read files inside their own folder:
-- wardrobe/<auth.uid()>/<filename>
DROP POLICY IF EXISTS "Users can view own wardrobe images" ON storage.objects;
CREATE POLICY "Users can view own wardrobe images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'wardrobe'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can only upload files into their own folder.
DROP POLICY IF EXISTS "Users can upload own wardrobe images" ON storage.objects;
CREATE POLICY "Users can upload own wardrobe images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'wardrobe'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can only replace files inside their own folder.
DROP POLICY IF EXISTS "Users can update own wardrobe images" ON storage.objects;
CREATE POLICY "Users can update own wardrobe images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'wardrobe'
    AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
    bucket_id = 'wardrobe'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can only delete files inside their own folder.
DROP POLICY IF EXISTS "Users can delete own wardrobe images" ON storage.objects;
CREATE POLICY "Users can delete own wardrobe images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'wardrobe'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Verify bucket privacy.
SELECT id, name, public
FROM storage.buckets
WHERE id = 'wardrobe';

-- Verify storage policies.
SELECT policyname, cmd
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname ILIKE '%wardrobe%'
ORDER BY policyname;
