"""Pack the PyGame game (github.com/Jerenemy/asteroids_) for the browser: its files as committed, nothing edited.

    python3 tools/pack.py ../asteroids_ <commit> game/asteroids.zip

Only the folders Assets/ and Assets/Fonts/ become lowercase, as the code spells them: a Mac ignores case, the web does not.
"""
import subprocess, sys, zipfile
repo, commit, out = sys.argv[1:4]
names = subprocess.run(['git', '-C', repo, 'ls-tree', '-r', '--name-only', commit], capture_output=True, text=True, check=True).stdout.split('\n')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for n in sorted(filter(None, names)):
        if n.endswith('.py') or n.startswith('Assets/'):
            data = subprocess.run(['git', '-C', repo, 'show', f'{commit}:{n}'], capture_output=True, check=True).stdout
            z.writestr(zipfile.ZipInfo(n.replace('Assets/Fonts/', 'assets/fonts/').replace('Assets/', 'assets/')), data, zipfile.ZIP_DEFLATED)
