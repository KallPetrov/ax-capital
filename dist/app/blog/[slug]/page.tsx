import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createPublicClient } from '@/lib/supabasePublic';
import PostClient from '@/components/PostClient';
import JsonLd from '@/components/JsonLd';
import { postCover, postExcerpt, postTitle } from '@/lib/blog';
import { articleSchema, breadcrumbSchema, faqSchema } from '@/lib/schema';
import { extractQA } from '@/lib/qa';
import { SITE_NAME } from '@/lib/schema';
import { SITE } from '@/lib/site';
import { categoryLabels, type PostCategory } from '@/lib/categories';
import type { Post } from '@/lib/types';

type RelatedPost = Pick<Post, 'id' | 'title' | 'title_en' | 'slug' | 'published_at'>;

export const revalidate = 60;

async function getPost(slug: string): Promise<Post | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle();
  return (data as Post | null) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const title = postTitle(post, 'bg');
  const excerpt = post.excerpt ?? post.excerpt_en ?? undefined;
  return {
    title,
    description: excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
      languages: {
        bg: `/blog/${post.slug}`,
        en: `/en/blog/${post.slug}`,
      },
    },
    openGraph: {
      title,
      description: excerpt,
      images: [postCover(post)],
      type: 'article',
      publishedTime: post.published_at ?? undefined,
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const supabase = createPublicClient();
  const { data: candidates } = await supabase
    .from('posts')
    .select('id, title, title_en, slug, published_at, category')
    .eq('published', true)
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(10);

  const related = ((candidates ?? []) as (RelatedPost & { category: string })[])
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3);

  const qa = extractQA(post.content);

  return (
    <>
      <JsonLd
        data={[
          articleSchema(post),
          ...(qa.length >= 2 ? [faqSchema(qa)] : []),
          breadcrumbSchema([
            { name: SITE_NAME, url: SITE.url },
            { name: 'Блог', url: `${SITE.url}/blog` },
            ...(post.category
              ? [{
                  name: categoryLabels[post.category as PostCategory] ?? post.category,
                  url: `${SITE.url}/blog/category/${post.category}`,
                }]
              : []),
            { name: postTitle(post, 'bg'), url: `${SITE.url}/blog/${post.slug}` },
          ]),
        ]}
      />
      <PostClient post={post} related={related} />
    </>
  );
}
