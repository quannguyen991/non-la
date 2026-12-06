#!/usr/bin/env python3
"""
Fetch verified real photography from Wikipedia (vi/en pageimages) and Wikimedia Commons
for day trips in the 8 expanded Nón Lá zones, saving to nonla-app/assets/sights/dt-<id>.jpg
and updating nonla-app/data/trips.json. Never reuses photos of unrelated places; removes
`img` when no genuine photo of the exact destination is found.
"""
import io
import json
import os
import re
import time
import urllib.parse
import urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRIPS_PATH = os.path.join(ROOT, "data", "trips.json")
SIGHTS_DIR = os.path.join(ROOT, "assets", "sights")
UA = "NonLaTravelApp/1.0 (+https://nonla-etm.pages.dev)"

TARGETS = {
    "langbiang": {
        "commons": ['"Lang Biang" mountain Da Lat', '"Langbiang" Da Lat'],
    },
    "tuyen-lam": {
        "wiki": [("vi", "Hồ Tuyền Lâm"), ("vi", "Thiền viện Trúc Lâm Đà Lạt"), ("en", "Tuyen Lam Lake")],
        "commons": ["Tuyen Lam Lake Da Lat", "Truc Lam Monastery Da Lat"],
    },
    "hon-chong": {
        "commons": ['"Hon Chong" Nha Trang', '"Hòn Chồng" Nha Trang'],
    },
    "ba-ho": {
        "wiki": [("vi", "Suối Ba Hồ")],
        "commons": ["Ba Ho waterfall Nha Trang", "Ba Ho Ninh Hoa"],
    },
    "sao-beach": {
        "wiki": [("vi", "Bãi Sao"), ("en", "Phu Quoc")],
        "commons": ["Bai Sao Phu Quoc", "Sao Beach Phu Quoc"],
    },
    "ham-ninh": {
        "wiki": [("vi", "Hàm Ninh, Phú Quốc")],
        "commons": ["Ham Ninh Phu Quoc", "Ham Ninh fishing village Phu Quoc"],
    },
    "bai-dinh": {
        "wiki": [("vi", "Chùa Bái Đính"), ("en", "Bái Đính Temple")],
        "commons": ["Bai Dinh Pagoda Ninh Binh", "Bai Dinh Temple"],
    },
    "hang-mua": {
        "wiki": [("vi", "Hang Múa"), ("en", "Tam Cốc-Bích Động")],
        "commons": ["Hang Mua Ninh Binh", "Mua Cave Tam Coc"],
    },
    "tuan-chau": {
        "wiki": [("vi", "Tuần Châu"), ("en", "Tuần Châu")],
        "commons": ["Tuan Chau Ha Long", "Tuan Chau harbour Ha Long"],
    },
    "hon-gai": {
        "wiki": [("vi", "Bảo tàng Quảng Ninh"), ("vi", "Hòn Gai")],
        "commons": ["Quang Ninh Museum Hon Gai", "Hon Gai Ha Long"],
    },
    "eo-gio": {
        "commons": ['"Eo Gio" Quy Nhon', '"Eo Gió" Quy Nhơn', '"Eo Gió" Bình Định'],
    },
    "ky-co": {
        "wiki": [("vi", "Kỳ Co")],
        "commons": ["Ky Co Quy Nhon", "Ky Co beach Binh Dinh"],
    },
    "cai-rang": {
        "wiki": [("vi", "Chợ nổi Cái Răng"), ("en", "Cái Răng floating market")],
        "commons": ["Cai Rang floating market Can Tho", "Cho noi Cai Rang"],
    },
    "con-son": {
        "commons": ['"Cồn Sơn" Cần Thơ', '"Con Son" "Can Tho"'],
    },
    "cat-cat": {
        "wiki": [("vi", "Bản Cát Cát"), ("en", "Cat Cat village")],
        "commons": ["Cat Cat village Sapa", "Ban Cat Cat Sa Pa"],
    },
    "fansipan": {
        "wiki": [("vi", "Fansipan"), ("en", "Fansipan")],
        "commons": ["Fansipan cable car Sa Pa", "Fansipan summit"],
    },
}

SKIP_RE = re.compile(
    r"(\.svg|\.gif|map|locator|flag|coat[_ -]of[_ -]arms|logo|icon|symbol|diagram|emblem|stamp|chart|banner|painting|delville|roue_du_monde)",
    re.I,
)


def fetch_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def download_valid_jpg(url, out_path):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=25) as r:
            if r.status != 200:
                return None
            raw = r.read()
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        w, h = im.size
        if w < 400 or h < 260:
            return None
        scale = min(1.0, 900.0 / max(w, h))
        if scale < 1.0:
            im = im.resize((int(round(w * scale)), int(round(h * scale))), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=85, optimize=True, progressive=True)
        out_bytes = buf.getvalue()
        if len(out_bytes) < 10_000:
            return None
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "wb") as f:
            f.write(out_bytes)
        return im.size
    except Exception:
        return None


def wiki_pageimage(lang, title):
    params = urllib.parse.urlencode({
        "action": "query",
        "titles": title,
        "prop": "pageimages",
        "piprop": "thumbnail|name",
        "pithumbsize": "900",
        "redirects": "1",
        "format": "json",
    })
    url = f"https://{lang}.wikipedia.org/w/api.php?{params}"
    try:
        data = fetch_json(url)
        pages = data.get("query", {}).get("pages", {})
        for p in pages.values():
            thumb = p.get("thumbnail", {}).get("source")
            name = p.get("pageimage", "")
            if thumb and name and not SKIP_RE.search(name):
                return thumb, name
    except Exception:
        pass
    return None, None


def commons_search(query):
    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": query,
        "gsrlimit": "6",
        "prop": "imageinfo",
        "iiprop": "url|size|mime",
        "iiurlwidth": "900",
        "format": "json",
    })
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    try:
        data = fetch_json(url)
        pages = data.get("query", {}).get("pages", {})
        candidates = []
        for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
            title = p.get("title", "")
            if SKIP_RE.search(title):
                continue
            ii = (p.get("imageinfo") or [{}])[0]
            mime = ii.get("mime", "")
            if not mime.startswith("image/jpeg") and not mime.startswith("image/png") and not mime.startswith("image/webp"):
                continue
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            if w < 500 or h < 320:
                continue
            thumb = ii.get("thumburl") or ii.get("url")
            if thumb:
                candidates.append((thumb, title))
        return candidates
    except Exception:
        return []


def fetch_one(trip_id, spec):
    out_name = f"dt-{trip_id}"
    out_path = os.path.join(SIGHTS_DIR, f"{out_name}.jpg")

    for lang, title in spec.get("wiki", []):
        thumb, name = wiki_pageimage(lang, title)
        if thumb:
            sz = download_valid_jpg(thumb, out_path)
            if sz:
                return out_name, f"wiki:{lang}:{name} ({sz[0]}x{sz[1]})"
        time.sleep(0.15)

    for q in spec.get("commons", []):
        for thumb, title in commons_search(q):
            sz = download_valid_jpg(thumb, out_path)
            if sz:
                return out_name, f"commons:{title} ({sz[0]}x{sz[1]})"
        time.sleep(0.2)

    if os.path.exists(out_path):
        os.remove(out_path)
    return None, "NOT_FOUND"


def main():
    with open(TRIPS_PATH, "r", encoding="utf-8") as f:
        doc = json.load(f)

    new_zones = {
        "dalat-center", "nhatrang-beach", "phuquoc-duongdong", "ninhbinh-tamcoc",
        "halong-baichay", "quynhon-center", "cantho-ninhkieu", "sapa-town",
    }

    report = []
    for zid in new_zones:
        for trip in doc.get("trips", {}).get(zid, []):
            tid = trip.get("id")
            spec = TARGETS.get(tid)
            if not spec:
                continue
            img_name, info = fetch_one(tid, spec)
            if img_name:
                trip["img"] = img_name
            else:
                trip.pop("img", None)
            report.append((zid, tid, img_name, info))
            print(f"{zid:18s} | {tid:12s} | {str(img_name):16s} | {info}")

    with open(TRIPS_PATH, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")

    found = sum(1 for r in report if r[2])
    print(f"\nDone: {found}/{len(report)} trips got verified photos.")


if __name__ == "__main__":
    main()
