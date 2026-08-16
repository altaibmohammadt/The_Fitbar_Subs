import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest } from '../lib/apiRequest';

const originalFetch = globalThis.fetch;

const jsonResponse = (data: any, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => data,
});

before(() => {
  globalThis.fetch = (async () => {
    throw new Error('fetch not mocked for this test');
  }) as unknown as typeof fetch;
});

after(() => {
  globalThis.fetch = originalFetch;
});

test('apiRequest sends the bearer token', async () => {
  let captured: any;
  globalThis.fetch = (async (_url: any, opts: any) => {
    captured = { opts };
    return jsonResponse({ success: true, data: { ok: 1 } });
  }) as unknown as typeof fetch;

  await apiRequest({ url: '/api/x', method: 'GET', token: 'abc' });
  assert.equal(captured.opts.headers.Authorization, 'Bearer abc');
});

test('apiRequest posts JSON body with content-type', async () => {
  let captured: any;
  globalThis.fetch = (async (_url: any, opts: any) => {
    captured = { opts };
    return jsonResponse({ success: true, data: { ok: 1 } });
  }) as unknown as typeof fetch;

  await apiRequest({ url: '/api/x', method: 'POST', body: { a: 1 } });
  assert.equal(captured.opts.method, 'POST');
  assert.equal(captured.opts.body, JSON.stringify({ a: 1 }));
  assert.equal(captured.opts.headers['Content-Type'], 'application/json');
});

test('apiRequest omits the body for GET requests', async () => {
  let captured: any;
  globalThis.fetch = (async (_url: any, opts: any) => {
    captured = { opts };
    return jsonResponse({ success: true, data: { ok: 1 } });
  }) as unknown as typeof fetch;

  await apiRequest({ url: '/api/x', method: 'GET' });
  assert.equal(captured.opts.body, undefined);
});

test('apiRequest returns the error from non-ok responses', async () => {
  globalThis.fetch = (async () =>
    jsonResponse({ error: 'boom' }, false, 400)) as unknown as typeof fetch;

  const res = await apiRequest({ url: '/api/x', method: 'GET' });
  assert.equal(res.success, false);
  assert.equal(res.error, 'boom');
});

test('apiRequest returns a network error on fetch failure', async () => {
  globalThis.fetch = (async () => {
    throw new Error('network down');
  }) as unknown as typeof fetch;

  const res = await apiRequest({ url: '/api/x', method: 'GET' });
  assert.equal(res.success, false);
  assert.ok((res.error || '').toLowerCase().includes('network'));
});

test('apiRequest does not attach the auth header when no token', async () => {
  let captured: any;
  globalThis.fetch = (async (_url: any, opts: any) => {
    captured = { opts };
    return jsonResponse({ success: true, data: { ok: 1 } });
  }) as unknown as typeof fetch;

  await apiRequest({ url: '/api/x', method: 'GET' });
  assert.equal(captured.opts.headers.Authorization, undefined);
});
