"""City Model Quality Atlas: build, check and resolve.

  python tools/atlas.py build                       write links, catalogues, indexes and 3D scenes from the records
  python tools/atlas.py check                       validate everything; needs `pip install jsonschema`
  python tools/atlas.py resolve val3dity 303        which defect does this code stand for?

The records in defects/, requirements/, guides/, sources/ and fixtures/ are written by hand.
The keys in GENERATED, every catalog.json, index.json, resolve/index.json and scene.json are written by `build`.
`build` also fills in a missing format, sha256 or bytes of a test file. It never changes one that is there.
"""
import hashlib, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import geometry

ROOT = Path(__file__).resolve().parent.parent
GENERATED = ("codes_in_sources", "fixtures", "links")
FOLDER = {"V3D": "val3dity", "HFT": "citydoctor", "QIE": "qie"}  # short id prefixes used by the records; others equal the folder
GROUPS = {
    "defects": "Defect concepts: what can be wrong, independent of any tool.",
    "requirements": "Requirements of CityGML 2.0 and 3.0 on buildings and the core module.",
    "sources": "Tools, standards and papers, each with its own codes and their mapping to defects or requirements.",
    "guides": "Repair knowledge for each defect: causes, tested repairs, risks, evidence needed.",
    "fixtures": "Test models, each linked to the defect and variant it shows.",
}


def slug(record_id):
    return record_id.replace(":", "_")


def path_of(rec):
    t, i = rec["type"], rec["id"]
    if t == "fixture":
        prefix, name = i.split("/", 1)
        return f"fixtures/{FOLDER.get(prefix, prefix)}/{name.replace(' ', '_')}/fixture.json"
    if t == "evidence_kinds":
        return "guides/evidence-kinds.json"
    return {"defect": "defects", "requirement": "requirements", "source": "sources", "guide": "guides"}[t] + f"/{slug(i.removeprefix('guide:'))}.json"


def record_files():
    for group in GROUPS:
        for p in sorted((ROOT / group).glob("*/*/fixture.json" if group == "fixtures" else "*.json"), key=Path.as_posix):  # paths themselves sort differently on Windows and Linux
            if p.name != "catalog.json":
                yield p.relative_to(ROOT).as_posix()


def load():
    return {p: json.loads((ROOT / p).read_text(encoding="utf-8")) for p in record_files()}


def dump(data, compact=False):
    kw = {"separators": (",", ":")} if compact else {"indent": 2}
    return json.dumps(data, ensure_ascii=False, **kw) + "\n"


def title_of(rec):
    return "Repair guide" if rec["type"] == "guide" else rec["title"]


def link(rel, src, dst, title, media="application/json"):
    up = "../" * src.count("/")
    a, b = src.split("/")[:-1], dst.split("/")
    while a and len(b) > 1 and a[0] == b[0]:  # shortest relative path
        a, b, up = a[1:], b[1:], up[3:]
    return {"rel": rel, "href": (up or "./") + "/".join(b), "type": media, "title": title}


def scene(folder, rec, by_id):
    """Geometry of one fixture and its repaired versions, shifted to a common local origin, ready for the 3D view."""
    models = [("defective" if rec["role"] == "defect" else "input", [folder / f["path"] for f in rec["files"]], rec["licence"]["spdx"])]
    models += [(r["tool"], [folder / r["path"]], rec["licence"]["spdx"]) for r in rec.get("repairs", [])]
    if rec.get("known_correct"):
        good = by_id[rec["known_correct"]]
        models.append(("known correct", [(ROOT / path_of(good)).parent / f["path"] for f in good["files"]], good["licence"]["spdx"]))
    read = []
    for label, paths, spdx in models:
        try:
            faces = geometry.read(paths)
        except ValueError:  # a file that is broken on purpose
            faces = []
        if any(f["rings"] for f in faces):
            read.append((label, faces, spdx, paths[0].suffix == ".gml"))
    if not read or read[0][0] not in ("defective", "input"):
        return None
    pts = [p for faces in [read[0][1]] for f in faces for r in f["rings"] for p in r]
    origin = [min(p[i] for p in pts) for i in range(3)]
    move = lambda p: [round(p[i] - origin[i], 6) for i in range(3)]
    keep = ("object", "solid", "shell", "type")
    out = {"origin": origin, "models": [{"label": label, "licence": spdx, "closing_point_written": gml, "faces": [
        {"rings": [[move(p) for p in r] for r in f["rings"]], **{k: f[k] for k in keep if f.get(k) is not None}} for f in faces]} for label, faces, spdx, gml in read]}
    loc = rec.get("location", {})
    out["highlight"] = {k: ([[move(p) for p in e] for e in v] if k == "edges" else [move(p) for p in v] if k == "points" else v)
                        for k, v in loc.items() if k != "basis"}
    return out


def generate():
    """All generated content as {path: text}."""
    recs = load()
    by_id = {r["id"]: r for r in recs.values()}
    for r in recs.values():
        for k in GENERATED:
            r.pop(k, None)
    of = lambda t: [r for r in recs.values() if r["type"] == t]
    codes, shown, resolve, out = {}, {}, {}, {}
    for s in of("source"):
        for c in s["codes"]:
            entry = {k: c[k] for k in ("text", "versions", "kind", "note") if c.get(k)}
            if c["code"]:
                resolve.setdefault(s["id"], {}).setdefault(c["code"], []).append({**entry, "maps_to": c["maps_to"]})
            for m in c["maps_to"]:
                codes.setdefault(m["target"], []).append({"source": s["id"], "code": c["code"], **entry, "relation": m["relation"], **({"note": m["note"]} if m.get("note") else {})})
    for f in of("fixture"):
        for d in f["demonstrates"]:
            shown.setdefault(d["defect"], []).append((f, d))
    scenes = {}
    for f in of("fixture"):
        if f["availability"] == "included":
            p = path_of(f)
            s = scene((ROOT / p).parent, f, by_id)
            if s:
                scenes[f["id"]] = p.replace("fixture.json", "scene.json")
                out[scenes[f["id"]]] = dump(s, compact=True)
    index = []
    for p, r in recs.items():
        t, i = r["type"], r["id"]
        group = p.split("/")[0]
        links = [link("root", p, "catalog.json", "City Model Quality Atlas"), link("parent", p, f"{group}/catalog.json", group)]
        to = lambda rel, rid: links.append(link(rel, p, path_of(by_id[rid]), title_of(by_id[rid])))
        if t in ("defect", "requirement"):
            r["codes_in_sources"] = codes.get(i, [])
        if t == "defect":
            r["fixtures"] = [{"fixture": f["id"], "title": f["title"], "link": d["link"], **({"variant": d["variant"]} if d.get("variant") else {}), "availability": f["availability"],
                              "repaired_versions": len(f.get("repairs", [])), "scene": f["id"] in scenes, "href": link("", p, path_of(f), "")["href"]} for f, d in shown.get(i, [])]
            to("guide", "guide:" + i)
            for x in r.get("requirements", []): to("requirement", x["requirement"])
            for x in r.get("distinguish_from", []): to("similar", x["defect"])
            index.append({"id": i, "title": r["title"], "definition": r["definition"], **{k: r["category"][k] for k in ("domain", "level")}, "formats": [{k: x[k] for k in ("format", "applies", "classes") if k in x} for x in r["formats"]],
                          "codes": sorted({f"{c['source']} {c['code']}" for c in r["codes_in_sources"] if c["code"]}), "fixtures": len(r["fixtures"]),
                          "scenes": sum(x["scene"] for x in r["fixtures"]), "repair_knowledge": by_id["guide:" + i]["evidence_level"], "href": p})
        if t == "requirement":
            for x in r.get("related_defects", []): to("defect", x["defect"])
        if t == "guide":
            to("defect", r["defect"])
            to("evidence", "evidence-kinds")
        if t == "fixture":
            to("source", r["source"]["source"])
            for x in dict.fromkeys(d["defect"] for d in r["demonstrates"]): to("defect", x)
            if i in scenes: links.append(link("scene", p, scenes[i], "Geometry for the 3D view"))
        r["links"] = links
        out[p] = dump(r)
    for group, text in GROUPS.items():
        p = f"{group}/catalog.json"
        out[p] = dump({"type": "Catalog", "id": group, "title": group.capitalize(), "description": text, "links":
                       [link("root", p, "catalog.json", "City Model Quality Atlas"), link("parent", p, "catalog.json", "City Model Quality Atlas")]
                       + [link("item", p, q, f"Repair guide: {by_id[r['defect']]['title']}" if r["type"] == "guide" else r["title"]) for q, r in recs.items() if q.startswith(group + "/")]})
    p = "catalog.json"
    out[p] = dump({"type": "Catalog", "id": "city-model-quality-atlas", "title": "City Model Quality Atlas", "description":
                   "Defects, rules and test models for 3D city models in CityGML and CityJSON: which defect a code stands for, how it differs from similar ones, test models, and what is known about its repair.",
                   "links": [link("root", p, p, "City Model Quality Atlas"), link("agents", p, "AGENTS.md", "How agents use and extend this catalogue", "text/markdown"),
                             link("describedby", p, "README.md", "Overview", "text/markdown"), link("index", p, "index.json", "All defects, sources, requirements and test models in one file"),
                             link("resolve", p, "resolve/index.json", "Source and code to defect or requirement")]
                   + [link("child", p, f"{g}/catalog.json", g.capitalize()) for g in GROUPS]
                   + [link("schema", p, q.relative_to(ROOT).as_posix(), q.name, "application/schema+json") for q in sorted((ROOT / "schemas").glob("*.json"), key=Path.as_posix)]})
    out["index.json"] = dump({"title": "All defects, sources, requirements and test models", "defects": index,
                              "sources": [{**{k: s[k] for k in ("id", "title", "source_type", "publisher", "summary", "version")}, "codes": len({c["code"] or c.get("text") for c in s["codes"] if c["kind"] != "no_code"}), "href": path_of(s)} for s in of("source")],
                              "requirements": [{**{k: q[k] for k in ("id", "title", "format", "module", "section", "citygml_classes")}, "href": path_of(q)} for q in of("requirement")],
                              "fixtures": [{**{k: f[k] for k in ("id", "title", "role")}, "source": f["source"]["source"], "scene": f["id"] in scenes, "href": path_of(f)} for f in of("fixture")]})
    out["resolve/index.json"] = dump({"title": "Source, code, version to defect or requirement", "how_to_read": "The relation says what the code is compared with the target: 'narrower' = the code covers less than the defect.", "sources": resolve})
    return out


def format_of(path):
    """Format and version as the file itself states them; None if it does not."""
    if path.suffix in (".poly", ".obj"): return path.suffix[1:].upper()
    text = path.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"http://www\.opengis\.net/citygml/(?:building/)?(\d\.\d)" if path.suffix == ".gml" else r'"version"\s*:\s*"(\d\.\d)"', text)
    return m and ("CityGML " if path.suffix == ".gml" else "CityJSON ") + m[1]


def fill_from_files():
    for p, r in load().items():
        if r["type"] == "fixture" and r.get("files") and not r.get("format"):
            found = format_of((ROOT / p).parent / r["files"][0]["path"])
            if found:
                r["format"] = found
                (ROOT / p).write_text(dump(r), encoding="utf-8", newline="\n")
        missing = [f for f in r.get("files", []) + r.get("repairs", []) if not f.get("sha256")] if r["type"] == "fixture" else []
        for f in missing:
            data = (ROOT / p).parent.joinpath(f["path"]).read_bytes()
            f["sha256"] = hashlib.sha256(data).hexdigest()
            if f in r.get("files", []): f["bytes"] = len(data)
        if missing: (ROOT / p).write_text(dump(r), encoding="utf-8", newline="\n")


def build():
    fill_from_files()
    new = generate()
    for p in ROOT.glob("fixtures/*/*/scene.json"):
        if p.relative_to(ROOT).as_posix() not in new:
            p.unlink()
    for p, text in new.items():
        (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / p).write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(new)} files written")


def check():
    from jsonschema import Draft202012Validator
    from referencing import Registry, Resource
    errors, recs = [], load()
    say = lambda p, msg: errors.append(f"{p}: {msg}")
    schemas = {p.name: json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "schemas").glob("*.json")}
    registry = Registry().with_resources((n, Resource.from_contents(s)) for n, s in schemas.items())
    validate = {n.split(".")[0]: Draft202012Validator(s, registry=registry) for n, s in schemas.items()}
    for p, r in recs.items():
        for e in validate[r["type"].replace("_", "-")].iter_errors(r):
            say(p, f"{'/'.join(map(str, e.path))}: {e.message[:200]}")
        if path_of(r) != p: say(p, f"id {r['id']} belongs into {path_of(r)}")
    for text in re.findall(r"```json\n(.*?)```", (ROOT / "CONTRIBUTING.md").read_text(encoding="utf-8"), re.S):  # the examples must follow the schemas too
        r = json.loads(text)
        for f in r.get("files", []): f.update(sha256="0" * 64, bytes=0)  # filled in by build
        for e in validate[r["type"]].iter_errors(r): say("CONTRIBUTING.md", f"example {r['id']}: {e.message[:200]}")
    if errors: return errors  # the checks below rely on the structure

    by_id = {}
    for p, r in recs.items():
        if r["id"] in by_id: say(p, f"id {r['id']} used twice")
        by_id[r["id"]] = r
    titles = {}
    for p, r in recs.items():
        if "title" not in r: continue
        if re.search(r"_|\.(gml|json|poly|obj)\b", r["title"]): say(p, f"title '{r['title']}' looks like a code or file name; write what a person would call it")
        if titles.setdefault((r["type"], r["title"].lower()), p) != p: say(p, f"title '{r['title']}' is also used by {titles[r['type'], r['title'].lower()]}")
    def ref(p, rid, *types):
        if by_id.get(rid, {}).get("type") not in types: say(p, f"{rid} is not a known {' or '.join(types)}")
    for p, r in recs.items():
        t = r["type"]
        if t == "defect":
            ref(p, "guide:" + r["id"], "guide")
            names = [x["format"] for x in r["formats"]]
            for x in {x for x in names if names.count(x) > 1}: say(p, f"{x} is listed twice in formats")
            for x in r.get("distinguish_from", []): ref(p, x["defect"], "defect")
            for x in r.get("requirements", []): ref(p, x["requirement"], "requirement")
        if t == "requirement":
            for x in r.get("related_defects", []): ref(p, x["defect"], "defect")
        if t == "guide":
            ref(p, r["defect"], "defect")
            kinds = {k["id"] for k in by_id["evidence-kinds"]["kinds"]}
            for x in r.get("untested_proposals", []):
                for k in x.get("evidence_first", []) + x.get("evidence_next", []):
                    if k not in kinds: say(p, f"unknown kind of evidence {k}")
        if t == "source":
            for c in r["codes"]:
                for m in c["maps_to"]: ref(p, m["target"], m["target_type"])
        if t == "fixture":
            ref(p, r["source"]["source"], "source")
            if r.get("known_correct"): ref(p, r["known_correct"], "fixture")
            for d in r["demonstrates"]:
                ref(p, d["defect"], "defect")
                if d.get("variant") and d["variant"] not in {v["id"] for v in by_id.get(d["defect"], {}).get("variants", [])}: say(p, f"{d['defect']} has no variant {d['variant']}")
            folder = (ROOT / p).parent
            if r.get("files") and (folder / r["files"][0]["path"]).is_file() and format_of(folder / r["files"][0]["path"]) not in (None, r.get("format")): say(p, f"format is {r.get('format')}, the file says {format_of(folder / r['files'][0]['path'])}")
            listed = {f["path"]: f for f in r.get("files", []) + r.get("repairs", [])}
            on_disk = {q.relative_to(folder).as_posix() for q in folder.rglob("*") if q.is_file()} - {"fixture.json", "scene.json"}
            for name in on_disk ^ set(listed): say(p, f"{name} is {'not listed in the record' if name in on_disk else 'missing'}")
            for name in on_disk & set(listed):
                if hashlib.sha256((folder / name).read_bytes()).hexdigest() != listed[name]["sha256"]: say(p, f"{name}: SHA-256 differs")
            if on_disk and r["licence"]["spdx"] and not (ROOT / "LICENSES" / f"{r['licence']['spdx']}.txt").is_file(): say(p, f"text of the licence {r['licence']['spdx']} is missing in LICENSES/")
            if on_disk and not r["licence"]["spdx"]: say(p, "files without a stated licence must not be copied; use availability reference_only")
    if errors: return errors

    new = generate()
    for p, text in new.items():
        f = ROOT / p
        if not f.exists() or f.read_text(encoding="utf-8") != text: say(p, "out of date, run: python tools/atlas.py build")
        if p.endswith("catalog.json") or p in recs:
            d = json.loads(text)
            if p.endswith("catalog.json"):
                for e in validate["catalog"].iter_errors(d): say(p, e.message[:200])
            for l in d["links"]:
                if not (f.parent / l["href"]).resolve().is_file(): say(p, f"broken link {l['href']}")
    return errors


def resolve(source, code):
    entries = json.loads((ROOT / "resolve/index.json").read_text(encoding="utf-8"))["sources"]
    if source not in entries: sys.exit(f"unknown source {source}; known: {', '.join(sorted(entries))}")
    if code not in entries[source]: sys.exit(f"{source} has no code {code} in the Atlas. That does not mean the code does not exist.")
    recs = {r["id"]: r for r in load().values()}
    print(dump([{**e, "maps_to": [{**m, "title": title_of(recs[m["target"]]), "record": path_of(recs[m["target"]])} for m in e["maps_to"]]} for e in entries[source][code]]), end="")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    cmd = sys.argv[1:]
    if cmd == ["build"]:
        try: build()
        except KeyError as e: sys.exit(f"build stopped at {e}: a record lacks a field or points to a record that does not exist. Run `python tools/atlas.py check`; it names the file.")
    elif cmd == ["check"]:
        found = check()
        print("\n".join(found) or "ATLAS OK")
        sys.exit(bool(found))
    elif len(cmd) == 3 and cmd[0] == "resolve": resolve(*cmd[1:])
    else: sys.exit(__doc__)
