/*
# Add post categories

1. Modified Tables
   - `posts`
     - New column `category` (text, not null, default 'analysis') — one of: analysis, news, education, opinion.

2. Security
   - No RLS changes: existing SELECT policies already expose published posts, and the new column
     is covered by existing grants. Category is a read-only classification set by the admin panel.
*/

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'analysis'
  CHECK (category IN ('analysis', 'news', 'education', 'opinion'));