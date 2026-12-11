// API router: /api/<area>/...  Every handler throws RuleError for broken rules; turned into JSON here.
import { authRoute } from './auth.js';
import { publicRoute } from './jobs.js';
import { RuleError, fail, json } from './lib.js';
import { officeRoute } from './office.js';
import { techRoute } from './tech.js';

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  try {
    // state-changing calls from a browser must come from this site (cookies are SameSite=Strict as well)
    if (request.method !== 'GET') {
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) return fail(403, 'bad_origin');
    }
    if (parts[0] === 'auth') return await authRoute(request, env, parts);
    if (parts[0] === 'office') return await officeRoute(request, env, parts);
    if (parts[0] === 'tech') return await techRoute(request, env, parts);
    if (parts[0] === 'health') return json({ ok: true });
    return await publicRoute(request, env, parts);
  } catch (e) {
    if (e instanceof RuleError) return fail(e.status, e.key, e.extra);
    console.error('api error', request.method, url.pathname, e && e.stack);
    return fail(500, 'server_error');
  }
}
