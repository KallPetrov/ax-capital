import { NextResponse } from 'next/server';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function supabaseInsert(email: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const res = await fetch(`${url}/rest/v1/subscribers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: key!,
      Authorization: `Bearer ${key}`,
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ email: email.toLowerCase().trim() }),
  });
  return res;
}

async function supabaseUnsubscribe(email: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const res = await fetch(
    `${url}/rest/v1/subscribers?email=eq.${encodeURIComponent(email.toLowerCase().trim())}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: key!,
        Authorization: `Bearer ${key}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ unsubscribed_at: new Date().toISOString() }),
    },
  );
  return res;
}

async function sendWelcomeEmail(email: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return; // email notifications are optional
  const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      from: process.env.RESEND_FROM ?? 'AX Capital <onboarding@resend.dev>',
      to: [email],
      subject: 'Добре дошли в AX Capital',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
          <h2 style="color:#0f172a">Благодарим за абонамента!</h2>
          <p style="color:#475569">Ще получавате известия за всяка нова статия и анализ на AX Capital —<br>ежедневни крипто анализи и пазарни данни на български и английски.</p>
          <p><a href="${BASE}/blog" style="display:inline-block;background:#10b981;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Към блога</a></p>
          <p style="color:#94a3b8;font-size:12px">AX Capital · ${BASE}<br>
          <a href="${BASE}/api/subscribe?email=${encodeURIComponent(email)}" style="color:#94a3b8">Отпиши се от бюлетина</a></p>
        </div>`,
    }),
  }).catch(() => {});
}

// Unsubscribe link target — renders a confirmation page; the actual
// unsubscribe happens via POST so email scanners don't trigger it.
export async function GET(req: Request) {
  const email = new URL(req.url).searchParams.get('email')?.trim().toLowerCase() ?? '';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Отписване — AX Capital</title></head>
<body style="font-family:Arial,sans-serif;max-width:480px;margin:80px auto;padding:0 16px;text-align:center">
<h2>Отписване от бюлетина</h2>
${EMAIL_RE.test(email)
  ? `<p>Сигурни ли сте, че искате да се отпишете <b>${email.replace(/</g, '&lt;')}</b>?</p>
     <form method="POST" action="/api/subscribe">
       <input type="hidden" name="email" value="${email.replace(/"/g, '&quot;')}">
       <input type="hidden" name="action" value="unsubscribe">
       <button type="submit" style="background:#0f172a;color:#fff;border:0;padding:12px 28px;border-radius:8px;font-size:15px;cursor:pointer">Потвърди отписване</button>
     </form>`
  : '<p>Невалиден имейл адрес.</p>'}
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function POST(req: Request) {
  let body: { email?: string; website?: string; action?: string };
  try {
    const ct = req.headers.get('content-type') ?? '';
    body = ct.includes('application/json')
      ? await req.json()
      : Object.fromEntries(new URLSearchParams(await req.text()));
  } catch {
    return NextResponse.json({ error: 'Невалидна заявка.' }, { status: 400 });
  }

  // honeypot — bots fill hidden fields
  if (body.website) return NextResponse.json({ ok: true });

  const email = body.email?.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Моля въведи валиден имейл адрес.' }, { status: 400 });
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: 'Абонаментът временно не е наличен.' }, { status: 503 });
  }

  const action = body.action === 'unsubscribe' ? 'unsubscribe' : 'subscribe';

  try {
    const res =
      action === 'unsubscribe' ? await supabaseUnsubscribe(email) : await supabaseInsert(email);
    if (!res.ok) {
      const text = await res.text();
      if (text.includes('23505') || res.status === 409) {
        return NextResponse.json({ error: 'Този имейл вече е абониран.' }, { status: 409 });
      }
      return NextResponse.json({ error: `Грешка (${res.status}).` }, { status: 502 });
    }
    if (action === 'subscribe') await sendWelcomeEmail(email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Грешка при обработката.' }, { status: 500 });
  }
}
