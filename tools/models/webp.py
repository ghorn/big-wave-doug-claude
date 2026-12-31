# The maps as pictures: raw bytes (colour 3, normal 3, light 3 for each point), size, beginning of the names, which ones: skin,normal,light,move (the first three bytes again, small)
import sys, os
import numpy as np
from PIL import Image
raw, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
want = (sys.argv[4] if len(sys.argv) > 4 else 'skin,normal,light').split(',')
a = np.fromfile(raw, np.uint8).reshape(n, n, 9)
for name, k, q, size in (('skin', 0, 86, n), ('normal', 3, 84 if len(sys.argv) < 5 else 82, n), ('light', 6, 82, n // 2), ('move', 0, 88, n // 2)):
    if name not in want: continue
    i = Image.fromarray(a[:, :, k:k + 3])
    if size != n: i = i.resize((size, size), Image.BOX)
    i.save(f'{out}{name}.webp', quality=q, method=6); print(os.path.basename(out) + name, size, os.path.getsize(f'{out}{name}.webp'))
