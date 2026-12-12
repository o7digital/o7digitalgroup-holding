import { execFile } from 'node:child_process';

const endpoint = '/api/olivia/chat';
const locales = new Set(['fr', 'en', 'es']);
const maxBodyBytes = 128 * 1024;
const context = [
  'This site presents o7 Digital Group and its consulting and development activity, o7 Digital Consulting.',
  'The group plans a U.S. holding company in San Diego, California. The headquarters is planned.',
  'Regional contacts cover the United States, Canada, Mexico and France.',
  'Our work includes web and e-commerce, WordPress to Astro migrations, SEO, automation and managed infrastructure.',
  'Our platforms are Olivia AI, Olivia One Mail, Olivia Control Center, o7 PulseCRM, o7 ERP and o7 Transport OS.',
  'For follow-up on this site, refer users to its Contact form or contact@o7digitalgroup.com.',
].join(' ');

const remoteChat = `docker exec -i olivia-v2 python -c '
import json
import os
import sys
import urllib.request

request = urllib.request.Request(
    "http://127.0.0.1:8000/chat",
    data=sys.stdin.buffer.read(),
    headers={
        "Content-Type": "application/json",
        "X-Olivia-Internal-Token": os.environ["OLIVIA_INTERNAL_TOKEN"],
    },
    method="POST",
)
with urllib.request.urlopen(request, timeout=35) as response:
    result = json.load(response)
    print(json.dumps({key: result.get(key) for key in ("reply", "clientCode", "mode")}))
'`;

function askVps(payload) {
  return new Promise((resolve, reject) => {
    const child = execFile('ssh', [
      '-o', 'BatchMode=yes',
      '-o', 'StrictHostKeyChecking=yes',
      '-o', 'ConnectTimeout=7',
      'o7-vps', remoteChat,
    ], { timeout: 45_000, maxBuffer: 64 * 1024 }, (error, stdout) => {
      if (error) {
        reject(error);
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.on('error', reject);
    child.stdin.end(JSON.stringify(payload));
  });
}

function json(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

async function receiveChat(request, response, next) {
  if (request.url !== endpoint) return next();
  const host = request.headers.host || '';
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress);
  if (!loopback || !/^(127\.0\.0\.1|localhost):\d+$/.test(host) || request.headers.origin !== `http://${host}`) {
    return json(response, 403, { error: 'Local preview origin required' });
  }
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { error: 'POST required' });
  }
  if (Number(request.headers['content-length']) > maxBodyBytes) {
    request.resume();
    return json(response, 413, { error: 'Message too large' });
  }

  const chunks = [];
  let length = 0;
  let body;
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > maxBodyBytes) {
        request.resume();
        return json(response, 413, { error: 'Message too large' });
      }
      chunks.push(chunk);
    }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return json(response, 400, { error: 'Invalid request' });
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 1600 || !locales.has(body.language) || body.consent !== true) {
    return json(response, 400, { error: 'A message, supported language and consent are required' });
  }
  const history = Array.isArray(body.history)
    ? body.history.slice(-12).filter(item =>
      (item?.role === 'user' || item?.role === 'assistant') &&
      typeof item.content === 'string' && item.content.trim(),
    ).map(({ role, content }) => ({ role, content: content.trim().slice(0, 1600) }))
    : [];

  try {
    const result = await askVps({
      clientCode: 'o7digital',
      language: body.language,
      source: 'o7digitalgroup-dev',
      message,
      history,
      metadata: {
        pageTitle: 'o7 Digital Group',
        pageUrl: 'https://www.o7digitalgroup.com/',
        pageContent: context,
        dataConsent: true,
      },
    });
    if (result.clientCode !== 'o7digital' || typeof result.reply !== 'string' || !result.reply.trim()) {
      return json(response, 502, { error: 'Unrecognized Olivia response' });
    }
    return json(response, 200, { reply: result.reply, mode: result.mode });
  } catch {
    return json(response, 502, { error: 'Olivia is temporarily unavailable' });
  }
}

export function oliviaPreview() {
  return {
    name: 'olivia-local-preview',
    configureServer(server) {
      server.middlewares.use(receiveChat);
    },
    configurePreviewServer(server) {
      server.middlewares.use(receiveChat);
    },
  };
}
