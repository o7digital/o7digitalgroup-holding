import { createOliviaGateway } from '../../san-diego/olivia-gateway.mjs';

export function GET(request) {
  return createOliviaGateway(process.env.OLIVIA_WIDGET_GATEWAY_KEY).status(request);
}
