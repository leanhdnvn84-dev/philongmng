#!/usr/bin/env python3
"""Upload the static build (out/) to Cloudflare Pages via the direct-upload API.

Normal machines can simply run:  npx wrangler pages deploy out --project-name an-cha
This script is a fallback for environments where wrangler's asset-upload step
is blocked. Needs CLOUDFLARE_ACCOUNT_ID and (outside a credential proxy)
CLOUDFLARE_API_TOKEN.
"""
import hashlib, json, os, subprocess, sys, tempfile

ACCOUNT = os.environ['CLOUDFLARE_ACCOUNT_ID']
PROJECT = os.environ.get('PAGES_PROJECT', 'an-cha')
BRANCH = os.environ.get('PAGES_BRANCH', 'main')
OUT = os.path.join(os.path.dirname(__file__), '..', 'out')

manifest, form = {}, []
for root, _, files in os.walk(OUT):
    for name in files:
        full = os.path.join(root, name)
        rel = '/' + os.path.relpath(full, OUT).replace(os.sep, '/')
        if name in ('_headers', '_redirects'):
            form += ['-F', f'{name}=@{full}']
            continue
        digest = hashlib.md5(open(full, 'rb').read() + rel.encode()).hexdigest()
        manifest[rel] = digest
        form += ['-F', f'{digest}=@{full}']

with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
    json.dump(manifest, f)

cmd = ['curl', '-sS', '-X', 'POST',
       f'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/pages/projects/{PROJECT}/deployments',
       '-F', f'manifest=<{f.name}', '-F', f'branch={BRANCH}', *form]
if os.environ.get('CLOUDFLARE_API_TOKEN'):
    cmd[3:3] = ['-H', f"Authorization: Bearer {os.environ['CLOUDFLARE_API_TOKEN']}"]
res = json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)
if not res.get('success'):
    sys.exit(f"Deploy failed: {res.get('errors')}")
print(f"{len(manifest)} files → {res['result']['url']}")
