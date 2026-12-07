/*
# Create blog posts table for crypto analysis articles

1. New Tables
   - `posts`
     - `id` (uuid, primary key, auto-generated)
     - `title` (text, not null) — article title in Bulgarian
     - `slug` (text, unique, not null) — URL-friendly identifier
     - `excerpt` (text) — short summary shown on cards and lists
     - `content` (text, not null) — full article body (markdown-style plain text with paragraphs)
     - `cover_image_url` (text) — optional hero image for the article
     - `symbol` (text) — optional related crypto symbol, e.g. "BTC"
     - `sentiment` (text, not null, default 'neutral') — market outlook: bullish / bearish / neutral
     - `published` (boolean, not null, default false) — only published posts are visible publicly
     - `published_at` (timestamptz) — set when the post is published
     - `created_at` (timestamptz, default now())
     - `updated_at` (timestamptz, default now())

2. Security
   - Enable RLS on `posts`.
   - Public (anon + authenticated) can SELECT only rows where `published = true`.
   - Authenticated admin users can SELECT all rows (including drafts), and can INSERT, UPDATE, DELETE their own posts.
   - Owner column `author_id uuid NOT NULL DEFAULT auth.uid()` so inserts from the admin panel automatically get the creator.
   - Grants: SELECT to anon + authenticated, full CRUD to authenticated, service_role for server-side use.
   - Index on `published_at desc` for the blog list, and on `slug` for lookups.
*/

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text,
  content text NOT NULL,
  cover_image_url text,
  symbol text,
  sentiment text NOT NULL DEFAULT 'neutral' CHECK (sentiment IN ('bullish', 'bearish', 'neutral')),
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posts_published_at_idx ON public.posts (published_at DESC);
CREATE INDEX IF NOT EXISTS posts_slug_idx ON public.posts (slug);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;

DROP POLICY IF EXISTS "Public can read published posts" ON public.posts;
CREATE POLICY "Public can read published posts"
ON public.posts FOR SELECT
TO anon, authenticated
USING (published = true);

DROP POLICY IF EXISTS "Admins can view all posts" ON public.posts;
CREATE POLICY "Admins can view all posts"
ON public.posts FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can create posts" ON public.posts;
CREATE POLICY "Admins can create posts"
ON public.posts FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Admins can update own posts" ON public.posts;
CREATE POLICY "Admins can update own posts"
ON public.posts FOR UPDATE
TO authenticated
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Admins can delete own posts" ON public.posts;
CREATE POLICY "Admins can delete own posts"
ON public.posts FOR DELETE
TO authenticated
USING (auth.uid() = author_id);