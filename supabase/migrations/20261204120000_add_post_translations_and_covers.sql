/*
# Add English translations and cover image support for posts

1. Modified Tables
   - `posts`
     - New columns `title_en` (text), `excerpt_en` (text), `content_en` (text) — optional English versions shown when the site language is EN. NULL means fall back to the Bulgarian fields.

2. Storage
   - New public bucket `covers` for post cover images.
   - RLS policies on `storage.objects`: public SELECT for the bucket, INSERT/UPDATE/DELETE for authenticated users.
*/

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS title_en text,
  ADD COLUMN IF NOT EXISTS excerpt_en text,
  ADD COLUMN IF NOT EXISTS content_en text;

INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'covers_public_select') THEN
    CREATE POLICY covers_public_select ON storage.objects FOR SELECT TO public USING (bucket_id = 'covers');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'covers_auth_insert') THEN
    CREATE POLICY covers_auth_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'covers');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'covers_auth_update') THEN
    CREATE POLICY covers_auth_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'covers') WITH CHECK (bucket_id = 'covers');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'covers_auth_delete') THEN
    CREATE POLICY covers_auth_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'covers');
  END IF;
END $$;
