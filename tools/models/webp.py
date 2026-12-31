# The maps as pictures: raw bytes (colour 3, normal 3, light 3 for each point), size, beginning of the names
import sys, os
import numpy as np
from PIL import Image
raw, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
a = np.fromfile(raw, np.uint8).reshape(n, n, 9)
for name, k, q, size in (('skin', 0, 86, n), ('normal', 3, 88, n), ('light', 6, 82, n // 2)):
    i = Image.fromarray(a[:, :, k:k + 3])
    if size != n: i = i.resize((size, size), Image.BOX)
    i.save(f'{out}{name}.webp', quality=q, method=6); print(name, size, os.path.getsize(f'{out}{name}.webp'))
