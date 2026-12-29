# How agents use this catalogue

The Atlas answers questions about defects in CityGML building models. It is read-only reference data in JSON. All links are relative, so it works from a clone and over HTTP.

## Find a record

Start at `catalog.json` and follow `links` by `rel`: `child` leads to a folder, `item` to a record, `parent` and `root` back. Shorter ways:

| You have | Read |
|---|---|
| a code from a tool | `resolve/index.json` → `sources[<source>][<code>]`, or `python tools/atlas.py resolve <source> <code>` |
| a word or a CityGML class | `index.json`: id, title, definition, classes and codes of all defects |
| a defect id | `defects/<id>.json`; every `:` in the id is a `_` in the file name |
| a question on repair | `guides/<id>.json` |
| a requirement of the standard | `requirements/<id>.json` |

Source ids are the file names in `sources/`, for example `val3dity`, `citydoctor`, `citygmlhealer`, `ogc-qie`. The meaning of every field and value is in `schemas/`.

## Resolve a code

1. Ask for source, code **and version**. Numbers change their meaning. val3dity 401 and 402 changed places at v1.1; 303 and 304 became one code (303) at 2.0.0; 308 became 405.
2. Take the entry whose `versions` covers the version in question. If none does, say so. Do not take over the mapping of another version without saying it.
3. Read `relation`. It says what the code is compared with the target:
   - `same`: the same defect. `same_conditional`: the same, but tolerance, input or scope differ; report the `note`.
   - `narrower` / `broader`: the code covers less / more than the defect. A broader code does not prove this defect.
   - `related`, `unresolved`: do not present them as a match.
4. Read `kind`. `tool_status`, `repair_id`, `repair_routine` and `requirement_id` are not findings about the model.
5. A code that is missing here is not proof that it does not exist.

Do not mix the layers. A requirement (`CO-…`) is a rule of the standard, a defect is what is wrong, a check is what a tool tests. A tool that reports nothing does not prove that a requirement is met.

## Explain a defect

Use `definition`, then `variants`, then `distinguish_from`. `codes_in_sources` lists who knows it. `fixtures` lists test geometries with the variant they show. Mention `id_status: proposed` when you use such an id outside the Atlas.

## Guide a repair

1. Read `evidence_level` first. With `proposals_only` or `none`, no repair was tested: say that, and do not state a success rate.
2. Check `do_not_auto_repair_when` before you change a model. If one point applies, or cannot be ruled out, stop and ask for the data in `evidence_needed`.
3. `validated_repairs` hold only within their `limit`.
4. In `repair_results`, "valid" means that two validators report nothing. It does not mean correct. Read `known_building` where it exists.
5. Pass on the `basis` of a statement: `measured`, `upstream`, `definition` or `assumed`.
6. Unknown stays unknown. Do not fill a missing field from general knowledge without marking it as your own.

After a repair, compare more than validity: extent, volume, number of polygons, ids and surface types.

## Use a test geometry

- `availability: included`: files are next to `fixture.json`, unchanged from upstream. Check `sha256`. `reference_only`: fetch the file from `source.url` and compare the hash.
- `demonstrates[].link` says how strong the label is. `label` is an expected result stated upstream; `observed` is only a validator report.
- `role: control` files are free of the defect. Use them to find false alarms.
- Several `.poly` files form one solid: outer shell first, then inner shells.
- Keep the licence with the file (`licence.spdx`). GPL and LGPL files stay under GPL and LGPL. `LICENSING.md` explains what that means when you pass them on.
- `scene.json` is for display only. It is shifted to a local origin. Do not validate or measure it.

## Data quality

- Codes were collected in December 2026 for the versions named. Scope: CityGML 2.0, core and building modules.
- 45 of 92 defects have no test geometry. 62 have no tested repair.
- Repair figures come from small synthetic files. AUTOr3pair rewrote the surface types in every run.
- `location` in a fixture comes from validator reports or from a comparison with the base file. If it is missing, the place is not known.

## When you find something new

Propose it. Never change the meaning of an existing record to fit one new observation. New defect variant, new test geometry or wrong mapping: follow [CONTRIBUTING.md](CONTRIBUTING.md). Ask the person you work for before you open an issue or a pull request, and never attach their data without their consent.
