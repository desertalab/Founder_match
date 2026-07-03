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
    // POST /api/payments/create-order  { applicationId, couponCode? }
    if (method === 'POST' && route === '/payments/create-order') {
      const { applicationId, couponCode } = await request.json();
      if (!applicationId) return NextResponse.json({ error: 'applicationId required' }, { status: 400 });
      const db = await getDb();
      const app = await db.collection('applications').findOne({ id: applicationId });
      if (!app) return NextResponse.json({ error: 'application not found' }, { status: 404 });
      if (app.status === 'paid') return NextResponse.json({ error: 'already paid' }, { status: 400 });

      await seedPricingIfEmpty(db);
      let pricing = null;
      if (app.categoryId) pricing = await db.collection('pricing').findOne({ categoryId: app.categoryId });
      if (!pricing) pricing = await db.collection('pricing').findOne({ name: app.category });
      if (!pricing) return NextResponse.json({ error: 'pricing not found for category' }, { status: 400 });
      if (pricing.inviteOnly || pricing.custom || !pricing.price) {
        return NextResponse.json({ error: 'This category cannot be paid online. Contact the team.' }, { status: 400 });
      }
      const cfg = await db.collection('config').findOne({ _id: 'global' }) || DEFAULT_GLOBAL_CONFIG;
      let baseAmount = pricing.price;
      let discount = 0;
      let couponApplied = null;
      if (couponCode) {
        const c = await db.collection('coupons').findOne({ code: couponCode.toUpperCase(), active: true });
        if (c && (!c.expiresAt || new Date(c.expiresAt) > new Date()) && (!c.usageLimit || (c.usedCount||0) < c.usageLimit) && (!c.appliesTo?.length || c.appliesTo.includes(app.categoryId))) {
          discount = c.type === 'percent' ? Math.round(baseAmount * (c.value / 100)) : Math.min(c.value, baseAmount);
          couponApplied = { code: c.code, type: c.type, value: c.value, discount };
        }
      }
      const discountedBase = Math.max(0, baseAmount - discount);
      const gstAmount = Math.round(discountedBase * (cfg.gstPercent || 0)) / 100;
      const totalAmount = Math.round((discountedBase + gstAmount) * 100);

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keyId || !keySecret) return NextResponse.json({ error: 'razorpay not configured' }, { status: 500 });

      const authString = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const receipt = ('fm_' + app.id.slice(0, 24)).slice(0, 40);
      const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: `Basic ${authString}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalAmount, currency: 'INR', receipt,
          notes: { applicationId: app.id, applicationCode: app.applicationCode, category: app.category, email: app.email, coupon: couponApplied?.code || '' },
        }),
      });
      const orderData = await rzRes.json();
      if (!rzRes.ok) {
        console.error('[razorpay create-order]', orderData);
        return NextResponse.json({ error: orderData?.error?.description || 'razorpay error' }, { status: 502 });
      }

      const payment = {
        _id: uuidv4(), id: uuidv4(),
        applicationId: app.id, userId: app.userId || null, email: app.email,
        razorpayOrderId: orderData.id,
        amount: totalAmount,
        baseAmount, discount, discountedBase, gstAmount,
        gstPercent: cfg.gstPercent || 0,
        couponCode: couponApplied?.code || null,
        currency: 'INR', status: 'created', receipt,
        category: app.category, categoryId: app.categoryId || pricing.categoryId,
        createdAt: new Date(),
      };
      await db.collection('payments').insertOne(payment);

      // Increment coupon usage (optimistic)
      if (couponApplied) {
        await db.collection('coupons').updateOne({ code: couponApplied.code }, { $inc: { usedCount: 1 } });
      }

      return NextResponse.json({
        orderId: orderData.id, amount: orderData.amount, currency: orderData.currency,
        keyId, applicationCode: app.applicationCode,
        prefill: { name: app.name, email: app.email },
        breakdown: { baseAmount, discount, discountedBase, gstAmount, total: totalAmount / 100, couponCode: couponApplied?.code || null },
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

    // ---------- COUPONS (public validate) ----------
    if (method === 'POST' && route === '/coupons/validate') {
      const { code, amount, categoryId } = await request.json();
      if (!code) return NextResponse.json({ valid: false, error: 'code required' }, { status: 400 });
      const db = await getDb();
      const c = await db.collection('coupons').findOne({ code: code.toUpperCase(), active: true });
      if (!c) return NextResponse.json({ valid: false, error: 'invalid code' }, { status: 404 });
      if (c.expiresAt && new Date(c.expiresAt) < new Date()) return NextResponse.json({ valid: false, error: 'expired' }, { status: 400 });
      if (c.usageLimit && (c.usedCount || 0) >= c.usageLimit) return NextResponse.json({ valid: false, error: 'usage limit reached' }, { status: 400 });
      if (c.appliesTo && c.appliesTo.length && categoryId && !c.appliesTo.includes(categoryId)) {
        return NextResponse.json({ valid: false, error: 'not applicable to this category' }, { status: 400 });
      }
      const base = Number(amount) || 0;
      const discount = c.type === 'percent' ? Math.round(base * (c.value / 100)) : Math.min(c.value, base);
      return NextResponse.json({
        valid: true, code: c.code, type: c.type, value: c.value,
        discount, finalAmount: Math.max(0, base - discount),
      });
    }

    // ---------- EVENTS (public list) ----------
    if (method === 'GET' && route === '/events') {
      const db = await getDb();
      const list = await db.collection('events').find({ status: { $ne: 'draft' } }).sort({ date: 1 }).toArray();
      return NextResponse.json({ events: list.map(({ _id, ...r }) => r) });
    }

    // ---------- ADMIN ENDPOINTS ----------
    if (route.startsWith('/admin/')) {
      const admin = await requireAdmin();
      if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const db = await getDb();

      // Audit log helper
      const audit = async (action, target, meta = {}) => {
        try {
          await db.collection('audit_logs').insertOne({
            _id: uuidv4(),
            id: uuidv4(),
            actorId: admin.id,
            actorEmail: admin.email,
            action, target,
            meta,
            at: new Date(),
          });
        } catch {}
      };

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
        await audit('application.update', id, { status: body.status, notes: !!body.adminNotes });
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
        await audit('user.update', id, $set);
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

      // ---------- ADMIN: EVENTS ----------
      if (method === 'GET' && route === '/admin/events') {
        const list = await db.collection('events').find({}).sort({ date: 1 }).toArray();
        return NextResponse.json({ events: list.map(({ _id, ...r }) => r) });
      }
      if (method === 'POST' && route === '/admin/events') {
        const b = await request.json();
        const id = uuidv4();
        const doc = {
          _id: id, id,
          title: b.title || 'Untitled Event',
          city: b.city || 'Bengaluru',
          venue: b.venue || '',
          date: b.date || new Date().toISOString(),
          seats: Number(b.seats) || 60,
          waitlistEnabled: !!b.waitlistEnabled,
          status: b.status || 'published',
          description: b.description || '',
          image: b.image || '',
          createdAt: new Date(),
          createdBy: admin.email,
        };
        await db.collection('events').insertOne(doc);
        await audit('event.create', id, { title: doc.title });
        const { _id, ...rest } = doc;
        return NextResponse.json(rest);
      }
      if (method === 'PATCH' && route.startsWith('/admin/events/')) {
        const id = route.split('/admin/events/')[1];
        const b = await request.json();
        const $set = { updatedAt: new Date() };
        for (const k of ['title','city','venue','date','seats','waitlistEnabled','status','description','image']) {
          if (k in b) $set[k] = k === 'seats' ? Number(b[k]) : b[k];
        }
        await db.collection('events').updateOne({ id }, { $set });
        await audit('event.update', id, $set);
        const doc = await db.collection('events').findOne({ id });
        const { _id, ...rest } = doc || {};
        return NextResponse.json(rest);
      }
      if (method === 'DELETE' && route.startsWith('/admin/events/')) {
        const id = route.split('/admin/events/')[1];
        await db.collection('events').deleteOne({ id });
        await audit('event.delete', id);
        return NextResponse.json({ ok: true });
      }

      // ---------- ADMIN: INTERVIEWS ----------
      if (method === 'GET' && route === '/admin/interviews') {
        const list = await db.collection('interviews').find({}).sort({ scheduledAt: -1 }).toArray();
        return NextResponse.json({ interviews: list.map(({ _id, ...r }) => r) });
      }
      if (method === 'POST' && route === '/admin/interviews') {
        const b = await request.json();
        if (!b.applicationId) return NextResponse.json({ error: 'applicationId required' }, { status: 400 });
        const app = await db.collection('applications').findOne({ id: b.applicationId });
        if (!app) return NextResponse.json({ error: 'application not found' }, { status: 404 });
        const id = uuidv4();
        const doc = {
          _id: id, id,
          applicationId: b.applicationId,
          applicationCode: app.applicationCode,
          applicantName: app.name,
          applicantEmail: app.email,
          category: app.category,
          interviewerEmail: b.interviewerEmail || admin.email,
          interviewerName: b.interviewerName || admin.name,
          scheduledAt: b.scheduledAt || null,
          meetingLink: b.meetingLink || '',
          notes: b.notes || '',
          decision: 'pending',
          status: 'scheduled',
          createdAt: new Date(),
        };
        await db.collection('interviews').insertOne(doc);
        await db.collection('applications').updateOne({ id: b.applicationId }, { $set: { interviewId: id, status: 'interview_scheduled' } });
        await audit('interview.create', id, { applicationCode: app.applicationCode });
        const { _id, ...rest } = doc;
        return NextResponse.json(rest);
      }
      if (method === 'PATCH' && route.startsWith('/admin/interviews/')) {
        const id = route.split('/admin/interviews/')[1];
        const b = await request.json();
        const $set = { updatedAt: new Date() };
        for (const k of ['interviewerEmail','interviewerName','scheduledAt','meetingLink','notes','decision','status']) {
          if (k in b) $set[k] = b[k];
        }
        await db.collection('interviews').updateOne({ id }, { $set });
        const doc = await db.collection('interviews').findOne({ id });
        // Propagate decision to application
        if (doc && b.decision && b.decision !== 'pending') {
          const appStatus = b.decision === 'approved' ? 'approved' : (b.decision === 'rejected' ? 'rejected' : 'interview_scheduled');
          await db.collection('applications').updateOne({ id: doc.applicationId }, { $set: { status: appStatus, interviewDecision: b.decision } });
        }
        await audit('interview.update', id, $set);
        const { _id, ...rest } = doc || {};
        return NextResponse.json(rest);
      }

      // ---------- ADMIN: COUPONS ----------
      if (method === 'GET' && route === '/admin/coupons') {
        const list = await db.collection('coupons').find({}).sort({ createdAt: -1 }).toArray();
        return NextResponse.json({ coupons: list.map(({ _id, ...r }) => r) });
      }
      if (method === 'POST' && route === '/admin/coupons') {
        const b = await request.json();
        if (!b.code) return NextResponse.json({ error: 'code required' }, { status: 400 });
        const id = uuidv4();
        const doc = {
          _id: id, id,
          code: b.code.toUpperCase(),
          type: b.type || 'percent', // 'percent' | 'fixed'
          value: Number(b.value) || 0,
          active: b.active !== false,
          expiresAt: b.expiresAt || null,
          usageLimit: b.usageLimit ? Number(b.usageLimit) : null,
          usedCount: 0,
          appliesTo: b.appliesTo || [],
          description: b.description || '',
          createdAt: new Date(),
          createdBy: admin.email,
        };
        await db.collection('coupons').insertOne(doc);
        await audit('coupon.create', id, { code: doc.code });
        const { _id, ...rest } = doc;
        return NextResponse.json(rest);
      }
      if (method === 'PATCH' && route.startsWith('/admin/coupons/')) {
        const id = route.split('/admin/coupons/')[1];
        const b = await request.json();
        const $set = { updatedAt: new Date() };
        for (const k of ['type','value','active','expiresAt','usageLimit','appliesTo','description']) {
          if (k in b) $set[k] = k === 'value' || k === 'usageLimit' ? (b[k] ? Number(b[k]) : null) : b[k];
        }
        await db.collection('coupons').updateOne({ id }, { $set });
        await audit('coupon.update', id, $set);
        return NextResponse.json({ ok: true });
      }
      if (method === 'DELETE' && route.startsWith('/admin/coupons/')) {
        const id = route.split('/admin/coupons/')[1];
        await db.collection('coupons').deleteOne({ id });
        await audit('coupon.delete', id);
        return NextResponse.json({ ok: true });
      }

      // ---------- ADMIN: EXPORTS ----------
      if (method === 'GET' && route.startsWith('/admin/exports/')) {
        const kind = route.split('/admin/exports/')[1].replace('.csv','');
        let rows = [];
        let headers = [];
        if (kind === 'revenue') {
          const list = await db.collection('payments').find({}).sort({ createdAt: -1 }).toArray();
          headers = ['invoice','order_id','payment_id','email','category','base_amount','gst_amount','total_amount_inr','status','paid_at'];
          rows = list.map(p => [
            p.invoiceNumber || '', p.razorpayOrderId || '', p.razorpayPaymentId || '',
            p.email || '', p.category || '', p.baseAmount || 0, p.gstAmount || 0,
            ((p.amount||0)/100).toFixed(2), p.status, p.paidAt ? new Date(p.paidAt).toISOString() : '',
          ]);
        } else if (kind === 'applications') {
          const list = await db.collection('applications').find({}).sort({ createdAt: -1 }).toArray();
          headers = ['code','name','email','category','stage','location','status','linkedin','github','deck','applied_at'];
          rows = list.map(a => [
            a.applicationCode || '', a.name || '', a.email || '', a.category || '', a.stage || '',
            a.location || '', a.status || '', a.linkedin || '', a.github || '', a.deckUrl || '',
            new Date(a.createdAt).toISOString(),
          ]);
        } else if (kind === 'attendance' || kind === 'tickets') {
          const list = await db.collection('tickets').find({}).sort({ createdAt: -1 }).toArray();
          headers = ['ticket_code','application_id','email','category','checked_in','checked_in_at','issued_at'];
          rows = list.map(t => [
            t.ticketCode || '', t.applicationId || '', t.email || '', t.category || '',
            t.checkedIn ? 'yes' : 'no', t.checkedInAt ? new Date(t.checkedInAt).toISOString() : '',
            new Date(t.createdAt).toISOString(),
          ]);
        } else {
          return NextResponse.json({ error: 'unknown export' }, { status: 400 });
        }
        const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g,'""')}"`).join(',')).join('\n');
        return new NextResponse(csv, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="foundermatch-${kind}-${Date.now()}.csv"`,
          },
        });
      }

      // ---------- ADMIN: AUDIT LOG ----------
      if (method === 'GET' && route === '/admin/audit') {
        const list = await db.collection('audit_logs').find({}).sort({ at: -1 }).limit(500).toArray();
        return NextResponse.json({ audit: list.map(({ _id, ...r }) => r) });
      }

      return NextResponse.json({ error: 'admin route not found', route }, { status: 404 });
    }

    // ---------- DISCOVER + MATCHING ----------
    if (method === 'GET' && route === '/discover') {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const url = new URL(request.url);
      const categoryFilter = url.searchParams.get('category');
      const db = await getDb();
      const query = { status: { $in: ['approved', 'paid'] } };
      if (categoryFilter) query.categoryId = categoryFilter;
      const apps = await db.collection('applications').find(query).sort({ createdAt: -1 }).limit(60).toArray();
      const byEmail = {};
      for (const a of apps) {
        if ((a.email || '').toLowerCase() === (me.email || '').toLowerCase()) continue;
        if (!byEmail[a.email]) byEmail[a.email] = a;
      }
      const list = Object.values(byEmail).map(a => ({
        applicationId: a.id, applicationCode: a.applicationCode,
        name: a.name, email: a.email, category: a.category, categoryId: a.categoryId,
        location: a.location, stage: a.stage, pitch: a.pitch,
        linkedin: a.linkedin, github: a.github,
      }));
      return NextResponse.json({ people: list });
    }

    if (method === 'POST' && route === '/matches/request') {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { toApplicationId, message } = await request.json();
      if (!toApplicationId) return NextResponse.json({ error: 'toApplicationId required' }, { status: 400 });
      const db = await getDb();
      const toApp = await db.collection('applications').findOne({ id: toApplicationId });
      if (!toApp) return NextResponse.json({ error: 'target not found' }, { status: 404 });
      const existing = await db.collection('match_requests').findOne({
        fromEmail: me.email, toEmail: toApp.email, status: { $in: ['pending','accepted'] },
      });
      if (existing) return NextResponse.json({ error: 'already requested' }, { status: 400 });
      const id = uuidv4();
      const doc = {
        _id: id, id,
        fromUserId: me.id, fromEmail: me.email, fromName: me.name, fromPicture: me.picture,
        toApplicationId, toEmail: toApp.email, toName: toApp.name, toCategory: toApp.category,
        message: message || '', status: 'pending', createdAt: new Date(),
      };
      await db.collection('match_requests').insertOne(doc);
      const { _id, ...rest } = doc;
      return NextResponse.json(rest);
    }

    if (method === 'GET' && route === '/matches/mine') {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const db = await getDb();
      const [outgoing, incoming] = await Promise.all([
        db.collection('match_requests').find({ fromEmail: me.email }).sort({ createdAt: -1 }).toArray(),
        db.collection('match_requests').find({ toEmail: me.email }).sort({ createdAt: -1 }).toArray(),
      ]);
      return NextResponse.json({
        outgoing: outgoing.map(({ _id, ...r }) => r),
        incoming: incoming.map(({ _id, ...r }) => r),
      });
    }

    if (method === 'PATCH' && route.startsWith('/matches/')) {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const id = route.split('/matches/')[1];
      const { status } = await request.json();
      if (!['accepted','declined'].includes(status)) return NextResponse.json({ error: 'invalid status' }, { status: 400 });
      const db = await getDb();
      const mr = await db.collection('match_requests').findOne({ id });
      if (!mr) return NextResponse.json({ error: 'not found' }, { status: 404 });
      if (mr.toEmail !== me.email) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      await db.collection('match_requests').updateOne({ id }, { $set: { status, decidedAt: new Date() } });
      return NextResponse.json({ ok: true, status });
    }

    // ---------- MESSAGING ----------
    const threadOf = (a, b) => [a.toLowerCase(), b.toLowerCase()].sort().join('|');

    if (method === 'GET' && route === '/messages/threads') {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const db = await getDb();
      const msgs = await db.collection('messages')
        .find({ $or: [{ fromEmail: me.email }, { toEmail: me.email }] })
        .sort({ sentAt: -1 }).toArray();
      const threads = {};
      for (const m of msgs) {
        const other = m.fromEmail === me.email ? m.toEmail : m.fromEmail;
        if (!threads[other]) {
          threads[other] = {
            otherEmail: other,
            otherName: m.fromEmail === me.email ? m.toName : m.fromName,
            otherPicture: m.fromEmail === me.email ? m.toPicture : m.fromPicture,
            lastMessage: m.text, lastAt: m.sentAt, unread: 0,
          };
        }
        if (m.toEmail === me.email && !m.readAt) threads[other].unread += 1;
      }
      return NextResponse.json({ threads: Object.values(threads) });
    }

    if (method === 'GET' && route.startsWith('/messages/thread/')) {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const other = decodeURIComponent(route.split('/messages/thread/')[1]);
      const tid = threadOf(me.email, other);
      const db = await getDb();
      const msgs = await db.collection('messages').find({ threadId: tid }).sort({ sentAt: 1 }).toArray();
      await db.collection('messages').updateMany(
        { threadId: tid, toEmail: me.email, readAt: null },
        { $set: { readAt: new Date() } }
      );
      return NextResponse.json({ messages: msgs.map(({ _id, ...r }) => r) });
    }

    if (method === 'POST' && route === '/messages') {
      const me = await getCurrentUser();
      if (!me) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
      const { toEmail, text } = await request.json();
      if (!toEmail || !text) return NextResponse.json({ error: 'toEmail and text required' }, { status: 400 });
      const db = await getDb();
      const to = await db.collection('users').findOne({ email: toEmail.toLowerCase() });
      const toApp = await db.collection('applications').findOne({ email: toEmail.toLowerCase() });
      const toName = to?.name || toApp?.name || toEmail;
      const toPicture = to?.picture || '';
      const id = uuidv4();
      const doc = {
        _id: id, id,
        threadId: threadOf(me.email, toEmail),
        fromUserId: me.id, fromEmail: me.email, fromName: me.name, fromPicture: me.picture,
        toEmail: toEmail.toLowerCase(), toName, toPicture,
        text, readAt: null, sentAt: new Date(),
      };
      await db.collection('messages').insertOne(doc);
      const { _id, ...rest } = doc;
      return NextResponse.json(rest);
    }

    // ---------- ADMIN: LIVE ATTENDANCE ----------
    if (method === 'GET' && route === '/attendance/live') {
      const admin = await requireAdmin();
      if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      const db = await getDb();
      const [total, checkedIn, recent] = await Promise.all([
        db.collection('tickets').countDocuments(),
        db.collection('tickets').countDocuments({ checkedIn: true }),
        db.collection('tickets').find({ checkedIn: true }).sort({ checkedInAt: -1 }).limit(20).toArray(),
      ]);
      return NextResponse.json({
        total, checkedIn, notCheckedIn: total - checkedIn,
        rate: total ? Math.round((checkedIn / total) * 100) : 0,
        recent: recent.map(({ _id, ...r }) => r),
      });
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
