"""Ghép ảnh món xoá phông (assets/food/<id>.webp) lên ô pastel đặc -> assets/food-tile/<id>.jpg.
Màu ô suy từ mã món bằng đúng hàm băm foodTone() trong app.js, nên một món luôn cùng màu ở mọi nơi.
Dùng cho chỗ cần ảnh đục toàn khung (tin, reels, thẻ bài, thẻ bản đồ ảnh, màn mở đầu).
Chạy:  python tools/make-food-tiles.py   (cần Pillow)"""
import os, sys
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
SRC, DST = os.path.join(ROOT, "food"), os.path.join(ROOT, "food-tile")
TONES = ["#FDEFD6", "#FFE4D6", "#FFE3E8", "#E3F3E0", "#E2EEFC", "#FFF2C2"]
def tone(i):
    h = 0
    for c in i:
        h = (h * 31 + ord(c)) & 0xFFFFFFFF
    return TONES[h % 6]
def hexrgb(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
os.makedirs(DST, exist_ok=True)
n = 0
for f in sorted(os.listdir(SRC)):
    if not f.endswith(".webp"): continue
    i = f[:-5]
    im = Image.open(os.path.join(SRC, f)).convert("RGBA")
    W = 640
    bg = Image.new("RGBA", (W, W), hexrgb(tone(i)) + (255,))
    im.thumbnail((int(W * .86), int(W * .86)))
    # bóng mềm dưới món
    a = im.split()[3].resize(im.size)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * .22)))
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    x, y = (W - im.width) // 2, (W - im.height) // 2
    bg.alpha_composite(sh, (x, y + 10)); bg.alpha_composite(im, (x, y))
    bg.convert("RGB").save(os.path.join(DST, i + ".jpg"), quality=82, optimize=True)
    n += 1
print("xong", n, "ảnh ->", DST)
