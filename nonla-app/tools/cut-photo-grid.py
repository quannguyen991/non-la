"""Cắt ảnh chụp màn hình một bảng 2×2 ảnh cảnh (không xoá nền) thành 4 ảnh 16:10.

Dùng: python tools/cut-photo-grid.py <chup.jpg> <W> <H> <innerW> <innerH> <k> <id1,id2,id3,id4> [thư mục ra=assets/sights] [rộng ra=800]
Ảnh gốc W×H hiện ở cỡ W*k × H*k CSS px tại góc trên-trái khung nhìn innerW×innerH;
chụp màn hình thu về r = rộng_chụp / innerW. Các đường kẻ trắng giữa ô được cắt bỏ.
"""
import sys, os
import numpy as np
from PIL import Image

shot, W, H, iw, ih = sys.argv[1], *map(int, sys.argv[2:6])
k = float(sys.argv[6]); ids = sys.argv[7].split(",")
out = sys.argv[8] if len(sys.argv) > 8 else "assets/sights"
ow = int(sys.argv[9]) if len(sys.argv) > 9 else 800
os.makedirs(out, exist_ok=True)

im = Image.open(shot).convert("RGB")
r = im.width / iw
x1, y1 = round(W * k * r), round(H * k * r)
sheet = im.crop((0, 0, min(x1, im.width), min(y1, im.height)))
w, h = sheet.size
a = np.asarray(sheet).astype(np.int16)

def white_line(axis, mid, span=40):
    """Tìm đường kẻ trắng gần giữa theo trục: hàng/cột có độ sáng cao nhất."""
    lo, hi = mid - span, mid + span
    if axis == 0:   # cột
        score = a[:, lo:hi, :].min(axis=2).mean(axis=0)
    else:           # hàng
        score = a[lo:hi, :, :].min(axis=2).mean(axis=1)
    return lo + int(np.argmax(score))

cx = white_line(0, w // 2); cy = white_line(1, h // 2)
G = 8   # chừa mép để khỏi dính đường kẻ
boxes = [(G, G, cx - G, cy - G), (cx + G, G, w - G, cy - G), (G, cy + G, cx - G, h - G), (cx + G, cy + G, w - G, h - G)]
for id_, (l, t, rr, b) in zip(ids, boxes):
    if not id_ or id_ == "-":
        continue
    tile = sheet.crop((l, t, rr, b))
    tw, th = tile.size
    want = tw / 1.6            # cắt về 16:10 theo chiều rộng
    if th > want:
        off = (th - want) / 2
        tile = tile.crop((0, round(off), tw, round(off + want)))
    else:
        nw = th * 1.6
        off = (tw - nw) / 2
        tile = tile.crop((round(off), 0, round(off + nw), th))
    tile = tile.resize((ow, round(ow / 1.6)), Image.LANCZOS)
    tile.save(os.path.join(out, id_ + ".jpg"), "JPEG", quality=84, optimize=True)
    print("ok", id_, tile.size)
