'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import AdminDashboard from './AdminDashboard';
import type { Post } from '@/lib/types';

export default function AdminClient() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [ready, setReady] = useState(false);

  const loadPosts = useCallback(async () => {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });
    setPosts((data ?? []) as Post[]);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error || !data.session) {
        router.replace('/admin/login');
        return;
      }
      setReady(true);
      loadPosts();
    })();
    return () => {
      active = false;
    };
  }, [router, loadPosts]);

  if (!ready || !posts) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-secondary/60" />
        <div className="mt-4 h-20 w-full animate-pulse rounded-xl bg-secondary/60" />
        <div className="mt-4 h-20 w-full animate-pulse rounded-xl bg-secondary/60" />
      </div>
    );
  }

  return <AdminDashboard posts={posts} onReload={loadPosts} />;
}
