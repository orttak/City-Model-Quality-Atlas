# Contributing

You got an error on a CityGML or CityJSON model, and the Atlas does not know it, or explains it wrongly. This page says how it gets in. It holds for people and for agents.

An issue is enough. A pull request is faster.

## Step 1: What do you have?

Ask the questions in this order and stop at the first "no".

| Question | How to find out | If not |
|---|---|---|
| Does the Atlas know the code of the tool? | `python tools/atlas.py resolve val3dity 302`, or the search of the web page | [A. Add a mapping](#a-add-a-mapping) |
| Is the mapping right for your version of the tool? | field `versions` and `relation` of the answer | [A. Add a mapping](#a-add-a-mapping) |
| Does a defect describe what is wrong in the model? | `definition` and `distinguish_from` of the closest defects | [D. Propose a new defect](#d-propose-a-new-defect) |
| Does a variant of this defect look like your case? | `variants` of the defect | [B. Add a variant](#b-add-a-variant) |
| Is there a test model that shows it? | `fixtures` of the defect | [C. Add a test model](#c-add-a-test-model) |

Everything "yes"? Then the case is known and nothing has to be added. Look in the open issues too.

A new message of a tool is often not a new defect. Judge by what is wrong in the model, not by the text of the message.

## Step 2: Collect the evidence

1. **The smallest file that shows it.** Make a synthetic file instead of cutting one from a customer's or a city's model.
2. **Tool, exact version, parameters, and the original report.**
3. **The rights.** Only files with a stated licence that allows commercial use and redistribution are copied; [LICENSING.md](LICENSING.md) lists the accepted ones. By contributing records or code you agree to MIT for them. Not sure? Propose a reference (`"availability": "reference_only"`).
4. **No private data:** no addresses, owner names, real coordinates or local paths.

## Step 3: Change the records

Only write the records named here. Everything else is generated, see [the rules](#rules-for-every-record).

### A. Add a mapping

File: `sources/<source>.json`, list `codes`. One entry says what one code means in the versions that were looked at:

```jsonc
{
  "code": "302",
  "versions": "2.8.0",
  "kind": "check",
  "maps_to": [
    {"target": "GE_S_NOT_CLOSED", "target_type": "defect", "relation": "same_conditional", "note": "what differs"}
  ]
}
```

When a code changed its meaning, add an entry and keep the old one. `same` needs evidence that both conditions are equal, for example the same file reported by both. Otherwise use `same_conditional`, `narrower`, `broader` or `related`, and say why in `note`.

### B. Add a variant

File: `defects/<id>.json`, list `variants`: an `id` in small letters with hyphens, a `title` and a one-sentence `description`. Add a test model that shows it (C).

### C. Add a test model

1. Make the folder `fixtures/contrib/<name>/` and put the file in unchanged. The 3D view reads CityGML 1 and 2 (`.gml`), CityJSON (`.json`), `.poly` and `.obj`.
2. Write `fixture.json` next to it. The build fills in the format, checksum and size of the file:

```json
{
  "type": "fixture",
  "id": "contrib/open-cube",
  "title": "Cube without its top face",
  "role": "defect",
  "description": "Unit cube without its top face.",
  "demonstrates": [{"defect": "GE_S_NOT_CLOSED", "variant": "missing-face", "link": "label"}],
  "source": {"source": "atlas-research", "note": "Made for the Atlas."},
  "licence": {"spdx": "MIT", "holder": "Your name"},
  "availability": "included",
  "expected": "shell not closed",
  "validator_results": [{"tool": "val3dity 2.7.0", "result": "302"}],
  "location": {"edges": [[[0, 0, 1], [1, 0, 1]]], "basis": "made by hand"},
  "files": [{"path": "open-cube.city.json", "role": "geometry"}]
}
```

`"link": "label"` in a file made by yourself means: this is the defect you built in. If a tool repaired the file, add the output under `repaired/` and an entry in `repairs`. Choose the `verdict` by comparing with the correct model. Without one it is `valid_correctness_unknown`.

### D. Propose a new defect

Open the issue "New error" first. A maintainer decides whether it is a new defect, and gives the id. An agent does not choose an id on its own. After that the pull request holds two files, and a test model (C) if there is one.

`defects/<id>.json`, with `_` for every `:` in the file name:

```json
{
  "type": "defect",
  "id": "ucd:GE_P_EXAMPLE",
  "id_status": "proposed",
  "title": "Name that a person would use",
  "definition": "One sentence: what is wrong in the model, without naming a tool.",
  "category": {"domain": "geometry", "kind": "geometry", "level": "polygon"},
  "formats": [{"format": "CityGML 2.0", "applies": "yes", "classes": ["gml:Polygon"]}],
  "distinguish_from": [
    {"defect": "GE_P_HOLE_OUTSIDE", "difference": "How to tell it from the closest known defect.", "basis": "definition"}
  ]
}
```

List only the formats you looked at. Do not make a second defect for another CityGML version; add an entry to `formats` instead ([VERSIONS.md](VERSIONS.md)).

`guides/<id>.json`, also when nothing is known about a repair yet:

```json
{
  "type": "guide",
  "id": "guide:ucd:GE_P_EXAMPLE",
  "defect": "ucd:GE_P_EXAMPLE",
  "evidence_level": "none",
  "limitations": ["No repair of this defect was tested. Do not state a repair result."]
}
```

Then add the mapping of the code that reported it (A).

### E. Add a source, or a new version of a tool

- **New version of a tool:** run it on the test models in `fixtures/`. For each code that gives the same result, extend `versions` of the entry. For each code that is new, removed or means something else, add an entry. Then change `version` of the source.
- **New tool, standard or paper:** write `sources/<id>.json` like the ones that are there. Read its licence first and fill in `licence`; also add it to [LICENSING.md](LICENSING.md).

## Step 4: Give it a good name

Every record has two names. Do not mix them.

| Field | For | Rule |
|---|---|---|
| `id` | programs, links, file names | never renamed, never reused |
| `title` | people; the web page shows only this | plain words, at most 70 characters, no code, no file name, no "test 3" |

Good: "Gabled house with a hole beside its wall". Bad: "PO-0004-T0001". A source is called by the name people use for it; the full reference goes into `citations`.

## Step 5: Build, check, look

```
pip install jsonschema
python tools/atlas.py build
python tools/atlas.py check     # must print ATLAS OK
python -m http.server           # open http://localhost:8000/web/ and look at your page
```

The check names the file and the reason when something is wrong. GitHub runs the same check on every pull request.

## Step 6: Send it

One subject for each pull request. Say in the text whether an agent wrote it and which parts a person has checked. Agents ask the person they work for before they open an issue or a pull request.

A maintainer decides on every change of meaning: new defects, definitions, relations, verdicts and `validated_repairs`. The rest needs a green check and one review.

## Rules for every record

- State only what you saw or what a source says. Set `basis` honestly; `assumed` is allowed, a wrong `measured` is not.
- Leave out a field you cannot fill. Do not guess.
- Keep requirement, defect and check apart.
- A semantic defect gets a record only if it happens: a report on real data, a paper that counts it, or a tool that checks it. A rule of the standard alone is a requirement, not yet a defect. What a schema check already reports needs no record of its own.
- Never change the meaning of a record to fit one new observation.
- Write definitions in your own words. Do not paste text from standards.
- Never edit generated content: `codes_in_sources`, `fixtures` and `links` in records, `catalog.json`, `index.json`, `resolve/`, `scene.json`. Edit the record it comes from and run the build.
- Do not write numbers of records into the documents. They are wrong after the next contribution; the web page counts them.
- A new field or value goes into `schemas/` first, with a `description`.
