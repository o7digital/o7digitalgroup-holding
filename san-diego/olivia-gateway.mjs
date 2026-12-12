import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const upstreamUrl = 'https://olivia.o7digitalgroup.com/o7digitalgroup/';
const site = 'o7digitalgroup';
const locales = new Set(['fr', 'en', 'es']);
const maxBodyBytes = 64 * 1024;
const maxMessageLength = 1600;
const sessionCookie = 'o7_olivia_session';
const sessionSeconds = 3600;

function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

function sameOrigin(request, required = false) {
  const origin = request.headers.get('origin');
  return request.headers.get('sec-fetch-site') !== 'cross-site' &&
    (origin ? origin === new URL(request.url).origin : !required);
}

async function readJson(request) {
  if (Number(request.headers.get('content-length')) > maxBodyBytes) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const chunks = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxBodyBytes) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-12).filter(item =>
    ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string' && item.content.trim(),
  ).map(({ role, content }) => ({ role, content: content.trim().slice(0, maxMessageLength) }));
}

function session(request, sign) {
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)o7_olivia_session=([a-f0-9.]+)/)?.[1] || '';
  const [id, expires, signature] = token.split('.');
  const now = Math.floor(Date.now() / 1000);
  if (/^[a-f0-9]{32}$/.test(id) && /^\d{10}$/.test(expires) &&
      Number(expires) > now && Number(expires) <= now + sessionSeconds &&
      /^[a-f0-9]{64}$/.test(signature) &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(sign(`session:${id}.${expires}`)))) {
    return { id, headers: {} };
  }

  const visitor = randomBytes(16).toString('hex');
  const value = `${visitor}.${now + sessionSeconds}`;
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return {
    id: visitor,
    headers: { 'Set-Cookie': `${sessionCookie}=${value}.${sign('session:' + value)}; Path=/api/olivia; Max-Age=${sessionSeconds}; HttpOnly; SameSite=Strict${secure}` },
  };
}

export function createOliviaGateway(key, fetchUpstream = fetch) {
  const sign = value => createHmac('sha256', key).update(value).digest('hex');
  const configured = typeof key === 'string' && key.length >= 43;
  const unavailable = () => json({ error: 'Olivia is temporarily unavailable' }, 503);
  const reportFailure = (action, problem) => console.error('Olivia gateway:', action, problem);

  async function status(request) {
    if (!sameOrigin(request)) return json({ error: 'Invalid origin' }, 403);
    if (!configured) return json({ available: false }, 503);
    try {
      const response = await fetchUpstream(upstreamUrl + 'health', {
        redirect: 'error', signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return json({ available: false }, 503);
      const health = await response.json();
      if (health.status !== 'ok' || health.site !== site || health.provider_configured !== true ||
          !/^3\.6\.\d+$/.test(health.version)) return json({ available: false }, 503);
      return json({ available: true, version: health.version });
    } catch (error) {
      reportFailure('health', error.name);
      return json({ available: false }, 503);
    }
  }

  async function chat(request) {
    if (!sameOrigin(request, true)) return json({ error: 'Invalid origin' }, 403);
    if (!configured) return unavailable();
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
      return json({ error: 'JSON required' }, 415);
    }
    let body;
    try {
      body = await readJson(request);
    } catch (error) {
      return error instanceof RangeError
        ? json({ error: 'Request too large' }, 413)
        : json({ error: 'Invalid JSON' }, 400);
    }
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > maxMessageLength || !locales.has(body.language) || body.consent !== true) {
      return json({ error: 'A message, locale and consent are required' }, 400);
    }

    const visitor = session(request, sign);
    const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() || visitor.id;
    try {
      const response = await fetchUpstream(upstreamUrl + 'chat', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(48000),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          message, language: body.language, history: cleanHistory(body.history), consent: true,
          session_id: visitor.id, client_hash: sign('ip:' + ip),
        }),
      });
      if (!response.ok) {
        if (response.status === 429) return json({ error: 'Please wait before trying again' }, 429, visitor.headers);
        reportFailure('chat', response.status);
        return unavailable();
      }
      const data = await response.json();
      if (data.clientCode !== site || !/^3\.6\.\d+$/.test(data.version) ||
          typeof data.reply !== 'string' || !data.reply.trim() || data.reply.length > 16000) {
        reportFailure('chat', 'unexpected upstream response');
        return unavailable();
      }
      return json({ reply: data.reply, version: data.version }, 200, visitor.headers);
    } catch (error) {
      reportFailure('chat', error.name);
      return unavailable();
    }
  }

  return { status, chat };
}
