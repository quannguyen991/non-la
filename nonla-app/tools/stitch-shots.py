"""Ghép hai ảnh chụp màn hình (nửa trên + nửa dưới) thành lại cả bảng.

Dùng: python tools/stitch-shots.py <ra.png> <W> <H> <innerW> <innerH> <chup_tren> <chup_duoi>
W,H = cỡ gốc của bảng (px ảnh); innerW,innerH = cỡ khung nhìn (CSS px) lúc chụp.
Ảnh hiện ở cỡ W×H CSS px, chụp màn hình thu về r = rộng_chụp / innerW.
"""
import sys
from PIL import Image

out, W, H, iw, ih = sys.argv[1], *map(int, sys.argv[2:6])
a, b = Image.open(sys.argv[6]).convert("RGB"), Image.open(sys.argv[7]).convert("RGB")
r = a.width / iw
w, h = round(W * r), round(H * r)
canvas = Image.new("RGB", (w, h))
sh = min(a.height, h)
mid = (h - a.height + a.height) // 2 if False else None
# nửa trên lấy từ ảnh 1 tới giữa vùng chồng, phần còn lại lấy từ ảnh 2 (căn đáy)
top2 = h - b.height                       # hàng của bảng mà ảnh 2 bắt đầu
cut = (top2 + a.height) // 2              # giữa vùng chồng
canvas.paste(a.crop((0, 0, w, cut)), (0, 0))
canvas.paste(b.crop((0, cut - top2, w, b.height)), (0, cut))
canvas.save(out)
print(out, canvas.size, "r=%.4f" % r)
