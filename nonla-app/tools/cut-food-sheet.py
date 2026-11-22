"""Cắt bảng 2×2 món ăn (nền magenta phẳng) thành từng món, xoá phông, xuất webp trong suốt.

Dùng:  python tools/cut-food-sheet.py <bảng.png> <mã1,mã2,mã3,mã4> [thư mục ra=assets/food]
Thứ tự mã: trên-trái, trên-phải, dưới-trái, dưới-phải.
Chỉ dùng numpy + scipy + Pillow (không cần rembg).
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

OUT = 640          # cạnh ô vuông xuất ra
FILL = 0.88        # món chiếm tối đa bấy nhiêu cạnh ô
LO, HI = 25, 120   # ngưỡng "độ magenta": min(R,B) - G


def key(rgb):
    a = rgb.astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = np.minimum(r, b) - g                      # nền magenta ≈ 255, đồ ăn gần 0
    alpha = 1.0 - np.clip((mag - LO) / (HI - LO), 0, 1)
    # khử viền hồng: kéo R,B về G ở phần thừa magenta
    ex = np.clip(mag, 0, None)                      # trừ phần thừa magenta ở mọi pixel (viền hồng quanh lỗ rau)
    r2, b2 = r - ex, b - ex
    out = np.stack([np.clip(r2, 0, 255), g, np.clip(b2, 0, 255)], -1)
    return out.astype(np.uint8), alpha


def fill_small_holes(m, frac=0.004):
    """Lấp lỗ nhỏ trong món (hạt, bọt), giữ lỗ lớn như quai cốc, khe giữa các vật."""
    holes = ndi.binary_fill_holes(m) & ~m
    lab, n = ndi.label(holes)
    if n:
        sizes = ndi.sum(holes, lab, range(1, n + 1))
        for i, sz in enumerate(sizes, start=1):
            if sz < frac * m.sum():
                m = m | (lab == i)
    return m


def cut_all(rgb_full):
    """Khoá nền cả bảng một lượt, rồi chia món theo vị trí tâm (không cắt cứng theo ô)."""
    rgb, alpha = key(rgb_full)
    H, W = alpha.shape
    solid = ndi.binary_opening(alpha > 0.5, iterations=1)
    lab, n = ndi.label(solid)
    if n == 0:
        return [None] * 4
    idx = range(1, n + 1)
    sizes = ndi.sum(solid, lab, idx)
    coms = ndi.center_of_mass(solid, lab, idx)
    quad = {0: [], 1: [], 2: [], 3: []}
    for i, (sz, (cy, cx)) in enumerate(zip(sizes, coms), start=1):
        if sz < 0.0008 * W * H:
            continue
        quad[(1 if cx > W / 2 else 0) + (2 if cy > H / 2 else 0)].append(i)
    res = []
    for q in range(4):
        if not quad[q]:
            res.append(None); continue
        m = np.isin(lab, quad[q])
        ys, xs = np.where(m)
        pad = 12
        y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + 1 + pad)
        x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
        mm = m[y0:y1, x0:x1]
        al = alpha[y0:y1, x0:x1]
        rg = rgb[y0:y1, x0:x1]
        mm = fill_small_holes(ndi.binary_closing(mm, iterations=3))
        a_core = ndi.gaussian_filter(ndi.binary_erosion(mm, iterations=1).astype(np.float32), 0.9)
        a = np.minimum(a_core, np.maximum(al, ndi.binary_erosion(mm, iterations=3).astype(np.float32)))
        a[ndi.binary_erosion(mm, iterations=4)] = 1.0
        a = np.minimum(a, np.clip(al * 2.0, 0, 1))   # túi magenta kẹt trong rau/viền lá không được lấp thành hồng
        # viền hồng: pixel sát mép (hoặc sát lỗ) còn ám magenta → tô lại bằng màu trung bình của phần sạch bên cạnh
        og = rgb_full[y0:y1, x0:x1].astype(np.float32)
        mag0 = np.minimum(og[..., 0], og[..., 2]) - og[..., 1]
        dist = ndi.distance_transform_edt(a > 0.5)
        valid = ((mag0 < 4) & (a > 0.95)).astype(np.float32)
        w = ndi.gaussian_filter(valid, 4)
        fill = np.stack([ndi.gaussian_filter(rg[..., c].astype(np.float32) * valid, 4) for c in range(3)], -1) / np.maximum(w, 1e-3)[..., None]
        bad = (dist <= 6) & (mag0 > 6) & (w > 0.03)
        rg = rg.copy()
        rg[bad] = np.clip(fill[bad], 0, 255).astype(np.uint8)
        rgba = np.dstack([rg, (np.clip(a, 0, 1) * 255).astype(np.uint8)])
        yy, xx = np.where(a > 0.02)
        res.append(Image.fromarray(rgba, "RGBA").crop((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1)))
    return res


def fit(img):
    w, h = img.size
    k = OUT * FILL / max(w, h)
    img = img.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    canvas = Image.new("RGBA", (OUT, OUT), (0, 0, 0, 0))
    canvas.paste(img, ((OUT - img.width) // 2, (OUT - img.height) // 2), img)
    return canvas


def main():
    sheet, ids = sys.argv[1], sys.argv[2].split(",")
    out_dir = sys.argv[3] if len(sys.argv) > 3 else "assets/food"
    os.makedirs(out_dir, exist_ok=True)
    pieces = cut_all(np.array(Image.open(sheet).convert("RGB")))
    for id_, piece in zip(ids, pieces):
        if not id_ or id_ == "-":
            continue
        if piece is None:
            print("BỎ", id_, "— không thấy món")
            continue
        fit(piece).save(os.path.join(out_dir, id_ + ".webp"), "WEBP", quality=86, method=6)
        print("ok", id_, piece.size)


if __name__ == "__main__":
    main()
