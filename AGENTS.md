# How agents use and extend this catalogue

The City Model Quality Atlas answers questions about defects in building models in CityGML and CityJSON. It is reference data in JSON; the structure follows ideas of [STAC](https://stacspec.org) and [Portolan](https://portolan-sdi.org) but implements neither. All links are relative, so it works from a clone and over HTTP.

- You want an **answer**: read "Find a record" and the part that fits the question. Change nothing.
- You want to **add or correct** something: go to [Add or correct a record](#add-or-correct-a-record).

## Find a record

Start at `catalog.json` and follow `links` by `rel`: `child` leads to a folder, `item` to a record, `parent` and `root` back. Shorter ways:

| You have | Read |
|---|---|
| a code from a tool | `resolve/index.json` → `sources[<source>][<code>]`, or `python tools/atlas.py resolve <source> <code>` (in Git Bash put `MSYS_NO_PATHCONV=1` before it when the code begins with `/`, such as `/req/building/boundaries`) |
| a word or a CityGML class | `index.json`: all defects, sources, requirements and test models with id and title |
| a defect id | `defects/<id>.json`; every `:` in the id is a `_` in the file name |
| a question on repair | `guides/<id>.json` |
| a requirement of the standard | `requirements/<id>.json` |

Source ids are the file names in `sources/`, for example `val3dity`, `citydoctor`, `citygmlhealer`, `ogc-qie`. The meaning of every field and value is in `schemas/`.

Every record has an `id` and a `title`. Use the `id` in programs and links. Show the `title` to people, with the `id` behind it if they need it.

## Resolve a code

1. Ask for source, code **and version**. Numbers change their meaning. val3dity 401 and 402 changed places at v1.1; 303 and 304 became one code (303) at 2.0.0; 308 became 405.
2. Take the entry whose `versions` covers the version in question. If none does, say so. Do not take over the mapping of another version without saying it.
3. Read `relation`. It says what the code is compared with the target:
   - `same`: the same defect. `same_conditional`: the same, but tolerance, input or scope differ; report the `note`.
   - `narrower` / `broader`: the code covers less / more than the defect. A broader code does not prove this defect.
   - `related`, `unresolved`: do not present them as a match.
4. Read `kind`. `tool_status`, `repair_id`, `repair_routine` and `requirement_id` are not findings about the model.
5. A code that is missing here is not proof that it does not exist.

Do not mix the layers. A requirement (`CO-…`) is a rule of the standard and belongs to one version, named in `format` (ids with `CO-v3:` are from CityGML 3.0; the official id is the code in the source `citygml-3.0`), a defect is what is wrong, a check is what a tool tests. A tool that reports nothing does not prove that a requirement is met.

## Explain a defect

Read the version of the file first, then the entry of `formats` for it: `applies` says whether the defect exists there, `classes` how its classes are called. If the format is not listed, say that nobody has looked at it; do not take over another version.

Use `definition`, then `variants`, then `distinguish_from`. `codes_in_sources` lists who knows it. `fixtures` lists test models with the variant they show. Mention `id_status: proposed` when you use such an id outside the Atlas.

## Guide a repair

1. Read `evidence_level` first. With `proposals_only` or `none`, no repair was tested: say that, and do not state a success rate.
2. Check `do_not_auto_repair_when` before you change a model. If one point applies, or cannot be ruled out, stop and ask for the data in `evidence_needed`.
3. `validated_repairs` hold only within their `limit`.
4. In `repair_results`, "valid" means that two validators report nothing. It does not mean correct. Read `known_building` where it exists.
5. Pass on the `basis` of a statement: `measured`, `upstream`, `definition` or `assumed`.
6. Unknown stays unknown. Do not fill a missing field from general knowledge without marking it as your own.

After a repair, compare more than validity: extent, volume, number of polygons, ids and surface types.

## Use a test model

- `availability: included`: files are next to `fixture.json`, unchanged from upstream. Check `sha256`. `reference_only`: fetch the file from `source.url` and compare the hash.
- `demonstrates[].link` says how strong the label is. `label` is an expected result stated upstream; `observed` is only a validator report.
- `role: control` files are free of the defect. Use them to find false alarms.
- Several `.poly` files form one solid: outer shell first, then inner shells.
- Keep the licence with the file (`licence.spdx`). GPL and LGPL files stay under GPL and LGPL. `LICENSING.md` explains what that means when you pass them on.
- `scene.json` is for display only. It is shifted to a local origin. Do not validate or measure it.

## Data quality

- Codes were collected in December 2026 for the versions named. Requirements: core and building modules of CityGML 2.0; of 3.0 the rules on buildings and the core that a schema check does not find. Tests with CityGML 3.0: see [VERSIONS.md](VERSIONS.md).
- Many defects have no test model or no tested repair. See `fixtures` and `repair_knowledge` in `index.json`.
- Repair figures come from small synthetic files. AUTOr3pair rewrote the surface types in every run.
- `location` in a fixture comes from validator reports or from a comparison with the base file. If it is missing, the place is not known.

## Add or correct a record

[CONTRIBUTING.md](CONTRIBUTING.md) is the only instruction for this; it has the questions, the files and an example of each record. Follow it from step 1. The order is:

1. **Resolve and search first.** Go through the table in step 1 and stop at the first "no". It names the part (A to E) you need.
2. **Reproduce it.** Run the tool yourself, or have its original report with the exact version. Without that, open no pull request.
3. **Edit only the records named in that part.** Give each new record a `title` that a person would use.
4. **Run `python tools/atlas.py build`, then `check`.** Go on only when it prints `ATLAS OK`. Correct the record, never the check or a generated file.
5. **Report to the person you work for:** what you added, the evidence, and what you assumed. Ask before you open an issue or a pull request. Never attach their data without their consent.

You must not, without a decision of a maintainer:

- choose the id of a new defect, or rename or delete an id;
- change a definition, a relation, a verdict or `validated_repairs`;
- write `measured` for something you did not measure;
- change the meaning of a record to fit one new observation;
- copy a file, or text of a standard, whose licence is not in [LICENSING.md](LICENSING.md).
