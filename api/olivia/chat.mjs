import { createOliviaGateway } from '../../san-diego/olivia-gateway.mjs';

export function POST(request) {
  return createOliviaGateway(process.env.OLIVIA_WIDGET_GATEWAY_KEY).chat(request);
}
