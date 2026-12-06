"""sticker-trim.py — cắt sát viền nhãn dán và thu về cỡ dùng được.

Dùng:  python tools/sticker-trim.py <vào.png> <ra.webp> [--px 480]

Nếu model trả nền đặc thay vì nền trong suốt (góc ảnh đục và gần trắng) thì
tách nền bằng cách loang từ bốn góc qua các điểm gần trắng. Viền die-cut
trắng của nhãn dán được giữ lại: nó là một phần của nhãn.
"""
import sys
from collections import deque

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
px = int(sys.argv[sys.argv.index("--px") + 1]) if "--px" in sys.argv else 480
im = Image.open(src).convert("RGBA")
a = np.array(im)
if a[0, 0, 3] > 250 and a[-1, -1, 3] > 250:  # nền đặc
    h, w = a.shape[:2]
    near = a[..., :3].min(axis=2) > 245
    seen = np.zeros((h, w), bool)
    q = deque([(0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)])
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not near[y, x]:
            continue
        seen[y, x] = True
        q.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    a[..., 3] = np.where(seen, 0, 255)
    im = Image.fromarray(a)
bbox = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
if bbox:
    im = im.crop(bbox)
im.thumbnail((px, px), Image.LANCZOS)
im.save(dst, "WEBP", quality=88, method=6)
print(f"{im.width}x{im.height}")
