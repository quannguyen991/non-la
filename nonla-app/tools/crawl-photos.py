#!/usr/bin/env python3
"""
Step 2 crawler for Nón Lá expansion:
1. Download real photos from crawled datasets (`vietnam_places_expanded.json`,
   `quan-an-google-maps.json`, `quan_an_mo_rong.json`) where `photo_url` exists.
2. Crawl real landmark photography from Wikimedia Commons API for landmarks in
   the 8 new tourist zones (`assets/sights/<slug>.jpg`).
3. Render top-down illustrated OSM map tiles (`assets/maps/<zid>-osm.jpg`) from
   the real OpenStreetMap geometry in `maps.json` + `buildings.json` and write
   exact `art` + `anchors` so every pin aligns to the meter.
"""
import io
import json
import math
import os
import re
import subprocess
import time
import unicodedata
import urllib.parse
import urllib.request
from PIL import Image, ImageFilter, ImageEnhance

CHROME = os.environ.get("CHROME_PATH") or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
M_PER_DEG = 111320.0
UA = "NonLaTravelApp/1.0 (+https://nonla-app.vercel.app)"

NEW_ZONE_CFG = {
    "dalat-center": {"wM": 1500, "hM": 1000, "w": 1536, "h": 1024},
    "nhatrang-beach": {"wM": 1200, "hM": 1800, "w": 1024, "h": 1536},
    "phuquoc-duongdong": {"wM": 1200, "hM": 1800, "w": 1024, "h": 1536},
    "ninhbinh-tamcoc": {"wM": 1800, "hM": 1200, "w": 1536, "h": 1024},
    "halong-baichay": {"wM": 1800, "hM": 1200, "w": 1536, "h": 1024},
    "quynhon-center": {"wM": 1200, "hM": 1800, "w": 1024, "h": 1536},
    "cantho-ninhkieu": {"wM": 1500, "hM": 1000, "w": 1536, "h": 1024},
    "sapa-town": {"wM": 1500, "hM": 1000, "w": 1536, "h": 1024},
}

CITY_QUERY_HINT = {
    "dalat-center": "Da Lat",
    "nhatrang-beach": "Nha Trang",
    "phuquoc-duongdong": "Phu Quoc",
    "ninhbinh-tamcoc": "Ninh Binh",
    "halong-baichay": "Ha Long",
    "quynhon-center": "Quy Nhon",
    "cantho-ninhkieu": "Can Tho",
    "sapa-town": "Sa Pa",
}


def slugify(text):
    s = unicodedata.normalize("NFD", str(text or ""))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = s.replace("đ", "d").replace("Đ", "d").lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:48] or "sight"


def save_jpg_bytes(raw_bytes, out_path, max_side=800, quality=84):
    im = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    w, h = im.size
    if w < 120 or h < 90:
        return False
    scale = min(1.0, max_side / max(w, h))
    if scale < 1.0:
        im = im.resize((int(round(w * scale)), int(round(h * scale))), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    im.save(out_path, "JPEG", quality=quality, optimize=True, progressive=True)
    return True


def download_url(url, out_path, max_side=800):
    if os.path.exists(out_path) and os.path.getsize(out_path) > 3000:
        return True
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as r:
            if r.status != 200:
                return False
            data = r.read()
        return save_jpg_bytes(data, out_path, max_side=max_side)
    except Exception:
        return False


def search_wikimedia(query):
    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": query,
        "gsrlimit": "6",
        "prop": "imageinfo",
        "iiprop": "url|mime|size",
        "iiurlwidth": "800",
        "format": "json",
    })
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=15) as r:
            data = json.loads(r.read().decode("utf-8"))
        pages = list((data.get("query") or {}).get("pages", {}).values())
        pages.sort(key=lambda p: p.get("index", 999))
        for p in pages:
            ii = (p.get("imageinfo") or [{}])[0]
            mime = ii.get("mime", "")
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            if mime not in ("image/jpeg", "image/png", "image/webp") or w < 400 or h < 300:
                continue
            title = (p.get("title") or "").lower()
            if any(bad in title for bad in ("logo", "map", "flag", "seal", "coat_of_arms", "diagram", "icon")):
                continue
            return ii.get("thumburl") or ii.get("url")
    except Exception:
        pass
    return None


def chieu(center, wM, hM, w, h):
    k = w / wM
    cos = math.cos(center[0] * math.pi / 180.0)

    def to_px(pt):
        lat, lng = pt
        return (
            w / 2.0 + (lng - center[1]) * M_PER_DEG * cos * k,
            h / 2.0 - (lat - center[0]) * M_PER_DEG * k,
        )

    def to_ll(x, y):
        return [
            center[0] - (y - h / 2.0) / k / M_PER_DEG,
            center[1] + (x - w / 2.0) / k / (M_PER_DEG * cos),
        ]

    return k, to_px, to_ll


def render_osm_map_art(zid, z, buildings):
    cfg = NEW_ZONE_CFG[zid]
    w, h, wM, hM = cfg["w"], cfg["h"], cfg["wM"], cfg["hM"]
    k, to_px, to_ll = chieu(z["center"], wM, hM, w, h)

    def path_d(pts, closed=False):
        parts = []
        for i, pt in enumerate(pts):
            px, py = to_px(pt)
            parts.append(f"{'L' if i else 'M'}{px:.1f} {py:.1f}")
        return "".join(parts) + ("Z" if closed else "")

    water_paths = "".join(f'<path d="{path_d(ring, True)}"/>' for ring in (z.get("water") or []) if len(ring) >= 3)
    water_lines = "".join(
        f'<path d="{path_d(line, False)}" stroke-width="{max(4, 16 * k):.1f}"/>'
        for line in (z.get("waterLines") or []) if len(line) >= 2
    )
    bld_paths = "".join(f'<path d="{path_d(r, True)}"/>' for r in (buildings or []) if len(r) >= 3)
    streets_sorted = sorted(z.get("streets") or [], key=lambda s: s.get("w") or 1)
    street_paths = "".join(
        f'<path d="{path_d(s["l"], False)}" stroke-width="{max(1.6, (s.get("w") or 1.5) * k * 3.0):.1f}"/>'
        for s in streets_sorted if len(s.get("l") or []) >= 2
    )
    street_cores = "".join(
        f'<path d="{path_d(s["l"], False)}" stroke-width="{max(0.8, (s.get("w") or 1.5) * k * 1.9):.1f}"/>'
        for s in streets_sorted if len(s.get("l") or []) >= 2
    )

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
  <rect width="{w}" height="{h}" fill="#EDE2C8"/>
  <g fill="#7BB5D3" stroke="#659FBE" stroke-width="1.2">{water_paths}</g>
  <g fill="none" stroke="#7BB5D3" stroke-linecap="round" stroke-linejoin="round">{water_lines}</g>
  <g fill="#C68E6E" stroke="#A67255" stroke-width="0.7" opacity="0.88">{bld_paths}</g>
  <g fill="none" stroke="#D2C2A3" stroke-linecap="round" stroke-linejoin="round">{street_paths}</g>
  <g fill="none" stroke="#FFFDF7" stroke-linecap="round" stroke-linejoin="round">{street_cores}</g>
</svg>'''

    tmp_dir = "data/_overpass_cache"
    os.makedirs(tmp_dir, exist_ok=True)
    f_html = os.path.abspath(os.path.join(tmp_dir, f"{zid}-map.html"))
    f_png = os.path.abspath(os.path.join(tmp_dir, f"{zid}-map.png"))
    with open(f_html, "w", encoding="utf-8") as fh:
        fh.write(f'<!doctype html><meta charset="utf-8"><style>html,body{{margin:0;background:#EDE2C8;overflow:hidden}}</style>{svg}')

    file_url = "file:///" + f_html.replace("\\", "/")
    subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={w},{h}",
            f"--screenshot={f_png}",
            file_url,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        timeout=90,
    )

    # Apply subtle warm paper watercolor softening while preserving exact geometry
    im = Image.open(f_png).convert("RGB")
    soft = im.filter(ImageFilter.GaussianBlur(radius=0.6))
    blended = Image.blend(im, soft, 0.28)
    blended = ImageEnhance.Color(blended).enhance(1.06)
    rel_out = f"assets/maps/{zid}-osm.jpg"
    os.makedirs(os.path.dirname(rel_out), exist_ok=True)
    blended.save(rel_out, "JPEG", quality=86, optimize=True, progressive=True)

    A0 = (w * 0.25, h * 0.5)
    B0 = (w * 0.75, h * 0.5)
    z["art"] = {
        "_note": (
            f"Tranh DỰNG TỪ DỮ LIỆU OSM cho {zid} bằng phép chiếu chính xác của geo.js "
            f"(khung {wM}×{hM} m, {k:.2f} px/m). Nguồn hình học: © OpenStreetMap contributors (ODbL)."
        ),
        "src": rel_out,
        "w": w,
        "h": h,
        "alt": f"Illustrated top-down OSM map of {zid}",
        "anchors": [
            {"at": [round(v, 7) for v in to_ll(*A0)], "px": [round(A0[0]), round(A0[1])]},
            {"at": [round(v, 7) for v in to_ll(*B0)], "px": [round(B0[0]), round(B0[1])]},
        ],
    }
    print(f"   map art rendered -> {rel_out} ({w}x{h}, {k:.2f} px/m)")


def main():
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    maps_doc = json.loads(io.open("data/maps.json", encoding="utf-8").read())
    bld_doc = json.loads(io.open("data/buildings.json", encoding="utf-8").read())
    vp_list = json.loads(io.open("data/_crawl/vietnam_places_expanded.json", encoding="utf-8").read())
    qg_list = json.loads(io.open("data/_crawl/quan-an-google-maps.json", encoding="utf-8").read())
    qm_list = json.loads(io.open("data/_crawl/quan_an_mo_rong.json", encoding="utf-8").read())

    vp_by_pid = {x["place_id"]: x for x in vp_list if x.get("place_id")}

    # 1. Download any missing eatery photos that actually have photo_url
    eat_dl = 0
    for lst in (qg_list, qm_list):
        for x in lst:
            pid = x.get("place_id")
            url = x.get("photo_url") or (x.get("photo") if str(x.get("photo", "")).startswith("http") else None)
            if not pid or not url:
                continue
            out = f"assets/quan/gmaps-{pid}.jpg"
            if not os.path.exists(out) and not os.path.exists(f"assets/quan/gmaps-{pid}.webp"):
                if download_url(url, out, max_side=800):
                    eat_dl += 1
    print(f"Downloaded missing eatery photos with URLs: {eat_dl}")

    # 2. Download real sight photos for landmarks in the 8 new zones (from vp_by_pid or Wikimedia Commons)
    sight_dl = 0
    wiki_dl = 0
    used_slugs = {os.path.splitext(f)[0] for f in os.listdir("assets/sights") if f.endswith(".jpg")}

    for zid in NEW_ZONE_CFG:
        z = maps_doc["zones"].get(zid)
        if not z:
            continue
        render_osm_map_art(zid, z, bld_doc.get(zid))

        hint = CITY_QUERY_HINT[zid]
        for lm in z.get("landmarks") or []:
            if lm.get("an") or lm.get("img"):
                continue
            slug_base = slugify(lm["n"])
            slug = slug_base if slug_base not in used_slugs else f"{slug_base}-{zid.split('-')[0]}"
            out_path = f"assets/sights/{slug}.jpg"
            ok = False

            # Try crawled Google Maps photo_url first if gmaps landmark
            if lm.get("src") == "gmaps" and lm.get("gmaps") in vp_by_pid:
                u = vp_by_pid[lm["gmaps"]].get("photo_url")
                if u and download_url(u, out_path, max_side=800):
                    ok = True
                    sight_dl += 1

            # Fallback: Wikimedia Commons real photo search for starred or first 14 landmarks per zone
            if not ok and (lm.get("star") or sum(1 for m in z["landmarks"] if m.get("img")) < 14):
                q_name = lm.get("en") or lm["n"]
                u = search_wikimedia(f"{q_name} {hint} Vietnam")
                if not u and lm.get("en"):
                    u = search_wikimedia(f"{lm['n']} {hint}")
                if u and download_url(u, out_path, max_side=800):
                    ok = True
                    wiki_dl += 1
                time.sleep(0.25)

            if ok:
                lm["img"] = slug
                used_slugs.add(slug)

    io.open("data/maps.json", "w", encoding="utf-8").write(json.dumps(maps_doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"DONE photos: eatery={eat_dl}, vp_sights={sight_dl}, wikimedia_sights={wiki_dl}")


if __name__ == "__main__":
    main()
