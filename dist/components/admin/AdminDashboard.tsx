'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ImagePlus, Loader2, LogOut, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { categoryLabels, type PostCategory } from '@/lib/categories';
import type { Post } from '@/lib/types';

const sentimentOptions = [
  { value: 'neutral', label: 'Неутрално' },
  { value: 'bullish', label: 'Оптимистично' },
  { value: 'bearish', label: 'Песимистично' },
];

function slugify(text: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
    к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
    ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya',
  };
  return text
    .toLowerCase()
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

type Draft = {
  id: string | null;
  title: string;
  title_en: string;
  slug: string;
  excerpt: string;
  excerpt_en: string;
  content: string;
  content_en: string;
  cover_image_url: string;
  symbol: string;
  category: PostCategory;
  sentiment: Post['sentiment'];
  published: boolean;
};

const emptyDraft: Draft = {
  id: null,
  title: '',
  title_en: '',
  slug: '',
  excerpt: '',
  excerpt_en: '',
  content: '',
  content_en: '',
  cover_image_url: '',
  symbol: '',
  category: 'analysis',
  sentiment: 'neutral',
  published: false,
};

export default function AdminDashboard({ posts, onReload }: { posts: Post[]; onReload: () => Promise<void> }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [langTab, setLangTab] = useState<'bg' | 'en'>('bg');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timeout);
  }, [message]);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setMessage(null);
    const slug = draft.slug || slugify(draft.title);
    const payload = {
      title: draft.title,
      title_en: draft.title_en || null,
      slug,
      excerpt: draft.excerpt || null,
      excerpt_en: draft.excerpt_en || null,
      content: draft.content,
      content_en: draft.content_en || null,
      cover_image_url: draft.cover_image_url || null,
      symbol: draft.symbol ? draft.symbol.toUpperCase() : null,
      category: draft.category,
      sentiment: draft.sentiment,
      published: draft.published,
      published_at: draft.published ? (posts.find((p) => p.id === draft.id)?.published_at ?? new Date().toISOString()) : null,
    };
    const { error } = draft.id
      ? await supabase.from('posts').update(payload).eq('id', draft.id)
      : await supabase.from('posts').insert(payload);
    setSaving(false);
    if (error) {
      setMessage({ ok: false, text: 'Записът не успя. Проверете полетата и опитайте отново.' });
      return;
    }
    setDraft(null);
    setMessage({ ok: true, text: 'Статията е запазена успешно!' });
    if (draft.published && slug) {
      fetch('/api/notify-publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      }).catch(() => {});
    }
    await onReload();
  };

  const generate = async () => {
    setGenerating(true);
    setMessage(null);
    try {
      const res = await fetch('/api/generate-analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? 'Генерирането не успя.' });
        return;
      }
      setDraft({
        ...emptyDraft,
        title: data.title ?? '',
        title_en: data.title_en ?? '',
        excerpt: data.excerpt ?? '',
        excerpt_en: data.excerpt_en ?? '',
        content: data.content ?? '',
        content_en: data.content_en ?? '',
        symbol: data.symbol ?? '',
        category: (data.category as PostCategory) ?? 'analysis',
        sentiment: data.sentiment ?? 'neutral',
      });
      setLangTab('bg');
      setMessage({ ok: true, text: 'AI анализът е готов — прегледайте и запазете.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setMessage({ ok: false, text: 'Генерирането не успя. Опитайте отново.' });
    } finally {
      setGenerating(false);
    }
  };

  const uploadCover = async (file: File) => {
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('covers').upload(path, file);
    setUploading(false);
    if (error) {
      setMessage({ ok: false, text: `Качването на изображението не успя: ${error.message}` });
      return;
    }
    const { data } = supabase.storage.from('covers').getPublicUrl(path);
    setDraft((d) => (d ? { ...d, cover_image_url: data.publicUrl } : d));
  };

  const remove = async (id: string) => {
    if (!window.confirm('Сигурни ли сте, че искате да изтриете тази статия?')) return;
    await supabase.from('posts').delete().eq('id', id);
    await onReload();
  };

  const edit = (post: Post) => {
    setDraft({
      id: post.id,
      title: post.title,
      title_en: post.title_en ?? '',
      slug: post.slug,
      excerpt: post.excerpt ?? '',
      excerpt_en: post.excerpt_en ?? '',
      content: post.content,
      content_en: post.content_en ?? '',
      cover_image_url: post.cover_image_url ?? '',
      symbol: post.symbol ?? '',
      category: (post.category ?? 'analysis') as PostCategory,
      sentiment: post.sentiment,
      published: post.published,
    });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold">Админ панел</h1>
        <div className="flex gap-2">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-secondary">
            <ArrowLeft className="h-4 w-4" /> Към сайта
          </Link>
          <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-secondary">
            <LogOut className="h-4 w-4" /> Изход
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg ${
            message.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 backdrop-blur'
              : 'border-destructive/40 bg-destructive/15 text-red-300 backdrop-blur'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Editor */}
      {draft && (
        <div className="mt-6 rounded-2xl border border-border/60 bg-card/50 p-6">
          <h2 className="font-heading text-lg font-semibold">
            {draft.id ? 'Редакция на статия' : 'Нова статия'}
          </h2>
          <div className="mt-4 space-y-4">
            <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1 w-fit">
              {([['bg', 'Български'], ['en', 'English']] as const).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setLangTab(v)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    langTab === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {langTab === 'bg' ? (
              <>
                <input
                  placeholder="Заглавие"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <textarea
                  placeholder="Кратко изречение-резюме (показва се в картите)"
                  value={draft.excerpt}
                  onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <textarea
                  placeholder="Съдържание на статията. Отделете абзаците с празен ред."
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  rows={12}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </>
            ) : (
              <>
                <input
                  placeholder="Title (English — по избор)"
                  value={draft.title_en}
                  onChange={(e) => setDraft({ ...draft, title_en: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <textarea
                  placeholder="Excerpt (English — optional)"
                  value={draft.excerpt_en}
                  onChange={(e) => setDraft({ ...draft, excerpt_en: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <textarea
                  placeholder="Content (English — optional). Separate paragraphs with a blank line."
                  value={draft.content_en}
                  onChange={(e) => setDraft({ ...draft, content_en: e.target.value })}
                  rows={12}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                placeholder="URL слъг (по избор — генерира се автоматично)"
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                placeholder="Символ, напр. BTC (по избор)"
                value={draft.symbol}
                onChange={(e) => setDraft({ ...draft, symbol: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm uppercase outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <input
                placeholder="Линк към заглавно изображение (по избор)"
                value={draft.cover_image_url}
                onChange={(e) => setDraft({ ...draft, cover_image_url: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="mt-2 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-secondary">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {uploading ? 'Качване...' : 'Качи изображение'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadCover(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                {draft.cover_image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={draft.cover_image_url} alt="cover" className="h-12 w-20 rounded-lg border border-border/60 object-cover" />
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value as PostCategory })}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(categoryLabels) as PostCategory[]).map((c) => (
                  <option key={c} value={c}>{categoryLabels[c]}</option>
                ))}
              </select>
              <select
                value={draft.sentiment}
                onChange={(e) => setDraft({ ...draft, sentiment: e.target.value as Post['sentiment'] })}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                {sentimentOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                Публикувана
              </label>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <button
              onClick={save}
              disabled={saving || !draft.title || !draft.content}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Запази
            </button>
            <button
              onClick={() => setDraft(null)}
              className="rounded-xl border border-border px-5 py-2.5 text-sm text-muted-foreground hover:bg-secondary"
            >
              Отказ
            </button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">Статии ({posts.length})</h2>
          <div className="flex gap-2">
            <button
              onClick={generate}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/20 disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? 'Генериране...' : 'AI анализ'}
            </button>
            <button
              onClick={() => setDraft({ ...emptyDraft })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Нова статия
            </button>
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Все още няма създадени статии. Натиснете „Нова статия“, за да започнете.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {posts.map((post) => (
              <div key={post.id} className="flex items-center gap-4 rounded-xl border border-border/60 bg-card/50 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-medium">{post.title}</h3>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${post.published ? 'bg-emerald-500/15 text-emerald-400' : 'bg-secondary text-muted-foreground'}`}>
                      {post.published ? 'Публикувана' : 'Чернова'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {post.published_at ? new Date(post.published_at).toLocaleDateString('bg-BG') : '—'} · /blog/{post.slug}
                  </p>
                </div>
                <button onClick={() => edit(post)} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Редактирай">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(post.id)} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/15 hover:text-destructive" aria-label="Изтрий">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
