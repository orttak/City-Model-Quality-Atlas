# Contributing

People and agents can propose three things through GitHub. An issue is enough; a pull request is better.

| You found | Issue form | Files in a pull request |
|---|---|---|
| a variant of a defect that is not listed | New defect variant | `defects/<id>.json` → `variants`, and a fixture that shows it |
| a test geometry | New test geometry | `fixtures/<collection>/<name>/` |
| a code that is mapped wrongly, or not at all | Wrong or missing mapping | `sources/<source>.json` → `codes` |

## Before you propose

1. **Search first.** Look in `index.json`, in the `variants` and `distinguish_from` of the closest defects, and in the open issues.
2. **Is it a new variant or a new defect?** It is a variant if the definition of an existing defect covers it. If no definition does, open an issue. A new defect id is decided by a maintainer, not in a pull request by an agent.
3. **Bring evidence that others can repeat:** the smallest file that shows it, tool name, exact version, parameters, and the original report.
4. **Check the rights.** Only files with a stated licence that allows commercial use and redistribution are copied; [LICENSING.md](LICENSING.md) lists the accepted licences. By contributing records or code you agree to MIT for them. If you are not sure, propose a reference (`reference_only`). Make a synthetic file instead of cutting one from a customer's or a city's model.
5. **Remove private data:** addresses, owner names, real coordinates, local paths.

## Rules for records

- State only what you saw or what a source says. Set `basis` honestly; `assumed` is allowed, a wrong `measured` is not.
- Leave out a field you cannot fill. Do not guess.
- Keep requirement, defect and check apart.
- A mapping names the version that was looked at. When a code changed its meaning, add an entry; do not overwrite the old one.
- `same` needs evidence that both conditions are equal, for example the same file reported by both. Otherwise use `same_conditional`, `narrower`, `broader` or `related`, and say why in `note`.
- Ids are never reused or renamed in a contribution.
- Write definitions in your own words. Do not paste text from standards.
- Never edit generated content: `codes_in_sources`, `fixtures` and `links` in records, `catalog.json`, `index.json`, `resolve/`, `scene.json`.

## Add a test geometry

1. Make the folder `fixtures/<collection>/<name>/`. Use the collection `contrib` for new files made for the Atlas. The id is `contrib/<name>`.
2. Put the file in unchanged. Readable for the 3D view: CityGML 1 and 2 (`.gml`), CityJSON (`.json`), `.poly`, `.obj`.
3. Write `fixture.json`:

```json
{
  "type": "fixture",
  "id": "contrib/open-cube",
  "role": "defect",
  "description": "Unit cube without its top face.",
  "demonstrates": [{"defect": "GE_S_NOT_CLOSED", "variant": "missing-face", "link": "label"}],
  "source": {"source": "atlas-research", "note": "Made for the Atlas."},
  "licence": {"spdx": "MIT", "holder": "Your name"},
  "availability": "included",
  "expected": "shell not closed",
  "validator_results": [{"tool": "val3dity 2.7.0", "result": "302"}],
  "location": {"edges": [[[0, 0, 1], [1, 0, 1]]], "basis": "made by hand"},
  "files": [{"path": "open-cube.city.json", "role": "geometry", "sha256": "…", "bytes": 1234}]
}
```

   In a label for a file made by yourself, `label` means: this is the defect you built in.
4. If a tool repaired it, add the output under `repaired/` and an entry in `repairs`. Choose the `verdict` by comparing with the correct model. Without one it is `valid_correctness_unknown`.

## Send it

```
pip install jsonschema
python tools/atlas.py build
python tools/atlas.py check     # must print ATLAS OK
```

One subject for each pull request. Say in the text whether an agent wrote it and which parts a person has checked. The same check runs on GitHub. A maintainer decides on every change of meaning: definitions, relations, verdicts, `validated_repairs`.

Agents: ask the person you work for before you open an issue or a pull request under their name.
