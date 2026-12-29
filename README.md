# CityGML Quality Atlas

A reference library on defects in CityGML building models. Every tool has its own names for the same defects. The Atlas does three things:

- **Resolve.** Give a source, a code and a version. Get the common defect concept.
- **Explain.** What the defect is, which CityGML classes it concerns, which sources know it, how it differs from similar ones, and what it looks like.
- **Guide.** What is known about its repair: tested repairs, risks, limits, evidence needed. What is not known is marked as not known.

It is a set of linked JSON files. There is no server and no database. It is not a validator and not a repair tool.

## Look at it

```
python -m http.server
```

Open <http://localhost:8000/web/>. Each defect with a test geometry is shown in 3D: the defective model on the left, the versions made by repair tools or the known correct building on the right.

Agents and programs start at [AGENTS.md](AGENTS.md) or [catalog.json](catalog.json).

## Contents

| Folder | What | Number |
|---|---|---|
| `defects/` | Defect concepts: 31 with a code of the OGC Quality Interoperability Experiment, 61 with a proposed id | 92 |
| `requirements/` | Requirements of CityGML 2.0 on the core and building modules | 37 |
| `sources/` | Tools, standards and papers with their codes, versions and mappings | 20 |
| `guides/` | One repair guide for each defect, and the kinds of evidence outside the model | 92 + 1 |
| `fixtures/` | Test geometries: 106 included, 63 as a reference to the upstream file | 169 |
| `schemas/` | JSON Schema for each kind of record, and shared definitions | 8 |
| `resolve/index.json`, `index.json` | Lookup tables, generated | |

Three things are kept apart on purpose:

1. A **requirement** is a rule of the standard.
2. A **defect** is what can be wrong in a model, independent of any tool.
3. A **check** is what one tool tests in one version. It can cover more or less than the defect.

## Read this before you rely on it

- The ids with the prefix `ucd:` are proposed. They are not OGC codes and may still change (`id_status: proposed`).
- "Valid after repair" means that val3dity 2.7.0 and CityDoctor 3.18.3 report nothing. It does not mean correct. The repaired version can be another building; the 3D view shows such cases.
- The repair figures come from small test files, not from real city data. For 62 of 92 defects no repair was tested.
- 45 defects have no test geometry yet.
- A mapping holds for the versions named in it. Other versions were not looked at.

The records come from a closed research archive (D01 to D16, December 2026). Texts such as "D06 section 6" in the field `evidence` point to its reports, which are not part of this repository.

The structure follows ideas of [STAC](https://stacspec.org) (linked JSON catalogues) and [Portolan](https://portolan-sdi.org) (a catalogue that agents can find their way in). It does not implement either specification.

## Maintain it

```
pip install jsonschema
python tools/atlas.py build    # after every change of a record
python tools/atlas.py check    # schemas, ids, links, checksums, generated files
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Own content: MIT. The test files are not MIT: `fixtures/val3dity/` is GPL-3.0-or-later, `fixtures/citydoctor/` and `fixtures/own/` are LGPL-3.0-or-later. Commercial use is allowed for all of them. [LICENSING.md](LICENSING.md) lists every source with its licence and what was taken from it.
