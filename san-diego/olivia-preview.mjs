import { execFile } from 'node:child_process';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';
import { createOliviaGateway } from './olivia-gateway.mjs';

const execFileAsync = promisify(execFile);
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
let localGateway;

function previewGateway() {
  if (process.env.OLIVIA_WIDGET_GATEWAY_KEY) {
    return createOliviaGateway(process.env.OLIVIA_WIDGET_GATEWAY_KEY);
  }
  if (!localGateway) {
    localGateway = execFileAsync('ssh', [
      '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=4', '-o', 'StrictHostKeyChecking=yes',
      'o7-vps', "sed -n 's/^OLIVIA_WIDGET_GATEWAY_KEY=//p' /opt/o7/apps/o7digitalgroup-olivia36/.env",
    ], { timeout: 5000, maxBuffer: 1024 }).then(({ stdout }) => {
      const key = stdout.trim();
      if (!/^[A-Za-z0-9_-]{43,128}$/.test(key)) throw new Error('Invalid preview credential');
      return createOliviaGateway(key);
    }).catch(() => {
      localGateway = undefined;
      return createOliviaGateway();
    });
  }
  return localGateway;
}

async function receiveChat(request, response, next) {
  const match = /^\/api\/olivia\/(status|chat)\/?$/.exec(request.url);
  if (!match) return next();
  const host = request.headers.host || '';
  const origin = request.headers.origin;
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host) ||
      !loopbackAddresses.has(request.socket.remoteAddress) ||
      request.headers['sec-fetch-site'] === 'cross-site' ||
      (origin && origin !== `http://${host}`)) {
    response.writeHead(403).end();
    return;
  }
  const action = match[1];
  if (request.method !== (action === 'status' ? 'GET' : 'POST')) {
    response.writeHead(405).end();
    return;
  }
  const body = request.method === 'POST' ? Readable.toWeb(request) : undefined;
  const webRequest = new Request(`http://${host}${request.url}`, {
    method: request.method, headers: request.headers, body, duplex: 'half',
  });
  const gateway = await previewGateway();
  const output = await gateway[action](webRequest);
  response.writeHead(output.status, Object.fromEntries(output.headers));
  response.end(await output.text());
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
