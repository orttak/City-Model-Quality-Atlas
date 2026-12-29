"""Read the geometry of a test file as plain polygons. No repair, no check: points stay as they are written.

A face is {"rings": [[[x, y, z], ...], ...], "object": id, "solid": n, "shell": n, "type": surface type or None}.
The order of the faces is the order in the file, so a face index in a validator report stays usable.
Formats: .gml (CityGML 1/2), .json (CityJSON), .poly (as val3dity reads it), .obj.
"""
import json
import pathlib
import xml.etree.ElementTree as ET

SURFACES = {"RoofSurface", "WallSurface", "GroundSurface", "ClosureSurface", "OuterFloorSurface", "OuterCeilingSurface",
            "FloorSurface", "InteriorWallSurface", "CeilingSurface", "Window", "Door"}
XLINK = "{http://www.w3.org/1999/xlink}href"
GML_IDS = ("{http://www.opengis.net/gml}id", "{http://www.opengis.net/gml/3.2}id")


def face(rings, obj="", solid=0, shell=0, kind=None):
    return {"rings": rings, "object": obj, "solid": solid, "shell": shell, "type": kind}


def local(e):
    return e.tag.rsplit("}", 1)[-1]


def gid(e):
    return next((e.get(k) for k in GML_IDS if e.get(k)), "")


def gml_ring(ring):
    out = []
    for e in ring.iter():
        if local(e) in ("posList", "pos"):
            v = [float(x) for x in (e.text or "").split()]
            out += [v[i:i + 3] for i in range(0, len(v) - 2, 3)]
    return out


def read_gml(path):
    root = ET.parse(path).getroot()
    parent = {c: p for p in root.iter() for c in p}
    polygons = [e for e in root.iter() if local(e) == "Polygon"]
    by_id = {}
    for p in polygons:
        by_id.setdefault(gid(p), p)  # a duplicate id keeps its first polygon

    def up(e, names):
        while e is not None and local(e) not in names:
            e = parent.get(e)
        return e

    def build(p, solid, shell):
        rings = [gml_ring(r) for r in p.iter() if local(r) == "LinearRing"]
        surf, obj = up(p, SURFACES), up(p, {"Building", "BuildingPart"})
        return face(rings, gid(obj) if obj is not None else "", solid, shell, local(surf) if surf is not None else None)

    faces, seen = [], set()
    for n, solid in enumerate(e for e in root.iter() if local(e) == "Solid"):
        shells = [c for c in solid if local(c) in ("exterior", "interior")]
        for h, shell in enumerate(shells):
            for e in shell.iter():
                p = e if local(e) == "Polygon" else by_id.get(e.get(XLINK).split("#")[-1]) if e.get(XLINK) else None
                if p is not None:
                    faces.append(build(p, n, h))
                    seen.add(p)
    return faces + [build(p, 0, 0) for p in polygons if p not in seen]


def read_cityjson(path):
    d = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    t = d.get("transform", {"scale": [1, 1, 1], "translate": [0, 0, 0]})
    pts = [[c * s + o for c, s, o in zip(v, t["scale"], t["translate"])] for v in d["vertices"]]
    faces, n = [], 0
    for oid, obj in d["CityObjects"].items():
        for g in obj.get("geometry", []):
            b, sem = g["boundaries"], g.get("semantics") or {}
            val = sem.get("values")
            if g["type"] in ("MultiSurface", "CompositeSurface"):
                solids, vals = [[b]], [[val]]
            elif g["type"] == "Solid":
                solids, vals = [b], [val]
            elif g["type"] in ("MultiSolid", "CompositeSolid"):
                solids, vals = b, val
            else:
                continue
            for i, solid in enumerate(solids):
                for h, shell in enumerate(solid):
                    for k, rings in enumerate(shell):
                        try:
                            kind = sem["surfaces"][vals[i][h][k]]["type"]
                        except (TypeError, KeyError, IndexError):
                            kind = None
                        faces.append(face([[pts[j] for j in r] for r in rings], oid, n + i, h, kind))
            n += len(solids)
    return faces


def read_poly(path):
    lines = [l.split() for l in pathlib.Path(path).read_text().splitlines() if l.strip() and not l.strip().startswith("#")]
    n = int(lines[0][0])
    pts = {l[0]: [float(x) for x in l[1:4]] for l in lines[1:n + 1]}
    i, faces = n + 2, []
    for _ in range(int(lines[n + 1][0])):
        head = lines[i]
        rings, holes = int(head[0]), int(head[1]) if len(head) > 1 else 0
        faces.append(face([[pts[k] for k in r[1:int(r[0]) + 1]] for r in lines[i + 1:i + 1 + rings]]))
        i += 1 + rings + holes
    return faces


def read_obj(path):
    pts, faces = [], []
    for l in pathlib.Path(path).read_text().splitlines():
        w = l.split()
        if w[:1] == ["v"]:
            pts.append([float(x) for x in w[1:4]])
        elif w[:1] == ["f"]:
            faces.append(face([[pts[int(x.split("/")[0]) - 1] for x in w[1:]]]))
    return faces


READERS = {".gml": read_gml, ".json": read_cityjson, ".poly": read_poly, ".obj": read_obj}


def read(paths):
    """One file, or several .poly files that are the shells of one solid (outer shell first)."""
    out = []
    for shell, p in enumerate(paths):
        part = READERS[pathlib.Path(p).suffix](p)
        if len(paths) > 1:
            for f in part:
                f["shell"] = shell
        out += part
    return out
