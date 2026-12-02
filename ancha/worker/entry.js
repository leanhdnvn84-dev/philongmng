import { handleApi } from './api.js';
// __FILES__ is replaced at build time with the static site (HTML, CSS, JS, manifests).
const FILES = __FILES__;
const PAGES = { '/': '/index.html', '/store': '/store.html', '/admin': '/admin.html', '/rider': '/rider.html', '/privacy': '/privacy.html', '/terms': '/terms.html' };
const SECURITY = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY' };

const DECODED = new Map();      // decode each embedded file once per Worker instance, not on every request
function bytes(path, f) {
  let b = DECODED.get(path);
  if (!b) { b = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0)); DECODED.set(path, b); }
  return b;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);

    // photos and icons live in R2 (bucket ancha-media)
    if (url.pathname.startsWith('/media/') || url.pathname.startsWith('/icons/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
      const key = url.pathname.startsWith('/media/') ? decodeURIComponent(url.pathname.slice(7)) : 'icons/' + decodeURIComponent(url.pathname.slice(7));
      if (!/^[A-Za-z0-9/._-]+$/.test(key) || key.includes('..') || !env.MEDIA) return new Response('Not found', { status: 404 });
      const obj = await env.MEDIA.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      return new Response(obj.body, { headers: { ...SECURITY, 'content-type': (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream', 'cache-control': 'public, max-age=86400', etag: obj.httpEtag } });
    }

    const path = PAGES[url.pathname] || url.pathname;
    const f = FILES[path];
    if (!f) return new Response('Not found', { status: 404, headers: SECURITY });
    // the library never changes at this path; everything else is checked on each visit but only re-sent when it changed (ETag)
    const headers = { ...SECURITY, 'content-type': f.ct, etag: f.etag,
      'cache-control': path.startsWith('/vendor/') ? 'public, max-age=2592000, immutable' : 'no-cache' };
    if (path === '/sw.js') headers['service-worker-allowed'] = '/';
    const inm = request.headers.get('if-none-match');
    if (inm && inm.split(',').map((s) => s.trim().replace(/^W\//, '')).includes(f.etag)) return new Response(null, { status: 304, headers });
    return new Response(bytes(path, f), { headers });
  }
};
