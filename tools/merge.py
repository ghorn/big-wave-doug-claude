# python3 tools/merge.py FILE ... : in the middle of a git merge, merges a file with clashes again with its lines cut at ; { } and , and puts them together again. What still clashes stays marked, in short lines, for you.
import re, subprocess, sys, tempfile, os
cut = lambda b: re.sub(rb'([;{},])', lambda m: m.group(1) + b'\x01\n', b)
bad = 0
if sys.argv[1:2] == ['--join']:
    for f in sys.argv[2:]: b = open(f, 'rb').read(); open(f, 'wb').write(b.replace(b' /*~*/\n', b''))
    sys.exit(0)
for f in sys.argv[1:]:
    sides = [subprocess.run(['git', 'show', f':{n}:{f}'], capture_output=True) for n in (2, 1, 3)]
    if any(s.returncode for s in sides): print(f, 'is not in a clash of both sides'); bad += 1; continue
    with tempfile.TemporaryDirectory() as d:
        for n, s in zip('obt', sides): open(os.path.join(d, n), 'wb').write(cut(s.stdout))
        r = subprocess.run(['git', 'merge-file', '-p', '--diff3', '-L', 'yours', '-L', 'before', '-L', 'theirs', *[os.path.join(d, n) for n in 'obt']], capture_output=True)
    if r.returncode == 0:
        open(f, 'wb').write(r.stdout.replace(b'\x01\n', b'')); ok = not f.endswith(('.js', '.mjs')) or subprocess.run(['node', '--check', f], capture_output=True).returncode == 0
        print(f, 'merged' if ok else 'merged, but it does not parse: look at it'); bad += not ok
    else: open(f, 'wb').write(r.stdout.replace(b'\x01', b' /*~*/')); print(f, r.returncode, 'places left; join the lines that end in /*~*/ again when you are done: python3 tools/merge.py --join', f); bad += 1
sys.exit(bad > 0)
