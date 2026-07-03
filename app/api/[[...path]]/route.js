import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongo';
import { v4 as uuidv4 } from 'uuid';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { AUTH_SESSION_ENDPOINT, getCurrentUser, requireAdmin, isAdminEmail, setSessionCookie, clearSessionCookie } from '@/lib/auth';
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
      const shouldBeAdmin = isAdminEmail(data.email);
      const doc = {
        email: data.email,
        name: data.name || existing?.name || data.email.split('@')[0],
        picture: data.picture || existing?.picture || '',
        sessionToken: data.session_token,
        role: existing?.role === 'admin' || existing?.role === 'superadmin' ? existing.role : (shouldBeAdmin ? 'admin' : (existing?.role || 'user')),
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

    // ---------- PAYMENTS (Razorpay) ----------
    // POST /api/payments/create-order  { applicationId }
    if (method === 'POST' && route === '/payments/create-order') {
      const { applicationId } = await request.json();
      if (!applicationId) return NextResponse.json({ error: 'applicationId required' }, { status: 400 });
      const db = await getDb();
      const app = await db.collection('applications').findOne({ id: applicationId });
      if (!app) return NextResponse.json({ error: 'application not found' }, { status: 404 });
      if (app.status === 'paid') return NextResponse.json({ error: 'already paid' }, { status: 400 });

      // Resolve price from dynamic pricing collection
      await seedPricingIfEmpty(db);
      let pricing = null;
      if (app.categoryId) pricing = await db.collection('pricing').findOne({ categoryId: app.categoryId });
      if (!pricing) pricing = await db.collection('pricing').findOne({ name: app.category });
      if (!pricing) return NextResponse.json({ error: 'pricing not found for category' }, { status: 400 });
      if (pricing.inviteOnly || pricing.custom || !pricing.price) {
        return NextResponse.json({ error: 'This category cannot be paid online. Contact the team.' }, { status: 400 });
      }
      const cfg = await db.collection('config').findOne({ _id: 'global' }) || DEFAULT_GLOBAL_CONFIG;
      const baseAmount = pricing.price; // INR
      const gstAmount = Math.round(baseAmount * (cfg.gstPercent || 0)) / 100;
      const totalAmount = Math.round((baseAmount + gstAmount) * 100); // paise

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keyId || !keySecret) return NextResponse.json({ error: 'razorpay not configured' }, { status: 500 });

      const authString = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const receipt = ('fm_' + app.id.slice(0, 24)).slice(0, 40);
      const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Basic ${authString}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalAmount,
          currency: 'INR',
          receipt,
          notes: {
            applicationId: app.id,
            applicationCode: app.applicationCode,
            category: app.category,
            email: app.email,
          },
        }),
      });
      const orderData = await rzRes.json();
      if (!rzRes.ok) {
        console.error('[razorpay create-order]', orderData);
        return NextResponse.json({ error: orderData?.error?.description || 'razorpay error' }, { status: 502 });
      }

      // Persist a payment record
      const payment = {
        _id: uuidv4(),
        id: uuidv4(),
        applicationId: app.id,
        userId: app.userId || null,
        email: app.email,
        razorpayOrderId: orderData.id,
        amount: totalAmount,
        baseAmount, gstAmount,
        gstPercent: cfg.gstPercent || 0,
        currency: 'INR',
        status: 'created',
        receipt,
        category: app.category,
        categoryId: app.categoryId || pricing.categoryId,
        createdAt: new Date(),
      };
      await db.collection('payments').insertOne(payment);

      return NextResponse.json({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        keyId,
        applicationCode: app.applicationCode,
        prefill: { name: app.name, email: app.email },
        breakdown: { baseAmount, gstAmount, total: totalAmount / 100 },
      });
    }

    // POST /api/payments/verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    if (method === 'POST' && route === '/payments/verify') {
      const b = await request.json();
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = b || {};
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: 'missing fields' }, { status: 400 });
      }
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const expected = crypto.createHmac('sha256', keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
      if (expected !== razorpay_signature) {
        return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
      }
      const db = await getDb();
      const payment = await db.collection('payments').findOne({ razorpayOrderId: razorpay_order_id });
      if (!payment) return NextResponse.json({ error: 'payment not found' }, { status: 404 });

      const now = new Date();
      const invoiceNumber = 'INV-' + payment.id.slice(0, 6).toUpperCase() + '-' + now.getFullYear();
      await db.collection('payments').updateOne(
        { razorpayOrderId: razorpay_order_id },
        { $set: {
          status: 'paid',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          paidAt: now,
          invoiceNumber,
        } },
      );

      // Generate QR ticket
      const ticketId = 'FM-TKT-' + payment.applicationId.slice(0, 6).toUpperCase();
      const ticketPayload = JSON.stringify({
        t: ticketId,
        a: payment.applicationId,
        c: payment.category,
        p: razorpay_payment_id,
      });
      const ticket = {
        _id: uuidv4(),
        id: uuidv4(),
        ticketCode: ticketId,
        applicationId: payment.applicationId,
        paymentId: payment.id,
        userId: payment.userId,
        email: payment.email,
        category: payment.category,
        qrData: ticketPayload,
        checkedIn: false,
        createdAt: now,
      };
      await db.collection('tickets').insertOne(ticket);

      await db.collection('applications').updateOne(
        { id: payment.applicationId },
        { $set: { status: 'paid', paidAt: now, ticketId: ticket.id, ticketCode: ticket.ticketCode, invoiceNumber } }
      );

      return NextResponse.json({
        success: true,
        applicationId: payment.applicationId,
        ticket: {
          id: ticket.id, ticketCode: ticket.ticketCode, qrData: ticket.qrData,
        },
        invoiceNumber,
      });
    }

    // GET /api/tickets/:appId  → returns ticket for an application
    if (method === 'GET' && route.startsWith('/tickets/')) {
      const appId = route.split('/tickets/')[1];
      const db = await getDb();
      const t = await db.collection('tickets').findOne({ applicationId: appId });
      if (!t) return NextResponse.json({ error: 'ticket not found' }, { status: 404 });
      const app = await db.collection('applications').findOne({ id: appId });
      const { _id, ...rest } = t;
      return NextResponse.json({ ticket: rest, application: app ? { name: app.name, email: app.email, category: app.category, applicationCode: app.applicationCode } : null });
    }

    // POST /api/webhooks/razorpay — webhook fallback
    if (method === 'POST' && route === '/webhooks/razorpay') {
      const rawBody = await request.text();
      const signature = request.headers.get('x-razorpay-signature');
      const wSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!wSecret) return NextResponse.json({ error: 'webhook not configured' }, { status: 500 });
      const expected = crypto.createHmac('sha256', wSecret).update(rawBody).digest('hex');
      if (expected !== signature) return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
      try {
        const evt = JSON.parse(rawBody);
        if (evt?.event === 'order.paid' || evt?.event === 'payment.captured') {
          const db = await getDb();
          const orderId = evt.payload?.order?.entity?.id || evt.payload?.payment?.entity?.order_id;
          if (orderId) {
            await db.collection('payments').updateOne({ razorpayOrderId: orderId }, { $set: { webhookConfirmedAt: new Date() } });
          }
        }
      } catch (e) { console.error('[webhook]', e); }
      return NextResponse.json({ received: true });
    }

    // ---------- ADMIN ENDPOINTS ----------
    if (route.startsWith('/admin/')) {
      const admin = await requireAdmin();
      if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const db = await getDb();

      // GET /api/admin/overview
      if (method === 'GET' && route === '/admin/overview') {
        const [users, apps, payments, tickets, waitlist] = await Promise.all([
          db.collection('users').countDocuments(),
          db.collection('applications').countDocuments(),
          db.collection('payments').find({ status: 'paid' }).toArray(),
          db.collection('tickets').countDocuments(),
          db.collection('waitlist').countDocuments(),
        ]);
        const revenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0) / 100;
        const [pending, approved, paid, rejected] = await Promise.all([
          db.collection('applications').countDocuments({ status: 'submitted' }),
          db.collection('applications').countDocuments({ status: 'approved' }),
          db.collection('applications').countDocuments({ status: 'paid' }),
          db.collection('applications').countDocuments({ status: 'rejected' }),
        ]);
        const byCategory = await db.collection('applications').aggregate([
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]).toArray();

        // Revenue by day (last 14 days)
        const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
        const daily = await db.collection('payments').aggregate([
          { $match: { status: 'paid', paidAt: { $gte: since } } },
          { $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
              revenue: { $sum: '$amount' },
              count: { $sum: 1 },
          } },
          { $sort: { _id: 1 } },
        ]).toArray();

        return NextResponse.json({
          users, applications: apps, tickets, waitlist, paidCount: payments.length,
          revenue, revenueDaily: daily.map(d => ({ date: d._id, revenue: d.revenue/100, count: d.count })),
          apps: { pending, approved, paid, rejected, total: apps },
          byCategory: byCategory.map(c => ({ category: c._id || 'Unknown', count: c.count })),
        });
      }

      // GET /api/admin/applications
      if (method === 'GET' && route === '/admin/applications') {
        const list = await db.collection('applications').find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return NextResponse.json({ applications: list.map(({ _id, ...r }) => r) });
      }

      // PATCH /api/admin/applications/:id
      if (method === 'PATCH' && route.startsWith('/admin/applications/')) {
        const id = route.split('/admin/applications/')[1];
        const body = await request.json();
        const $set = { updatedAt: new Date(), updatedBy: admin.email };
        if (body.status) $set.status = body.status;
        if ('adminNotes' in body) $set.adminNotes = body.adminNotes;
        await db.collection('applications').updateOne({ id }, { $set });
        const doc = await db.collection('applications').findOne({ id });
        const { _id, ...rest } = doc || {};
        return NextResponse.json(rest);
      }

      // GET /api/admin/users
      if (method === 'GET' && route === '/admin/users') {
        const list = await db.collection('users').find({}, { projection: { sessionToken: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
        return NextResponse.json({ users: list.map(({ _id, ...r }) => r) });
      }

      // PATCH /api/admin/users/:id
      if (method === 'PATCH' && route.startsWith('/admin/users/')) {
        const id = route.split('/admin/users/')[1];
        const body = await request.json();
        const $set = { updatedAt: new Date() };
        if (body.role) $set.role = body.role;
        if ('banned' in body) $set.banned = !!body.banned;
        await db.collection('users').updateOne({ id }, { $set });
        return NextResponse.json({ ok: true });
      }

      // GET /api/admin/payments
      if (method === 'GET' && route === '/admin/payments') {
        const list = await db.collection('payments').find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return NextResponse.json({ payments: list.map(({ _id, ...r }) => r) });
      }

      // GET /api/admin/tickets
      if (method === 'GET' && route === '/admin/tickets') {
        const list = await db.collection('tickets').find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return NextResponse.json({ tickets: list.map(({ _id, ...r }) => r) });
      }

      // PATCH /api/admin/tickets/:id
      if (method === 'PATCH' && route.startsWith('/admin/tickets/')) {
        const id = route.split('/admin/tickets/')[1];
        const body = await request.json();
        const $set = { updatedAt: new Date() };
        if ('checkedIn' in body) {
          $set.checkedIn = !!body.checkedIn;
          if (body.checkedIn) $set.checkedInAt = new Date();
        }
        await db.collection('tickets').updateOne({ id }, { $set });
        return NextResponse.json({ ok: true });
      }

      // GET /api/admin/pricing — includes inactive
      if (method === 'GET' && route === '/admin/pricing') {
        await seedPricingIfEmpty(db);
        const pricing = await db.collection('pricing').find({}).sort({ order: 1 }).toArray();
        const cfg = await db.collection('config').findOne({ _id: 'global' });
        return NextResponse.json({ pricing: pricing.map(({ _id, ...r }) => r), config: cfg || DEFAULT_GLOBAL_CONFIG });
      }

      // PATCH /api/admin/config — update global config
      if (method === 'PATCH' && route === '/admin/config') {
        const body = await request.json();
        const allowed = ['gstPercent','earlyBirdEnabled','earlyBirdEndsAt','earlyBirdDiscountPercent','studentDiscountPercent'];
        const $set = { updatedAt: new Date() };
        for (const k of allowed) if (k in body) $set[k] = body[k];
        await db.collection('config').updateOne({ _id: 'global' }, { $set }, { upsert: true });
        const cfg = await db.collection('config').findOne({ _id: 'global' });
        return NextResponse.json(cfg || {});
      }

      // GET /api/admin/waitlist
      if (method === 'GET' && route === '/admin/waitlist') {
        const list = await db.collection('waitlist').find({}).sort({ createdAt: -1 }).limit(500).toArray();
        return NextResponse.json({ waitlist: list.map(({ _id, ...r }) => r) });
      }

      return NextResponse.json({ error: 'admin route not found', route }, { status: 404 });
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
