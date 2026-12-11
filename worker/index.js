// Worker entry: /api/* goes to the API, everything else to the static files in public/.
import { handleApi } from './api.js';
import { runDue } from './contracts.js';

const SECURITY = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(self), geolocation=(self), microphone=()'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const res = url.pathname.startsWith('/api/') ? await handleApi(request, env) : await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
    return out;
  },
  // daily (wrangler.toml [triggers]): create the maintenance visits that are due
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runDue(env, 'system:cron'));
  }
};
