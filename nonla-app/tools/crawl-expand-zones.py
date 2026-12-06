#!/usr/bin/env python3
"""
Crawl real OpenStreetMap geometry, buildings, landmarks, and eateries for
8 additional tourist zones in Vietnam and merge cleanly into:
  - nonla-app/data/maps.json
  - nonla-app/data/buildings.json
  - nonla-app/data/eateries.json

Preserves all 6 existing zones and their indices untouched.
"""
import collections
import io
import json
import math
import os
import re
import time
import urllib.parse
import urllib.request

MIRRORS = [
    "https://overpass.openstreetmap.fr/api/interpreter",
    "https://overpass.osm.ch/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]

CACHE_DIR = "data/_overpass_cache"
M_PER_DEG = 111320.0
MIN_BUILDING_M2 = 24.0
MAX_BUILDINGS = 2200

# 8 major Vietnam tourist cities/zones (south, west, north, east)
NEW_ZONES = collections.OrderedDict([
    ("dalat-center", dict(
        name="Đà Lạt · Trung tâm",
        en="Da Lat · Centre",
        center=(11.9404, 108.4383),
        bbox=(11.918, 108.414, 11.964, 108.464),
        spanM=2800,
        sea=False,
    )),
    ("nhatrang-beach", dict(
        name="Nha Trang · Trần Phú",
        en="Nha Trang · Tran Phu Beach",
        center=(12.2435, 109.1938),
        bbox=(12.218, 109.174, 12.268, 109.210),
        spanM=2800,
        sea="E",
    )),
    ("phuquoc-duongdong", dict(
        name="Phú Quốc · Dương Đông",
        en="Phu Quoc · Duong Dong",
        center=(10.2160, 103.9604),
        bbox=(10.190, 103.940, 10.242, 103.984),
        spanM=2800,
        sea="W",
    )),
    ("ninhbinh-tamcoc", dict(
        name="Ninh Bình · Phố & Tam Cốc",
        en="Ninh Binh · Tam Coc",
        center=(20.2340, 105.9490),
        bbox=(20.208, 105.922, 20.260, 105.978),
        spanM=3200,
        sea=False,
    )),
    ("halong-baichay", dict(
        name="Hạ Long · Bãi Cháy",
        en="Ha Long · Bai Chay",
        center=(20.9558, 107.0500),
        bbox=(20.935, 107.022, 20.978, 107.078),
        spanM=2800,
        sea="S",
    )),
    ("quynhon-center", dict(
        name="Quy Nhơn · Trung tâm",
        en="Quy Nhon · Centre",
        center=(13.7731, 109.2264),
        bbox=(13.750, 109.202, 13.796, 109.248),
        spanM=2800,
        sea="E",
    )),
    ("cantho-ninhkieu", dict(
        name="Cần Thơ · Ninh Kiều",
        en="Can Tho · Ninh Kieu",
        center=(10.0337, 105.7697),
        bbox=(10.014, 105.746, 10.054, 105.792),
        spanM=2600,
        sea=False,
    )),
    ("sapa-town", dict(
        name="Sa Pa · Thị trấn",
        en="Sa Pa · Town",
        center=(22.3366, 103.8468),
        bbox=(22.318, 103.824, 22.354, 103.870),
        spanM=2600,
        sea=False,
    )),
])

WIDTH = {
    "trunk": 5, "primary": 4.5, "secondary": 4, "tertiary": 3.2,
    "residential": 2.4, "unclassified": 2.4, "living_street": 2,
    "pedestrian": 2.2, "footway": 1.3, "path": 1.2, "service": 1.4,
    "steps": 1.1, "track": 1.4, "cycleway": 1.2,
}

LANDMARK_KIND = [
    ("historic", "bridge", "bridge"),
    ("man_made", "bridge", "bridge"),
    ("historic", "city_gate", "gate"),
    ("historic", "memorial", "heritage"),
    ("historic", "monument", "heritage"),
    ("historic", None, "heritage"),
    ("amenity", "place_of_worship", "temple"),
    ("amenity", "marketplace", "market"),
    ("tourism", "museum", "museum"),
    ("tourism", "gallery", "museum"),
    ("tourism", "artwork", "sight"),
    ("tourism", "viewpoint", "sight"),
    ("tourism", "theme_park", "sight"),
    ("tourism", "attraction", "sight"),
    ("natural", "beach", "beach"),
    ("leisure", "beach_resort", "beach"),
    ("leisure", "park", "nature"),
    ("leisure", "garden", "nature"),
    ("man_made", "lighthouse", "sight"),
    ("amenity", "theatre", "sight"),
    ("amenity", "arts_centre", "sight"),
    ("amenity", "fountain", "sight"),
]

JUNK_MARK = re.compile(
    r"travel|tour|agency|company|branch|chi nhánh|văn phòng|office|hotel|resort|spa|bank|atm|"
    r"^market street$|^công viên$|^park$|^0\s*km$|^hướng đi|^vòng xoay|massage|karaoke|nail|salon",
    re.I,
)
JUNK_EAT = re.compile(r"^(restaurant|cafe|coffee|food|quán ăn|nhà hàng|ăn uống|\d+)$", re.I)
KIND_EAT = {"restaurant": "restaurant", "cafe": "cafe", "fast_food": "street"}


def dist_m(a, b):
    kx = math.cos(a[0] * math.pi / 180.0) * M_PER_DEG
    return math.hypot((b[0] - a[0]) * M_PER_DEG, (b[1] - a[1]) * kx)


def simplify(pts, tol_m, lat0):
    if len(pts) < 3:
        return pts
    kx = math.cos(math.radians(lat0)) * M_PER_DEG
    ky = M_PER_DEG

    def perp(p, a, b):
        ax, ay = a[1] * kx, a[0] * ky
        bx, by = b[1] * kx, b[0] * ky
        px, py = p[1] * kx, p[0] * ky
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        if L < 1e-6:
            return math.hypot(px - ax, py - ay)
        return abs((px - ax) * dy - (py - ay) * dx) / L

    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        lo, hi = stack.pop()
        if hi - lo <= 1:
            continue
        best_i, best_d = -1, 0.0
        for i in range(lo + 1, hi):
            d = perp(pts[i], pts[lo], pts[hi])
            if d > best_d:
                best_d, best_i = d, i
        if best_d > tol_m and best_i > 0:
            keep[best_i] = True
            stack.append((lo, best_i))
            stack.append((best_i, hi))
    return [p for p, k in zip(pts, keep) if k]


def rounded(pts, nd=5):
    return [[round(a, nd), round(b, nd)] for a, b in pts]


def poly_area_m2(pts, lat0):
    kx = math.cos(math.radians(lat0)) * M_PER_DEG
    ky = M_PER_DEG
    area = 0.0
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        area += (pts[i][1] * kx) * (pts[j][0] * ky) - (pts[j][1] * kx) * (pts[i][0] * ky)
    return abs(area) * 0.5


def _fetch_osm_tile(s, w, n, e, depth=0):
    url = f"https://api.openstreetmap.org/api/0.6/map?bbox={w:.5f},{s:.5f},{e:.5f},{n:.5f}"
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "NonLa/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return json.loads(r.read().decode("utf-8")).get("elements", [])
    except urllib.error.HTTPError as ex:
        if ex.code == 400 and depth < 3:
            mid_lat, mid_lon = (s + n) / 2.0, (w + e) / 2.0
            out = []
            for cs, cn in ((s, mid_lat), (mid_lat, n)):
                for cw, ce in ((w, mid_lon), (mid_lon, e)):
                    out.extend(_fetch_osm_tile(cs, cw, cn, ce, depth + 1))
            return out
        raise


def fetch_zone_osm(zid, bbox, has_sea):
    os.makedirs(CACHE_DIR, exist_ok=True)
    parts = ["hw", "water", "bld", "marks", "eat"] + (["coast"] if has_sea else [])
    if all(os.path.exists(os.path.join(CACHE_DIR, f"{zid}.{p}.json")) and os.path.getsize(os.path.join(CACHE_DIR, f"{zid}.{p}.json")) > 10 for p in parts):
        print(f"     {zid}: all cached", flush=True)
        return {p: json.loads(io.open(os.path.join(CACHE_DIR, f"{zid}.{p}.json"), encoding="utf-8").read()) for p in parts}

    s, w, n, e = bbox
    step = 0.015
    nodes_map = {}
    ways_map = {}
    rels_map = {}

    lat = s
    tile_idx = 0
    while lat < n - 1e-6:
        lat2 = min(n, lat + step)
        lon = w
        while lon < e - 1e-6:
            lon2 = min(e, lon + step)
            tile_idx += 1
            els = _fetch_osm_tile(lat, lon, lat2, lon2)
            for el in els:
                if el["type"] == "node":
                    nodes_map[el["id"]] = el
                elif el["type"] == "way":
                    ways_map[el["id"]] = el
                elif el["type"] == "relation":
                    rels_map[el["id"]] = el
            lon = lon2
        lat = lat2
    print(f"     {zid}: OSM API {tile_idx} tiles -> {len(nodes_map)} nodes, {len(ways_map)} ways", flush=True)

    def way_geom(way_id):
        wobj = ways_map.get(way_id)
        if not wobj:
            return None
        pts = []
        for nid in wobj.get("nodes") or []:
            nd = nodes_map.get(nid)
            if nd:
                pts.append({"lat": nd["lat"], "lon": nd["lon"]})
        return pts if len(pts) >= 2 else None

    hw_els, wt_els, bld_els, mk_els, coast_els, eat_els = [], [], [], [], [], []
    mark_amenities = {"place_of_worship", "marketplace", "theatre", "arts_centre", "fountain"}
    mark_tourism = {"attraction", "museum", "gallery", "artwork", "viewpoint", "theme_park"}
    mark_leisure = {"park", "garden", "beach_resort"}
    mark_manmade = {"bridge", "lighthouse"}
    eat_amenities = {"restaurant", "cafe", "fast_food"}

    for wid, wobj in ways_map.items():
        t = wobj.get("tags") or {}
        geom = way_geom(wid)
        if not geom:
            continue
        if t.get("highway") in WIDTH:
            hw_els.append({"type": "way", "id": wid, "tags": t, "geometry": geom})
        if t.get("natural") == "water" or t.get("waterway") in ("riverbank", "river"):
            wt_els.append({"type": "way", "id": wid, "tags": t, "geometry": geom})
        if t.get("natural") == "coastline":
            coast_els.append({"type": "way", "id": wid, "tags": t, "geometry": geom})
        if "building" in t:
            bld_els.append({"type": "way", "id": wid, "tags": t, "geometry": geom})
        if t.get("name"):
            if (
                "historic" in t
                or t.get("amenity") in mark_amenities
                or t.get("tourism") in mark_tourism
                or t.get("leisure") in mark_leisure
                or t.get("natural") == "beach"
                or t.get("man_made") in mark_manmade
            ):
                mk_els.append({"type": "way", "id": wid, "tags": t, "geometry": geom})
            if t.get("amenity") in eat_amenities:
                la = sum(p["lat"] for p in geom) / len(geom)
                lo = sum(p["lon"] for p in geom) / len(geom)
                eat_els.append({"type": "way", "id": wid, "tags": t, "center": {"lat": la, "lon": lo}})

    for nid, nobj in nodes_map.items():
        t = nobj.get("tags") or {}
        if not t.get("name"):
            continue
        if (
            "historic" in t
            or t.get("amenity") in mark_amenities
            or t.get("tourism") in mark_tourism
            or t.get("leisure") in mark_leisure
            or t.get("natural") == "beach"
            or t.get("man_made") in mark_manmade
        ):
            mk_els.append({"type": "node", "id": nid, "lat": nobj["lat"], "lon": nobj["lon"], "tags": t})
        if t.get("amenity") in eat_amenities:
            eat_els.append({"type": "node", "id": nid, "lat": nobj["lat"], "lon": nobj["lon"], "tags": t})

    for rid, robj in rels_map.items():
        t = robj.get("tags") or {}
        if t.get("natural") == "water" or t.get("waterway") in ("riverbank", "river"):
            members = []
            for m in robj.get("members") or []:
                if m.get("type") == "way":
                    g = way_geom(m["ref"])
                    if g:
                        members.append({"type": "way", "role": m.get("role", ""), "geometry": g})
            if members:
                wt_els.append({"type": "relation", "id": rid, "tags": t, "members": members})

    out = {"hw": hw_els, "water": wt_els, "bld": bld_els, "marks": mk_els, "eat": eat_els}
    if has_sea:
        out["coast"] = coast_els
    for p, val in out.items():
        io.open(os.path.join(CACHE_DIR, f"{zid}.{p}.json"), "w", encoding="utf-8").write(json.dumps(val, ensure_ascii=False))
    return out


def sea_polygon(coast_ways, bbox, lat0, side):
    s, w, n, e = bbox
    best = []
    for way in coast_ways:
        g = way.get("geometry") or []
        pts = [[p["lat"], p["lon"]] for p in g if s - 0.015 <= p["lat"] <= n + 0.015 and w - 0.015 <= p["lon"] <= e + 0.015]
        if len(pts) > len(best):
            best = pts
    if len(best) < 3:
        return None
    best = simplify(best, 8, lat0)
    if side == "E":
        best.sort(key=lambda p: p[0])
        pad = e + 0.02
        ring = best + [[best[-1][0], pad], [best[0][0], pad]]
    elif side == "W":
        best.sort(key=lambda p: p[0])
        pad = w - 0.02
        ring = best + [[best[-1][0], pad], [best[0][0], pad]]
    elif side == "S":
        best.sort(key=lambda p: p[1])
        pad = s - 0.02
        ring = best + [[pad, best[-1][1]], [pad, best[0][1]]]
    else:
        return None
    return rounded(ring)


def norm_name(s):
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def map_vp_kind(cat, name):
    txt = f"{cat} {name}".lower()
    if any(k in txt for k in ("chùa", "pagoda", "temple", "đền", "nhà thờ", "church", "cathedral")):
        return "church" if ("nhà thờ" in txt or "church" in txt or "cathedral" in txt) else "temple"
    if any(k in txt for k in ("bảo tàng", "museum")):
        return "museum"
    if any(k in txt for k in ("chợ", "market")):
        return "market"
    if any(k in txt for k in ("cầu", "bridge")):
        return "bridge"
    if any(k in txt for k in ("bãi biển", "beach", "biển")):
        return "beach"
    if any(k in txt for k in ("thác", "hồ", "đồi", "núi", "vườn", "hang", "động", "park", "garden", "lake", "waterfall")):
        return "nature"
    if any(k in txt for k in ("di tích", "historic", "dinh", "biệt điện")):
        return "heritage"
    return "sight"


def main():
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    maps_doc = json.loads(io.open("data/maps.json", encoding="utf-8").read())
    bld_doc = json.loads(io.open("data/buildings.json", encoding="utf-8").read())
    eat_doc = json.loads(io.open("data/eateries.json", encoding="utf-8").read())
    vp_list = json.loads(io.open("data/_crawl/vietnam_places_expanded.json", encoding="utf-8").read())

    # Preserve existing eateries and dedupe key
    existing_eateries = [e for e in eat_doc["eateries"] if e.get("zone") not in NEW_ZONES]
    seen_eat = {f"{e['name'].lower()}@{e['at'][0]:.4f},{e['at'][1]:.4f}" for e in existing_eateries}
    added_eateries = []

    for zid, cfg in NEW_ZONES.items():
        print(f"\n=== Crawling {zid} ({cfg['name']}) ===")
        bbox = cfg["bbox"]
        lat0 = cfg["center"][0]

        data_parts = fetch_zone_osm(zid, bbox, bool(cfg["sea"]))
        hw_els = data_parts["hw"]
        wt_els = data_parts["water"]
        bld_els = data_parts["bld"]
        mk_els = data_parts["marks"]
        coast_els = data_parts.get("coast", [])
        eat_els = data_parts["eat"]

        # Streets
        streets = []
        for el in hw_els:
            tags = el.get("tags") or {}
            geom = el.get("geometry")
            hw = tags.get("highway")
            if not geom or hw not in WIDTH:
                continue
            pts = simplify([[g["lat"], g["lon"]] for g in geom], 4, lat0)
            if len(pts) >= 2:
                st = {"n": tags.get("name", ""), "w": WIDTH[hw], "l": rounded(pts)}
                streets.append(st)
        by_name = collections.defaultdict(list)
        for st in streets:
            if st["n"]:
                by_name[st["n"]].append(st)
        for nm, segs in by_name.items():
            longest = max(segs, key=lambda x: len(x["l"]))
            for x in segs:
                if x is longest:
                    x["lbl"] = True

        # Water
        water, water_lines = [], []
        for el in wt_els:
            tags = el.get("tags") or {}
            geom = el.get("geometry")
            if not geom:
                if el.get("type") == "relation":
                    for m in el.get("members") or []:
                        if m.get("type") == "way" and m.get("role") != "inner" and m.get("geometry"):
                            pts = simplify([[p["lat"], p["lon"]] for p in m["geometry"]], 6, lat0)
                            if len(pts) >= 4:
                                water.append(rounded(pts))
                continue
            pts = simplify([[g["lat"], g["lon"]] for g in geom], 6, lat0)
            closed = tags.get("waterway") != "river"
            if closed and len(pts) >= 4:
                water.append(rounded(pts))
            elif not closed and len(pts) >= 2:
                water_lines.append(rounded(pts))
        if cfg["sea"] and coast_els:
            ring = sea_polygon(coast_els, bbox, lat0, cfg["sea"])
            if ring:
                water.append(ring)
        water.sort(key=len, reverse=True)

        # Buildings
        blds = []
        for el in bld_els:
            geom = el.get("geometry")
            if not geom or len(geom) < 4:
                continue
            pts = [[g["lat"], g["lon"]] for g in geom]
            area = poly_area_m2(pts, lat0)
            if area < MIN_BUILDING_M2:
                continue
            pts = simplify(pts, 1.5, lat0)
            if len(pts) >= 4:
                blds.append((area, rounded(pts)))
        blds.sort(key=lambda x: x[0], reverse=True)
        bld_doc[zid] = [b[1] for b in blds[:MAX_BUILDINGS]]

        # Landmarks: combine OSM landmarks + curated Google Maps landmarks inside < 3.6 km
        marks = []
        seen_names = set()
        for el in mk_els:
            tags = el.get("tags") or {}
            nm = (tags.get("name") or "").strip()
            if len(nm) <= 3 or JUNK_MARK.search(nm):
                continue
            nn = norm_name(nm)
            if nn in seen_names:
                continue
            kind = None
            for k, v, t in LANDMARK_KIND:
                if k in tags and (v is None or tags[k] == v):
                    kind = t
                    break
            if kind and tags.get("bridge") in ("yes", "viaduct", "covered"):
                kind = "bridge"
            if not kind:
                continue
            if el["type"] == "node":
                at = [round(el["lat"], 5), round(el["lon"], 5)]
            elif el.get("geometry"):
                g = el["geometry"]
                at = [round(sum(p["lat"] for p in g) / len(g), 5), round(sum(p["lon"] for p in g) / len(g), 5)]
            else:
                continue
            if dist_m(cfg["center"], at) > 3600:
                continue
            seen_names.add(nn)
            en_name = (tags.get("name:en") or "").strip()
            rec = {
                "n": nm,
                "t": kind,
                "at": at,
                "src": "osm",
                "osm": f"{el['type']}/{el['id']}",
            }
            if en_name and en_name != nm:
                rec["en"] = en_name
            marks.append(rec)

        # Add high-signal Google Maps tourist places from vietnam_places_expanded.json
        vp_candidates = []
        for x in vp_list:
            if not x.get("place_id") or not x.get("name") or not x.get("latitude") or not x.get("longitude"):
                continue
            if "Quán ăn" in str(x.get("group") or ""):
                continue
            at = [round(float(x["latitude"]), 5), round(float(x["longitude"]), 5)]
            if dist_m(cfg["center"], at) > 3600:
                continue
            vp_candidates.append((float(x.get("reviews") or 0), x, at))
        vp_candidates.sort(key=lambda r: r[0], reverse=True)

        added_gmaps = 0
        for rev, x, at in vp_candidates:
            nm = x["name"].strip()
            if len(nm) <= 3 or JUNK_MARK.search(nm):
                continue
            nn = norm_name(nm)
            if nn in seen_names:
                continue
            # Also skip if very close (< 90m) to an existing landmark with similar token
            if any(dist_m(m["at"], at) < 90 for m in marks):
                continue
            seen_names.add(nn)
            note = (x.get("description") or "").strip()
            if not note:
                note = (x.get("category") or "Local landmark").strip()
            rec = {
                "n": nm,
                "t": map_vp_kind(x.get("category") or "", nm),
                "at": at,
                "src": "gmaps",
                "gmaps": x["place_id"],
                "note": note,
            }
            if rev >= 1500:
                rec["star"] = True
            marks.append(rec)
            added_gmaps += 1
            if added_gmaps >= 16:
                break

        marks.sort(key=lambda m: (not m.get("star"), m["src"] != "gmaps", m["n"]))
        marks = marks[:36]

        s, w, n, e = bbox
        maps_doc["zones"][zid] = {
            "name": cfg["name"],
            "center": list(cfg["center"]),
            "spanM": cfg["spanM"],
            "bbox": [[n, w], [s, e]],
            "water": water,
            "waterLines": water_lines,
            "streets": streets,
            "landmarks": marks,
        }

        # Eateries for this zone
        z_eat = 0
        for el in eat_els:
            t = el.get("tags") or {}
            nm = (t.get("name") or "").strip()
            if len(nm) < 3 or JUNK_EAT.match(nm):
                continue
            kind = KIND_EAT.get(t.get("amenity"))
            if not kind:
                continue
            if el.get("lat") is not None:
                at = [el["lat"], el["lon"]]
            elif el.get("center"):
                at = [el["center"]["lat"], el["center"]["lon"]]
            else:
                continue
            if not (s <= at[0] <= n and w <= at[1] <= e):
                continue
            key = f"{nm.lower()}@{at[0]:.4f},{at[1]:.4f}"
            if key in seen_eat:
                continue
            seen_eat.add(key)
            rec = collections.OrderedDict(
                id=f"osm-{el['type']}-{el['id']}",
                name=nm,
                at=[round(at[0], 5), round(at[1], 5)],
                kind=kind,
                zone=zid,
            )
            if t.get("addr:street"):
                rec["street"] = t["addr:street"]
            if t.get("addr:housenumber"):
                rec["no"] = t["addr:housenumber"]
            if t.get("cuisine"):
                rec["cuisine"] = t["cuisine"]
            if t.get("opening_hours"):
                rec["hours"] = t["opening_hours"]
            if t.get("phone") or t.get("contact:phone"):
                rec["phone"] = t.get("phone") or t.get("contact:phone")
            if t.get("website") or t.get("contact:website"):
                rec["web"] = t.get("website") or t.get("contact:website")
            if t.get("diet:vegetarian") == "yes" or t.get("diet:vegan") == "yes":
                rec["veg"] = True
            added_eateries.append(rec)
            z_eat += 1

        print(
            f"   -> {len(streets)} streets, {len(water)} water, {len(bld_doc[zid])} buildings, "
            f"{len(marks)} landmarks, {z_eat} new OSM eateries"
        )

    # Merge eateries and update _bbox
    all_eat = existing_eateries + added_eateries
    all_eat.sort(key=lambda r: (r["zone"], 0 if r.get("street") else 1, r["name"]))
    eat_doc["eateries"] = all_eat
    eat_doc["_fetched"] = time.strftime("%Y-%m")
    if "_bbox" not in eat_doc:
        eat_doc["_bbox"] = {}
    for zid, cfg in NEW_ZONES.items():
        s, w, n, e = cfg["bbox"]
        eat_doc["_bbox"][zid] = [[n, w], [s, e]]

    io.open("data/maps.json", "w", encoding="utf-8").write(json.dumps(maps_doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    io.open("data/buildings.json", "w", encoding="utf-8").write(json.dumps(bld_doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    io.open("data/eateries.json", "w", encoding="utf-8").write(json.dumps(eat_doc, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"\nDONE: maps.json ({len(maps_doc['zones'])} zones), buildings.json, eateries.json ({len(all_eat)} total)")


if __name__ == "__main__":
    main()
