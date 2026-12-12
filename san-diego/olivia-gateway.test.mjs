import assert from 'node:assert/strict';
import test from 'node:test';
import { createOliviaGateway } from './olivia-gateway.mjs';

const origin = 'https://o7-group.test';
const key = 'test-key-'.repeat(6);
const reply = { reply: 'Bonjour.', clientCode: 'o7digitalgroup', version: '3.6.0' };
const message = { message: ' Bonjour ', language: 'fr', consent: true };

function request(body = message, headers = {}) {
  return new Request(origin + '/api/olivia/chat/', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

test('chat forwards only site-scoped data and reuses a signed browser session', async () => {
  const calls = [];
  const gateway = createOliviaGateway(key, async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    return Response.json(reply);
  });
  const first = await gateway.chat(request({
    ...message, clientCode: 'another-site', session_id: 'visitor',
    history: [{ role: 'system', content: 'not allowed' }, { role: 'assistant', content: ' Hi ' }],
  }, { 'x-vercel-forwarded-for': '192.0.2.1' }));
  assert.deepEqual(await first.json(), { reply: 'Bonjour.', version: '3.6.0' });
  const cookie = first.headers.get('Set-Cookie');
  assert.match(cookie, /HttpOnly; SameSite=Strict; Secure/);
  assert.equal((await gateway.chat(request(message, { Cookie: cookie.split(';')[0] }))).status, 200);
  assert.equal(calls[0].url, 'https://olivia.o7digitalgroup.com/o7digitalgroup/chat');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ' + key);
  assert.equal(calls[0].body.session_id, calls[1].body.session_id);
  assert.match(calls[0].body.client_hash, /^[a-f0-9]{64}$/);
  assert.deepEqual(calls[0].body.history, [{ role: 'assistant', content: 'Hi' }]);
  assert.equal(calls[0].body.clientCode, undefined);
  assert.equal(calls[0].body.message, 'Bonjour');
});

test('invalid origin, consent and body size do not contact the VPS', async () => {
  let upstreamCalls = 0;
  const gateway = createOliviaGateway(key, () => { upstreamCalls++; });
  assert.equal((await gateway.chat(request(message, { Origin: 'https://elsewhere.test' }))).status, 403);
  assert.equal((await gateway.chat(request({ ...message, consent: false }))).status, 400);
  assert.equal((await gateway.chat(request({ ...message, language: 'de' }))).status, 400);
  assert.equal((await gateway.chat(request({ ...message, message: 'x'.repeat(65536) }))).status, 413);
  assert.equal(upstreamCalls, 0);
});

test('availability only accepts the intended v3.6 service', async () => {
  const publicRequest = new Request(origin + '/api/olivia/status/');
  const health = { status: 'ok', provider_configured: true, site: 'o7digitalgroup' };
  const gateway = createOliviaGateway(key, async () => Response.json({ ...health, version: '3.6.2' }));
  assert.deepEqual(await (await gateway.status(publicRequest)).json(), { available: true, version: '3.6.2' });
  const olderGateway = createOliviaGateway(key, async () => Response.json({ ...health, version: '3.5.0' }));
  assert.equal((await olderGateway.status(publicRequest)).status, 503);
  const wrongSite = createOliviaGateway(key, async () => Response.json({ ...reply, clientCode: 'another-site' }));
  assert.equal((await wrongSite.chat(request())).status, 503);
});
