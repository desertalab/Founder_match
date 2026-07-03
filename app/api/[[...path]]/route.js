import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongo';
import { v4 as uuidv4 } from 'uuid';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function callEmergentLLM({ system, user, jsonMode = true, model = 'gpt-4o-mini' }) {
  const key = process.env.EMERGENT_LLM_KEY;
  if (!key) throw new Error('EMERGENT_LLM_KEY missing');

  const body = {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.85,
  };
  if (jsonMode) body.response_format = { type: 'json_object' };

  const res = await fetch('https://integrations.emergentagent.com/llm/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`LLM error ${res.status}: ${t.slice(0, 300)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function handle(request, { params }) {
  const p = (await params)?.path || [];
  const route = '/' + p.join('/');
  const method = request.method;

  try {
    if (method === 'GET' && (route === '/health' || route === '/')) {
      return NextResponse.json({ status: 'ok', product: 'FounderMatch', service: 'Deserta Lab' });
    }

    if (method === 'POST' && route === '/ai/match') {
      const { role, context, location, stage } = await request.json();
      if (!role || !context) {
        return NextResponse.json({ error: 'role and context required' }, { status: 400 });
      }

      const system = `You are FounderMatch's AI matchmaker for early-stage founders. Return STRICT JSON with 3 hypothetical (fictional but plausible) match recommendations.

Shape:
{
  "matches": [
    {
      "name": "Full Name",
      "role": "e.g. Senior ML Engineer, ex-Stripe",
      "location": "City, Country",
      "compatibility": 92,
      "tags": ["3-6 short skill/interest tags"],
      "whyMatch": "1-2 sentence sharp reason grounded in user context",
      "signal": "one short line about their most impressive prior work or edge"
    }
  ],
  "summary": "one sharp sentence describing the pattern of matches"
}

Rules:
- Compatibility 78-97, varied.
- Names sound global (mix Indian, European, East Asian, American).
- Roles concrete/impressive (e.g. "Founding engineer at Series-B fintech").
- whyMatch references user context specifically.
- Return ONLY JSON, no markdown.`;

      const userPrompt = `USER ROLE ON FOUNDERMATCH: ${role}
USER CONTEXT: ${context}
LOCATION: ${location || 'Not specified'}
STAGE: ${stage || 'Idea/Pre-seed'}

Generate 3 hyper-tailored recommendations.`;

      const raw = await callEmergentLLM({ system, user: userPrompt, jsonMode: true });
      let parsed;
      try { parsed = JSON.parse(raw); }
      catch {
        const s = raw.indexOf('{'); const e = raw.lastIndexOf('}');
        parsed = JSON.parse(raw.slice(s, e + 1));
      }

      try {
        const db = await getDb();
        await db.collection('ai_match_logs').insertOne({
          _id: uuidv4(), role, context, location, stage,
          matchesCount: parsed?.matches?.length || 0, createdAt: new Date(),
        });
      } catch {}

      return NextResponse.json(parsed);
    }

    if (method === 'POST' && route === '/applications') {
      const body = await request.json();
      for (const k of ['name', 'email', 'category']) {
        if (!body[k]) return NextResponse.json({ error: `${k} required` }, { status: 400 });
      }
      const id = uuidv4();
      const doc = {
        _id: id, id,
        name: body.name, email: body.email, category: body.category,
        location: body.location || '', linkedin: body.linkedin || '',
        github: body.github || '', pitch: body.pitch || '',
        stage: body.stage || '', deckUrl: body.deckUrl || '',
        status: 'submitted',
        applicationCode: 'FM-' + id.slice(0, 6).toUpperCase(),
        createdAt: new Date(),
      };
      const db = await getDb();
      await db.collection('applications').insertOne(doc);
      return NextResponse.json({
        id: doc.id, applicationCode: doc.applicationCode,
        status: doc.status, createdAt: doc.createdAt,
      });
    }

    if (method === 'GET' && route.startsWith('/applications/')) {
      const id = route.split('/applications/')[1];
      const db = await getDb();
      const doc = await db.collection('applications').findOne({ id });
      if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const { _id, ...rest } = doc;
      return NextResponse.json(rest);
    }

    if (method === 'POST' && route === '/waitlist') {
      const body = await request.json();
      if (!body.email) return NextResponse.json({ error: 'email required' }, { status: 400 });
      const db = await getDb();
      await db.collection('waitlist').updateOne(
        { email: body.email.toLowerCase() },
        { $setOnInsert: { _id: uuidv4(), email: body.email.toLowerCase(), source: body.source || 'landing', createdAt: new Date() } },
        { upsert: true }
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Not found', route, method }, { status: 404 });
  } catch (err) {
    console.error('[API]', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
export const PATCH = handle;
