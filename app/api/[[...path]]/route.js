import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongo';
import { v4 as uuidv4 } from 'uuid';
import { cookies } from 'next/headers';
import { AUTH_SESSION_ENDPOINT, getCurrentUser, setSessionCookie, clearSessionCookie } from '@/lib/auth';
import { DEFAULT_PRICING, DEFAULT_GLOBAL_CONFIG, CATEGORY_DESC } from '@/lib/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function callEmergentLLM({ system, user, jsonMode = true, model = 'gpt-4o-mini' }) {
  const key = process.env.EMERGENT_LLM_KEY;
  if (!key) throw new Error('EMERGENT_LLM_KEY missing');
  const body = {
    model,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    temperature: 0.85,
  };
  if (jsonMode) body.response_format = { type: 'json_object' };
  const res = await fetch('https://integrations.emergentagent.com/llm/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) { const t = await res.text(); throw new Error(`LLM error ${res.status}: ${t.slice(0, 300)}`); }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function seedPricingIfEmpty(db) {
  const count = await db.collection('pricing').countDocuments();
  if (count === 0) {
    const docs = DEFAULT_PRICING.map(p => ({
      _id: uuidv4(),
      id: uuidv4(),
      ...p,
      description: CATEGORY_DESC[p.categoryId] || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    await db.collection('pricing').insertMany(docs);
  }
  const cfg = await db.collection('config').findOne({ _id: 'global' });
  if (!cfg) {
    await db.collection('config').insertOne({ _id: 'global', ...DEFAULT_GLOBAL_CONFIG, updatedAt: new Date() });
  }
}

async function handle(request, { params }) {
  const p = (await params)?.path || [];
  const route = '/' + p.join('/');
  const method = request.method;

  try {
    if (method === 'GET' && (route === '/health' || route === '/')) {
      return NextResponse.json({ status: 'ok', product: 'FounderMatch', service: 'Deserta Lab' });
    }

    // ---------- AUTH ----------
    if (method === 'POST' && route === '/auth/session') {
      const { session_id } = await request.json();
      if (!session_id) return NextResponse.json({ error: 'session_id required' }, { status: 400 });

      const r = await fetch(AUTH_SESSION_ENDPOINT, {
        method: 'GET',
        headers: { 'X-Session-ID': session_id },
      });
      if (!r.ok) return NextResponse.json({ error: 'invalid session' }, { status: 401 });
      const data = await r.json(); // { email, name, picture, session_token }
      if (!data?.email || !data?.session_token) return NextResponse.json({ error: 'invalid payload' }, { status: 401 });

      const db = await getDb();
      const now = new Date();
      let existing = await db.collection('users').findOne({ email: data.email });
      const doc = {
        email: data.email,
        name: data.name || existing?.name || data.email.split('@')[0],
        picture: data.picture || existing?.picture || '',
        sessionToken: data.session_token,
        role: existing?.role || 'user',
        lastLogin: now,
      };
      if (!existing) {
        doc._id = uuidv4();
        doc.id = doc._id;
        doc.createdAt = now;
        await db.collection('users').insertOne(doc);
      } else {
        await db.collection('users').updateOne({ email: data.email }, { $set: doc });
      }
      await setSessionCookie(data.session_token);
      return NextResponse.json({ ok: true, user: { email: doc.email, name: doc.name, picture: doc.picture } });
    }

    if (method === 'GET' && route === '/auth/me') {
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      return NextResponse.json(user);
    }

    if (method === 'POST' && route === '/auth/logout') {
      await clearSessionCookie();
      return NextResponse.json({ ok: true });
    }

    // ---------- AI MATCH ----------
    if (method === 'POST' && route === '/ai/match') {
      const { role, context, location, stage } = await request.json();
      if (!role || !context) return NextResponse.json({ error: 'role and context required' }, { status: 400 });

      const system = `You are FounderMatch's AI matchmaker. Return STRICT JSON with 3 hypothetical (fictional but plausible) match recommendations.
Shape: { "matches": [ { "name","role","location","compatibility"(78-97),"tags"[3-6],"whyMatch","signal" } ], "summary" }
Rules: Names sound global. Roles concrete/impressive. whyMatch references user context. JSON only.`;
      const userPrompt = `USER ROLE: ${role}\nUSER CONTEXT: ${context}\nLOCATION: ${location || 'N/A'}\nSTAGE: ${stage || 'Pre-seed'}\nGenerate 3 tailored recommendations.`;

      const raw = await callEmergentLLM({ system, user: userPrompt, jsonMode: true });
      let parsed;
      try { parsed = JSON.parse(raw); }
      catch { const s = raw.indexOf('{'); const e = raw.lastIndexOf('}'); parsed = JSON.parse(raw.slice(s, e + 1)); }
      try {
        const db = await getDb();
        await db.collection('ai_match_logs').insertOne({ _id: uuidv4(), role, context, location, stage, matchesCount: parsed?.matches?.length || 0, createdAt: new Date() });
      } catch {}
      return NextResponse.json(parsed);
    }

    // ---------- PRICING ----------
    if (method === 'GET' && route === '/pricing') {
      const db = await getDb();
      await seedPricingIfEmpty(db);
      const pricing = await db.collection('pricing').find({ active: true }).sort({ order: 1 }).toArray();
      const cfg = await db.collection('config').findOne({ _id: 'global' });
      const out = pricing.map(({ _id, ...r }) => r);
      return NextResponse.json({ pricing: out, config: cfg || DEFAULT_GLOBAL_CONFIG });
    }

    if (method === 'PUT' && route.startsWith('/pricing/')) {
      // TODO: role check (admin) in Phase 2b
      const id = route.split('/pricing/')[1];
      const body = await request.json();
      const db = await getDb();
      const allowed = ['price','name','tier','active','earlyBirdPrice','earlyBirdEndsAt','studentDiscountPercent','popular','description','inviteOnly','custom'];
      const $set = { updatedAt: new Date() };
      for (const k of allowed) if (k in body) $set[k] = body[k];
      await db.collection('pricing').updateOne({ id }, { $set });
      const doc = await db.collection('pricing').findOne({ id });
      const { _id, ...rest } = doc || {};
      return NextResponse.json(rest);
    }

    // ---------- APPLICATIONS ----------
    if (method === 'POST' && route === '/applications') {
      const body = await request.json();
      const currentUser = await getCurrentUser(); // optional (allows anonymous apply)
      for (const k of ['name', 'email', 'category']) {
        if (!body[k]) return NextResponse.json({ error: `${k} required` }, { status: 400 });
      }
      const id = uuidv4();
      const doc = {
        _id: id, id,
        name: body.name, email: (currentUser?.email || body.email).toLowerCase(),
        category: body.category, categoryId: body.categoryId || null,
        location: body.location || '', linkedin: body.linkedin || '',
        github: body.github || '', pitch: body.pitch || '',
        stage: body.stage || '', deckUrl: body.deckUrl || '',
        status: 'submitted',
        applicationCode: 'FM-' + id.slice(0, 6).toUpperCase(),
        userId: currentUser?.id || null,
        createdAt: new Date(),
      };
      const db = await getDb();
      await db.collection('applications').insertOne(doc);
      return NextResponse.json({
        id: doc.id, applicationCode: doc.applicationCode,
        status: doc.status, createdAt: doc.createdAt,
      });
    }

    if (method === 'GET' && route === '/applications/mine') {
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const db = await getDb();
      const list = await db.collection('applications')
        .find({ $or: [{ userId: user.id }, { email: user.email }] })
        .sort({ createdAt: -1 }).toArray();
      return NextResponse.json({
        applications: list.map(({ _id, ...r }) => r),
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
