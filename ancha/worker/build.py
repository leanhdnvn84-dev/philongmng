# Builds worker/dist/: worker.mjs (entry + embedded static site from app/) and api.js.
import os, json, base64, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'app')
TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
         '.webmanifest': 'application/manifest+json'}
files = {}
for root, dirs, names in os.walk(APP):
    dirs[:] = [d for d in dirs if d not in ('supabase',)]
    for n in names:
        ext = os.path.splitext(n)[1]
        if ext not in TYPES or '.bak.' in n or '.v1.' in n:
            continue
        full = os.path.join(root, n)
        rel = '/' + os.path.relpath(full, APP).replace(os.sep, '/')
        data = open(full, 'rb').read()
        files[rel] = {'ct': TYPES[ext], 'b64': base64.b64encode(data).decode(), 'etag': '"' + hashlib.sha256(data).hexdigest()[:16] + '"'}
entry = open(os.path.join(HERE, 'entry.js'), encoding='utf-8').read().replace('__FILES__', json.dumps(files))
os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
open(os.path.join(HERE, 'dist', 'worker.mjs'), 'w', encoding='utf-8').write(entry)
open(os.path.join(HERE, 'dist', 'api.js'), 'w', encoding='utf-8').write(open(os.path.join(HERE, 'api.js'), encoding='utf-8').read())
print('built', len(entry), 'bytes;', len(files), 'files:', ', '.join(sorted(files)))
