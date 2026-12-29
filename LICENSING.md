# Licences

The Atlas has parts under different licences. MIT covers what was written for the Atlas. It does **not** cover the test files. This page states facts found in the sources; it is not legal advice.

## What is in this repository

| Part | Licence | Copyright |
|---|---|---|
| Defects, requirements, guides, sources, schemas, tools, web page, documentation | [MIT](LICENSE) | 2026 Mehmet Akif Ortak |
| `fixtures/val3dity/` | [GPL-3.0-or-later](LICENSES/GPL-3.0-or-later.txt) | 2011-2026 3D geoinformation research group, TU Delft |
| `fixtures/citydoctor/` | [LGPL-3.0-or-later](LICENSES/LGPL-3.0-or-later.txt), which adds to the [GPL](LICENSES/GPL-3.0-or-later.txt) | 2020 Beuth Hochschule für Technik Berlin, Hochschule für Technik Stuttgart |
| `fixtures/own/` | LGPL-3.0-or-later, because the files are changed copies of one CityDoctor2 file | the same, and 2026 Mehmet Akif Ortak for the changes |
| `fixtures/qie/` | MIT for the records. The upstream files are not here. | 2026 Mehmet Akif Ortak |
| `web/vendor/` (three.js 0.181.2) | [MIT](web/vendor/LICENSE) | 2010-2025 three.js authors |

A folder licence covers everything in it: the test files, `fixture.json`, `scene.json` and `repaired/`. `REUSE.toml` says the same for machines, and each `fixture.json` names licence, holder, upstream path, commit and SHA-256.

**Changes to the test files.** Files next to `fixture.json` in `val3dity/` and `citydoctor/` are unchanged. Everything in `repaired/` is a modified version, made in December 2026 with the tool named in the file name. Each `scene.json` is a converted version for display. The files in `own/` were changed in December 2026 as said in their records.

## What this means for you

| You want to | Then |
|---|---|
| use the records, tools or web page, also in a commercial product | MIT: keep the copyright and licence text |
| run your validator on the test files, also in a company | no condition |
| pass the test files on, changed or not | GPL or LGPL: include the licence text and copyright, mark changes, keep the same licence for them |
| ship a product without any GPL or LGPL material | delete `fixtures/val3dity/`, `fixtures/citydoctor/` and `fixtures/own/` and run `python tools/atlas.py build`. The records then stay complete, without these examples. |

## Sources that were used, and what was taken

| Source | Its licence | Taken into the Atlas |
|---|---|---|
| val3dity | GPL-3.0-or-later | codes, test files |
| CityDoctor2 | LGPL-3.0-or-later | codes, test files |
| QualityADE | Apache-2.0 | codes only |
| KIT GML-Toolbox | Apache-2.0 | codes only |
| CityGmlHealer | MIT | codes, and its results on the CityDoctor2 test files |
| cjval | MIT | codes only |
| City Energy Analyst | MIT | input checks in own words |
| OGC 16-064r1 and OGC 12-019 | OGC Document License Agreement: free use, copying and modification, with notice | codes and short names; definitions in own words |
| PLATEAU specification 5.1 and Technical Report 61 | site policy: Public Data License 1.0, compatible with CC BY 4.0 | rule ids; conditions in own words |
| Biljecki and Tauscher 2019; Lei et al. 2023 | CC-BY-4.0 | named errors in own words |
| Alam et al. 2013; Wagner et al. 2015 | not confirmed | codes only |
| Gröger and Plümer 2010; AIGID article | not recorded | named cases in own words |
| SIG3D Modeling Guide | **CC-BY-NC-SA-4.0, not commercial** | nothing copied; cited |
| 3DCMQuality | **CC-BY-NC-4.0, not commercial** | property names as identifiers; nothing else |
| OGC QIE unit tests (`CityGML-QIE-3Dvalidation`) | **none stated** | nothing copied; link, commit and SHA-256 |
| AUTOr3pair | **none stated** | none of its files. Names of routines, and its results on the test files above |

No Apache licence text is included because no Apache material was copied. Details are in `sources/<id>.json`, field `licence`.

Notices:

- OGC codes and names: Copyright © 2012 and 2015 Open Geospatial Consortium. The definitions were reworded and are not approved or adopted by OGC. Terms: <https://www.ogc.org/about-ogc/policies/document-license-agreement/>
- PLATEAU rules: source "PLATEAU", Ministry of Land, Infrastructure, Transport and Tourism of Japan, <https://www.mlit.go.jp/plateau/site-policy/>. Translated and reworded for the Atlas.

Open points: the header comments of most CityDoctor test files have an empty field "Lizenz:", so the licence of the repository was used. `601_1.json` of val3dity was left out because it contains real data whose licence is not stated.

## Licences for new material

Accepted for copied files: MIT, BSD, Apache-2.0, CC0-1.0, CC-BY-4.0, LGPL-3.0 and GPL-3.0. Add the text to `LICENSES/` as `<SPDX id>.txt` and an entry to `REUSE.toml`. Apache-2.0: also keep a NOTICE file if the source has one. Not accepted: NC and ND licences, unclear or missing licences. Those are added as `reference_only`.
