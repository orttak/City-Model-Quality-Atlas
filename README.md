# City Model Quality Atlas

Defects, rules and test models for 3D city models in CityGML and CityJSON.

**[Open the Atlas](https://orttak.github.io/City-Model-Quality-Atlas/)**

Every checking tool has its own names for the same defects. The Atlas brings them together and answers three questions:

- **What does this code mean?** val3dity 302, for example, and what other tools call the same thing.
- **What is wrong?** The defect in plain words, with a 3D example where there is one, and how it differs from similar defects.
- **What is known about the repair?** Tested repairs, their risks and limits. What nobody has tested is marked as such.

It covers buildings and the core module, for CityGML 2.0, CityGML 3.0 and CityJSON 2.0 ([what differs between them](VERSIONS.md)). It is a set of linked JSON files, not a validator and not a repair tool.

## Run it on your computer

```
python -m http.server
```

Then open <http://localhost:8000/web/>. To look up a code without the web page:

```
python tools/atlas.py resolve val3dity 302
```

AI agents and programs start at [AGENTS.md](AGENTS.md) or [catalog.json](catalog.json).

## Contents

| Folder | What is in it |
|---|---|
| `defects/` | What can be wrong in a model, independent of any tool |
| `requirements/` | Rules of the CityGML standard |
| `sources/` | Tools, standards and papers, and what their codes mean |
| `guides/` | What is known about the repair of each defect |
| `fixtures/` | Test models |
| `schemas/` | The structure of every record |
| `web/`, `tools/` | The web page, and the program that builds and checks |

`index.json`, `resolve/` and every `catalog.json` and `scene.json` are generated. Do not edit them.

## Before you rely on it

- Ids that begin with `ucd:` are proposals, not OGC codes, and may still change.
- "Valid after repair" means that val3dity 2.7.0 and CityDoctor 3.18.3 report nothing. The repaired building can still be wrong.
- Repairs were tested on small test files, not on real city data. For most defects no repair was tested.
- A mapping holds only for the tool versions named in it.

Texts such as "D06 section 6" in the field `evidence` point to reports of the research behind the Atlas. They are not in this repository.

## Contribute

You found an error that is not here? [CONTRIBUTING.md](CONTRIBUTING.md) leads you to the right kind of record, with an example of each. After every change:

```
pip install jsonschema
python tools/atlas.py build
python tools/atlas.py check
```

## Licence

Own content: MIT. The test files in `fixtures/` are GPL or LGPL; commercial use is allowed for all of them. [LICENSING.md](LICENSING.md) lists every source.
