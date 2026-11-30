#!/usr/bin/env python3
"""Bundle the static export (out/) into a single Cloudflare Worker module.

Used because this environment cannot reach the Pages asset-upload endpoint.
Output: dist-worker/worker.js. Deploy with scripts/deploy_worker.sh.
"""
import base64, json, os

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'out')
DIST = os.path.join(ROOT, 'dist-worker')
TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
    '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml',
}
SKIP = {'_headers', '_redirects'}

files = {}
for root, _, names in os.walk(OUT):
    for name in names:
        if name in SKIP:
            continue
        full = os.path.join(root, name)
        rel = '/' + os.path.relpath(full, OUT).replace(os.sep, '/')
        ext = os.path.splitext(name)[1].lower()
        data = open(full, 'rb').read()
        ctype = TYPES.get(ext, 'application/octet-stream')
        if ctype.startswith(('text/', 'application/json', 'image/svg', 'application/xml')):
            files[rel] = [ctype, 0, data.decode('utf-8')]
        else:
            files[rel] = [ctype, 1, base64.b64encode(data).decode()]

worker = """const FILES = %s;
const DEFAULT_LOCALE = 'km';
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function serve(path, status = 200) {
  const f = FILES[path];
  const headers = new Headers(SECURITY);
  headers.set('Content-Type', f[0]);
  // hashed build files never change; pages must revalidate so a deploy shows at once
  headers.set('Cache-Control', path.startsWith('/_next/static/')
    ? 'public, max-age=31536000, immutable'
    : /[.](html|txt|xml)$/.test(path) ? 'no-cache' : 'public, max-age=3600');
  return new Response(f[1] ? b64(f[2]) : f[2], { status, headers });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path === '/') return Response.redirect(`${url.origin}/${DEFAULT_LOCALE}/`, 302);
    if (FILES[path]) return serve(path);
    if (path.endsWith('/') && FILES[path + 'index.html']) return serve(path + 'index.html');
    if (!path.endsWith('/') && FILES[path + '/index.html']) {
      return Response.redirect(`${url.origin}${path}/${url.search}`, 301);
    }
    return serve('/404.html', 404);
  },
};
""" % json.dumps(files, ensure_ascii=False)

os.makedirs(DIST, exist_ok=True)
open(os.path.join(DIST, 'worker.js'), 'w', encoding='utf-8').write(worker)
print(f"{len(files)} files bundled, {len(worker.encode())/1024:.0f} KB")
