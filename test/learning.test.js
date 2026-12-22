import test from 'node:test';
import assert from 'node:assert/strict';
import learning from '../api/learning.js';
import { buildSlides } from '../preview/presentation.js';
const uid = '00000000-0000-4000-8000-000000000001';
const cid = '00000000-0000-4000-8000-000000000002';
const response = () => ({ statusCode: 200, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(value) { this.data = value; return this; }, end() {} });
test('learning API requires identity and scopes both courses and presentations to the owner', async t => {
  const savedFetch = globalThis.fetch, savedEnv = { ...process.env };
  t.after(() => { globalThis.fetch = savedFetch; for (const k of Object.keys(process.env)) if (!(k in savedEnv)) delete process.env[k]; Object.assign(process.env, savedEnv); });
  Object.assign(process.env, { SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture' });
  const paths = []; let foreign = false;
  globalThis.fetch = async url => {
    paths.push(url); if (url.endsWith('/auth/v1/user')) return Response.json({ id: uid });
    assert.ok(url.includes(`user_id=eq.${uid}`));
    if (url.includes('/courses?')) return Response.json(foreign ? [] : [{ id: cid, title: '<script>untrusted</script>' }]);
    if (url.includes('/course_generation_jobs?')) return Response.json([]);
    throw new Error('Unexpected request');
  };
  const missing = response(); await learning({ method: 'GET', url: '/api/learning', headers: {} }, missing); assert.equal(missing.statusCode, 401); assert.equal(paths.length, 0);
  const list = response(); await learning({ method: 'GET', url: '/api/learning', headers: { authorization: 'Bearer fixture' } }, list); assert.equal(list.statusCode, 200); assert.equal(list.data.courses.length, 1);
  foreign = true; const denied = response(); await learning({ method: 'GET', url: `/api/learning?courseId=${cid}`, headers: { authorization: 'Bearer fixture' } }, denied); assert.equal(denied.statusCode, 404);
  const invalid = response(); await learning({ method: 'GET', url: '/api/learning?courseId=not-a-uuid', headers: { authorization: 'Bearer fixture' } }, invalid); assert.equal(invalid.statusCode, 400);
});
test('presentation preserves lesson and example content without treating generated markup as DOM', () => {
  const paragraphs = ['first', '<script>alert(1)</script>', 'last'];
  const modules = [{ title: 'Module', summary: 'Summary', lessons: [{ title: 'Lesson', objective: 'Objective', content: paragraphs, example: ['Try it'], visualExample: { enabled: true, title: 'Diagram', description: 'Details', steps: [{ label: 'Action', description: 'Result' }], columns: [], annotations: [], dialogue: [] } }] }];
  const slides = buildSlides({ title: 'Test' }, { nextSteps: 'Continue' }, modules);
  assert.deepEqual(slides.filter(s => s.kind === 'lesson').flatMap(s => s.paragraphs), paragraphs);
  assert.ok(slides.some(s => s.paragraphs.includes('Try it')));
  assert.ok(slides.some(s => s.paragraphs.includes('Action — Result')));
  assert.equal(new Set(slides.map(s => s.id)).size, slides.length);
  assert.ok(slides.every(s => !s.video));
});
