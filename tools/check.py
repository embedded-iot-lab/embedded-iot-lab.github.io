#!/usr/bin/env python3
"""Run before every publish: python3 tools/check.py   (needs node). Exit code 1 means: do not publish.
Checks the stable copy (root) and the experimental one (beta/). Changes go to beta/ first: see tools/CHANNELS.md"""
import base64, glob, hashlib, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
if len(sys.argv) < 2: sys.exit(max(subprocess.run([sys.executable, __file__, x]).returncode for x in ('.', 'beta')))
os.chdir(os.path.join(ROOT, sys.argv[1])); print('beta:' if sys.argv[1] == 'beta' else 'stable:', end=' ', flush=True)
bad, rd = [], lambda f: open(f, encoding='utf-8').read()
tmp = tempfile.mkdtemp()
for f in sorted(glob.glob('*.js')):
    t = os.path.join(tmp, 'x.mjs'); shutil.copy(f, t)
    if subprocess.run(['node', '--check', t], capture_output=True).returncode: bad.append(f'{f}: syntax error')
csp = {}
for f in sorted(glob.glob('*.html') + glob.glob('*.js')):
    if re.search(r'^(<{7} |>{7} )', rd(f), re.M): bad.append(f'{f}: conflict markers')
for f in sorted(glob.glob('*.html')):
    s = rd(f); m = re.search(r'Content-Security-Policy" content="([^"]*)"', s)
    if not m: bad.append(f'{f}: no Content-Security-Policy'); continue
    csp[f] = m[1]
    for x in re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>', s, re.S):
        if base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() not in m[1]: bad.append(f'{f}: inline script changed, its hash is not in the policy')
allow = ' '.join(csp.values())
for f in sorted(glob.glob('*.js')):
    for h in set(re.findall(r'(?:fetch\(|\.src=)["`](https://[a-z0-9.-]+)', rd(f))):
        if h not in allow: bad.append(f'{f}: {h} is not in the policy')
sw = rd('sw.js'); lst = re.findall(r'"([\w./-]+\.(?:js|mjs|html|json|bin|css|woff2|svg|png|webmanifest))"', sw)
bad += [f'sw.js: {x} is missing' for x in lst if not os.path.exists(x)]
bad += [f'sw.js: {f} is not kept for offline use' for f in glob.glob('*.js') + glob.glob('*.html') if f not in lst + ['sw.js', 'index.html']]
bad += [f'{f}: stray picture' for f in glob.glob('*.png') if f not in ('icon-192.png', 'icon-512.png')]
# contents of the offline files: an update downloads only what changed. This file is written here, publish it with the rest.
import json
new = json.dumps({x: hashlib.sha256(open(x, 'rb').read()).hexdigest()[:16] for x in lst if os.path.exists(x)}, separators=(',', ':'))
if not os.path.exists('sw-hash.json') or rd('sw-hash.json') != new: open('sw-hash.json', 'w').write(new); print('sw-hash.json written: add it to the commit')
# JOINS: calls between files that a file rebuilt from an older copy silently loses. Add yours; remove one only when the feature goes.
JOINS = {
    'road-burst.js': ['hallShot?.(', 'hallShots?.link('], 'safety-cars.js': ['hallShots?.top(', 'hallShots?.plate(', 'hallRec?.on'],
    'road-view.js': ['hallRec?.frame?.('], 'safety.js': ['hallRec?.see(', 'hallId?.', 'hallAct?.', 'hallCars?.'], 'safety-rec.js': ['hallRec=', 'hallShots'],
    'safety-core.js': ['safety-contact.js', 'safety-strike.js'], 'account.html': ['devices.js'], 'courses.js': ['attendance.js', 'timetable.js', 'record.js'],
    'safety.html': ['road-shots.js', 'safety-rec.js', 'road-burst.js', 'safety-drive.js']}
if os.path.exists('cam-health.js'): JOINS.update({'main.js': ['hallHealth?.see(', 'hallHealth?.end('], 'worker.js': ['blind=!!']})
if os.path.exists('ops-log.js'): JOINS['main.js'] += ['hallOps?.(', 'hallRemoved?.(', 'hallAnon?.(', 'hallOlder?.deleting', 'hallLeave?.take', 'hallPlan?.(', 'hallStop?.(']; JOINS['worker.js'] += ['e.shade', 'headIn(n)', 'this.chair(', 'nb(']
for f, need in JOINS.items():
    s = rd(f) if os.path.exists(f) else ''
    bad += [f'{f}: "{x}" is gone; was this file rebuilt from an older copy?' for x in need if x not in s]
if sys.argv[1] != 'beta':
    old = json.load(open('tools/stable.json'))['files']
    ch = [f for f, h in old.items() if not os.path.exists(f) or hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16] != h]
    ch += [f for f in glob.glob('*.js') + glob.glob('*.html') + glob.glob('*.bin') if f not in old]
    if ch: bad.append('the stable copy was changed directly: ' + ', '.join(ch) + '. Make the change in beta/ and publish it there; tools/promote.py moves it to all users once the owner agrees. See tools/CHANNELS.md')
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
