import { NextResponse } from 'next/server';
import { generateAnalysis } from '@/lib/aiAnalysis';

export const maxDuration = 60;

export async function POST(req: Request) {
  let topic: string | null = null;
  try {
    const body = await req.json();
    topic = typeof body?.topic === 'string' ? body.topic.slice(0, 300) : null;
  } catch {
    // no body is fine
  }

  try {
    const post = await generateAnalysis(topic);
    return NextResponse.json(post);
  } catch (e) {
    const msg = (e as Error).message;
    const status = msg.includes('не е конфигурирана') ? 503 : msg.includes('пазарни данни') ? 502 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
