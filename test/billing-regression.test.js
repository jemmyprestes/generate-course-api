import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import checkout from '../api/create-checkout-session.js';
import startGeneration from '../api/start-generation.js';
import generateTest from '../api/generate-test.js';
import processGeneration from '../api/process-generation.js';
import { PRODUCTS, rawBody } from '../lib/billing.js';

const uid = '00000000-0000-4000-8000-000000000001';
const oid = '00000000-0000-4000-8000-000000000003';
const cid = '00000000-0000-4000-8000-000000000004';
const rid = '00000000-0000-4000-8000-000000000005';
const json = (value, status = 200) => new Response(JSON.stringify(value), { status });
function response() {
  return { code: 200, setHeader() {}, status(code) { this.code = code; return this; },
    json(data) { this.data = data; return this; }, end() { return this; } };
}
function setup(t) {
  const savedEnv = { ...process.env };
  const savedFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = savedFetch;
    for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key];
    Object.assign(process.env, savedEnv);
  });
  Object.assign(process.env, { BILLING_SANDBOX: 'true', STRIPE_SECRET_KEY: 'sk_test_fixture',
    SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture' });
  delete process.env.VERCEL_ENV;
  delete process.env.BILLING_ENFORCED;
}

test('all three products use the server catalog and supported Stripe request contract', async t => {
  setup(t);
  for (const [product, item] of Object.entries(PRODUCTS)) {
    let order; let params; let stripeHeaders;
    globalThis.fetch = async (url, options = {}) => {
      url = String(url);
      if (url.endsWith('/auth/v1/user')) return json({ id: uid });
      if (url.includes('/courses?')) return json([{ id: cid, user_id: uid }]);
      if (url.includes('/prices/')) return json({ active: true, livemode: false, currency: 'eur',
        unit_amount: item.amount, type: product === 'plus' ? 'recurring' : 'one_time',
        ...(product === 'plus' ? { recurring: { interval: 'month', interval_count: 1 } } : {}) });
      if (url.includes('billing_create_order')) { order = JSON.parse(options.body); return json({ id: oid }); }
      if (url.endsWith('/checkout/sessions')) {
        params = new URLSearchParams(options.body); stripeHeaders = options.headers;
        return json({ id: 'cs_test_fixture', livemode: false, url: 'https://checkout.stripe.com/c/pay/fixture' });
      }
      if (url.includes('billing_attach_session')) return json(null);
      throw new Error(`Unexpected request: ${url}`);
    };
    const res = response();
    await checkout({ method: 'POST', headers: { authorization: 'Bearer fixture' },
      body: { product, requestId: rid, ...(product === 'certificate' ? { courseId: cid } : {}) } }, res);
    assert.equal(res.code, 200);
    assert.equal(order.p_user_id, uid);
    assert.equal(order.p_product, product);
    assert.equal(order.p_course_id, product === 'certificate' ? cid : null);
    assert.equal(params.get('mode'), item.mode);
    assert.equal(params.get('line_items[0][price]'), item.price);
    assert.equal(params.get('allowed_payment_method_types[0]'), 'card');
    assert.equal(params.has('payment_method_types[0]'), false);
    assert.equal(stripeHeaders['Stripe-Version'], '2026-11-18.endive');
    assert.equal(stripeHeaders['Idempotency-Key'], `elearn-sandbox-${oid}`);
    assert.match(params.get('integration_identifier'), /^elearn_sandbox_[a-z]{8}$/);
    assert.equal(params.get('subscription_data[metadata][user_id]'), product === 'plus' ? uid : null);
  }
});

test('foreign certificates and mismatched catalog prices cannot create orders', async t => {
  setup(t);
  let orders = 0;
  let price = { active: true, livemode: false, currency: 'eur', unit_amount: 699, type: 'one_time' };
  globalThis.fetch = async url => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return json({ id: uid });
    if (url.includes('/courses?')) return json([]);
    if (url.includes('/prices/')) return json(price);
    orders++;
    throw new Error('Must not create an order or contact Checkout');
  };
  const req = { method: 'POST', headers: { authorization: 'Bearer fixture' },
    body: { product: 'certificate', courseId: cid, requestId: rid } };
  let res = response(); await checkout(req, res); assert.equal(res.code, 404);
  for (const invalid of [{ currency: 'usd' }, { unit_amount: 1 }, { livemode: true }, { active: false }]) {
    price = { active: true, livemode: false, currency: 'eur', unit_amount: 699, type: 'one_time', ...invalid };
    res = response();
    await checkout({ ...req, body: { product: 'course', requestId: rid } }, res);
    assert.equal(res.code, 503);
  }
  assert.equal(orders, 0);
});

test('generation retains the existing RPC with billing disabled and returns payment required only when enforced', async t => {
  setup(t);
  const paths = []; let deny = false; let payload;
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/auth/v1/user')) return json({ id: uid });
    paths.push(new URL(url).pathname);
    payload = JSON.parse(options.body);
    return deny ? json({ message: 'BILLING_PAYMENT_REQUIRED' }, 400) : json({ jobId: oid, created: true });
  };
  const req = { method: 'POST', headers: { authorization: 'Bearer fixture' }, body: { topic: ' Teste ', modules: 6, userId: rid } };
  let res = response(); await startGeneration(req, res);
  assert.equal(res.code, 201);
  assert.equal(paths[0], '/rest/v1/rpc/start_or_resume_course_generation');
  assert.equal(payload.p_user_id, uid);
  assert.equal(payload.p_request_data.topic, 'Teste');
  process.env.BILLING_ENFORCED = 'true'; deny = true;
  res = response(); await startGeneration(req, res);
  assert.equal(res.code, 402);
  assert.equal(paths[1], '/rest/v1/rpc/billing_start_generation');
  assert.equal(payload.p_user_id, uid);
});

test('webhook size limit applies to buffers and streams without reserializing bytes', async () => {
  const raw = Buffer.from(' {"a": 1}\n');
  assert.equal(await rawBody({ body: raw }), raw);
  assert.deepEqual(await rawBody(Readable.from([raw.subarray(0, 3), raw.subarray(3)])), raw);
  const lazyRequest = Readable.from([raw]);
  Object.defineProperty(lazyRequest, 'body', { get() { throw new Error('Lazy parser must not consume signed bytes'); } });
  assert.deepEqual(await rawBody(lazyRequest), raw);
  const oversized = Buffer.alloc(1024 * 1024 + 1);
  await assert.rejects(rawBody({ body: oversized }), error => error.status === 413);
  await assert.rejects(rawBody(Readable.from([oversized])), error => error.status === 413);
});

test('assessments use owned persisted jsonb content, supporting HTML and objects', async t => {
  setup(t);
  process.env.BILLING_ENFORCED = 'true';
  process.env.OPENAI_API_KEY = 'fixture';
  let saved; let prompt; let attempts; let bindings;
  globalThis.fetch = async (url, options = {}) => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return json({ id: uid });
    if (url.includes('/courses?')) return json([{ id: cid, user_id: uid, content: saved }]);
    if (url.includes('billing_reserve_test_attempt')) { attempts++; return json(null); }
    if (url.includes('/chat/completions')) {
      prompt = JSON.stringify(JSON.parse(options.body).messages);
      return json({ choices: [{ message: { content: JSON.stringify({ questions: Array.from({ length: 10 }, () => ({
        question: 'Pergunta de teste?', options: ['A', 'B', 'C', 'D'], correctAnswer: 0
      })) }) } }] });
    }
    if (url.includes('/billing_test_bindings')) { bindings = JSON.parse(options.body); return json(null); }
    if (url.includes('/course_test_keys')) return json(null);
    throw new Error(`Unexpected request: ${url}`);
  };
  for (const content of ['<p>Conteúdo persistido</p>', { modules: [{ title: 'Conteúdo persistido' }] }]) {
    saved = content; attempts = 0;
    const res = response();
    await generateTest({ method: 'POST', headers: { authorization: 'Bearer fixture' },
      body: JSON.stringify({ courseId: cid, content: 'FORGED_CLIENT_CONTENT' }) }, res);
    assert.equal(res.code, 200);
    assert.match(prompt, /Conteúdo persistido/);
    assert.doesNotMatch(prompt, /FORGED_CLIENT_CONTENT/);
    assert.equal(attempts, 1);
    assert.equal(bindings.course_id, cid);
    assert.equal(bindings.user_id, uid);
  }
  for (const content of [null, {}, [], '', 42]) {
    saved = content; attempts = 0;
    const res = response();
    await generateTest({ method: 'POST', headers: { authorization: 'Bearer fixture' }, body: { courseId: cid } }, res);
    assert.equal(res.code, 503);
    assert.equal(attempts, 0);
  }
});

test('generation accepts a 204 void billing RPC before reaching the AI provider', async t => {
  setup(t); process.env.BILLING_ENFORCED = 'true'; process.env.OPENAI_API_KEY = 'fixture';
  let aiCalls = 0;
  const savedError = console.error; console.error = () => {}; t.after(() => console.error = savedError);
  globalThis.fetch = async url => {
    url = String(url);
    if (url.endsWith('/auth/v1/user')) return json({ id: uid });
    if (url.includes('/course_generation_jobs?')) return json([{ id: oid, user_id: uid, topic: 'QA',
      status: 'processing', total_modules: 4, completed_modules: 0, request_data: {}, generated_modules: [] }]);
    if (url.endsWith('/claim_course_plan')) return json(rid);
    if (url.endsWith('/billing_reserve_generation_attempt')) return new Response(null, { status: 204 });
    if (url === 'https://api.openai.com/v1/responses') { aiCalls++; return json({ error: { message: 'Fixture provider unavailable' } }, 503); }
    if (url.endsWith('/fail_course_generation_step')) return json(true);
    throw new Error(`Unexpected request: ${url}`);
  };
  const res = response();
  await processGeneration({ method: 'POST', headers: { authorization: 'Bearer fixture' }, body: { jobId: oid } }, res);
  assert.equal(aiCalls, 1);
  assert.equal(res.code, 503);
  assert.equal(res.data.error, 'Não foi possível gerar o plano.');
});
