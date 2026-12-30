#!/usr/bin/env python3
"""Moves the experimental copy to everyone: python3 tools/promote.py
beta/ is where every change is made and published first. The root of the repository is the stable copy that all users open.
Only the owner decides when beta/ becomes stable."""
import hashlib, json, os, re, shutil, subprocess, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
KEEP = {'beta', 'tools', 'drone-lab', 'concrete-lab', 'maps', '.git', '.github', '.gitignore', '.nojekyll', 'README.md', 'LICENSE.txt', 'THIRD-PARTY.txt'}
if subprocess.run([sys.executable, 'tools/check.py', 'beta']).returncode: sys.exit('beta/ has faults: nothing was moved')
gone = [x for x in os.listdir('.') if x not in KEEP and not os.path.exists('beta/' + x)]
for x in gone: shutil.rmtree(x) if os.path.isdir(x) else os.remove(x)
for x in os.listdir('beta'):
    if os.path.isdir('beta/' + x): shutil.rmtree(x, ignore_errors=True); shutil.copytree('beta/' + x, x)
    else: shutil.copy2('beta/' + x, x)
files = sorted(os.path.relpath(os.path.join(d, f), 'beta') for d, _, l in os.walk('beta') for f in l)
json.dump({'version': re.search(r'الإصدار ([\d.]+)<', open('index.html', encoding='utf-8').read())[1],
           'files': {f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16] for f in files}}, open('tools/stable.json', 'w'), indent=0)
print('stable is now', json.load(open('tools/stable.json'))['version'], '| removed:', gone or 'nothing')
sys.exit(subprocess.run([sys.executable, 'tools/check.py']).returncode)
