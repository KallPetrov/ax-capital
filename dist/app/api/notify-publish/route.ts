import { NextResponse } from 'next/server';
import { postTitle, postExcerpt } from '@/lib/blog';

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';

export async function POST(req: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!apiKey) {
    return NextResponse.json({ error: 'Imeyl известията не са конфигурирани (RESEND_API_KEY).' }, { status: 503 });
  }

  let slug: string | null = null;
  try {
    const body = await req.json();
    slug = typeof body?.slug === 'string' ? body.slug.slice(0, 200) : null;
  } catch {}
  if (!slug) return NextResponse.json({ error: 'Липсва slug.' }, { status: 400 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Supabase не е конфигурирано.' }, { status: 503 });
  }

  const res = await fetch(
    `${supabaseUrl}/rest/v1/posts?slug=eq.${encodeURIComponent(slug)}&published=eq.true&select=title,title_en,excerpt,excerpt_en,published_at`,
    { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
  );
  if (!res.ok) return NextResponse.json({ error: 'Грешка при четене от базата.' }, { status: 502 });
  const [post] = await res.json();
  if (!post) return NextResponse.json({ error: 'Статията не е намерена или не е публикувана.' }, { status: 404 });

  const title = postTitle(post, 'bg') || postTitle(post, 'en');
  const excerpt = postExcerpt(post, 'bg') || postExcerpt(post, 'en');
  const url = `${BASE}/blog/${slug}`;

  // Admin notification (optional — NOTIFY_EMAIL)
  if (to) {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? 'AX Capital <onboarding@resend.dev>',
        to: [to],
        subject: `Нова статия: ${title}`,
        html: emailHtml(title, excerpt, url, `${BASE}/api/subscribe?email=${encodeURIComponent(to)}`),
      }),
    });

    if (!emailRes.ok) {
      return NextResponse.json({ error: `Resend error (${emailRes.status}): ${(await emailRes.text()).slice(0, 300)}` }, { status: 502 });
    }
  }

  // Notify all active subscribers (cap to stay within Resend free-tier limits)
  let notified = 0;
  if (supabaseUrl && serviceKey) {
    const subRes = await fetch(
      `${supabaseUrl}/rest/v1/subscribers?unsubscribed_at=is.null&select=email&limit=500`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
    );
    if (subRes.ok) {
      const subscribers = (await subRes.json()) as { email: string }[];
      const results = await Promise.allSettled(
        subscribers.map((s) =>
          fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              from: process.env.RESEND_FROM ?? 'AX Capital <onboarding@resend.dev>',
              to: [s.email],
              subject: `Нова статия: ${title}`,
              html: emailHtml(title, excerpt, url, `${BASE}/api/subscribe?email=${encodeURIComponent(s.email)}`),
            }),
          }),
        ),
      );
      notified = results.filter((r) => r.status === 'fulfilled' && (r.value as Response).ok).length;
    }
  }

  return NextResponse.json({ ok: true, notifiedSubscribers: notified });
}

function emailHtml(title: string, excerpt: string | null, url: string, unsubscribeUrl?: string) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
      <h2 style="color:#0f172a">${escapeHtml(title)}</h2>
      ${excerpt ? `<p style="color:#475569">${escapeHtml(excerpt)}</p>` : ''}
      <p><a href="${url}" style="display:inline-block;background:#10b981;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Прочети статията</a></p>
      <p style="color:#94a3b8;font-size:12px">AX Capital · ${BASE}${
        unsubscribeUrl ? `<br><a href="${unsubscribeUrl}" style="color:#94a3b8">Отпиши се от бюлетина</a>` : ''
      }</p>
    </div>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
