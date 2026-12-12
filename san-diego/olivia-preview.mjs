import { Readable } from 'node:stream';
import { createOliviaGateway } from './olivia-gateway.mjs';

async function receiveChat(request, response, next) {
  const match = /^\/api\/olivia\/(status|chat)\/?$/.exec(request.url);
  if (!match) return next();
  const host = request.headers.host || '';
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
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
  const output = await createOliviaGateway(process.env.OLIVIA_WIDGET_GATEWAY_KEY)[action](webRequest);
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
