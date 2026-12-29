# CityGML 2.0, CityGML 3.0 and CityJSON

One defect has one id in all formats. What differs between the formats is written in the record, in the field `formats` of `defects/<id>.json`:

| `applies` | Meaning |
|---|---|
| `yes` | the same condition; only class names may differ |
| `changed` | the defect exists, but the rule or the way it is stored differs; `note` says how |
| `no` | it cannot occur in this format, or it is not an error there |
| format not listed | nobody has looked at it yet |

A test model states its own format in `format`. A requirement belongs to one version of one standard, named in `format` and `standard`. Ids that begin with `CO-v3:` are from CityGML 3.0.

## Why one id and not one catalogue per version

- Most defects are the same. An open shell is an open shell in every format.
- HFT Stuttgart does the same: QualityADE 2.0.0 has one list of errors and two schemas, one for CityGML 2.0 and one for 3.0.
- A rule belongs to a standard, a defect does not. So the version sits on the rule, on the class names and on the file.

CityJSON has its own entry because it does not follow either CityGML version completely. CityJSON 1.0 follows CityGML 2.0; CityJSON 2.0 follows a part of CityGML 3.0. Example: the CityGML 3.0 model forbids inner shells in a solid, CityJSON 2.0 allows them.

## What changed from CityGML 2.0 to 3.0

| Subject | CityGML 2.0 | CityGML 3.0 | Where |
|---|---|---|---|
| Surface classes | `bldg:RoofSurface`, `bldg:WallSurface` ... | `con:RoofSurface`, `con:WallSurface` ...; `core:ClosureSurface` | 21-006r2, table 10 |
| Windows and doors | `bldg:Window` in `bldg:opening` | `con:WindowSurface` in `con:fillingSurface`; also `con:Window` as an object | construction.xsd |
| Rooms | `bldg:Room` | `bldg:BuildingRoom` | building.xsd |
| Interior installations | `bldg:IntBuildingInstallation` | `bldg:BuildingInstallation` with `con:relationToConstruction` | building.xsd, construction.xsd |
| Height | `bldg:measuredHeight` | `con:height` with value, reference points and status | construction.xsd |
| Levels of detail | LoD0 to LoD4; surfaces from LoD2, openings from LoD3, rooms in LoD4 | LoD0 to LoD3; surfaces, openings and rooms in all of them | 20-010, 6.4.4 |
| Direction of surfaces | only the shell of a solid has a rule | also the thematic surfaces: out of a building, into a room | 20-010, 6.4.3 |
| Solids | inner shells allowed | outer shell only | 20-010, /req/core/isorestrictions |
| Shared geometry | may be referenced between buildings | not between top-level features, not between LoDs, not from a surface to its space | 21-006r2, /req/global/referencinggeometries1 to 3 |

Neither standard document of 3.0 has a numbered requirement on planarity, closedness or self-intersection. No official document that maps 2.0 to 3.0 was found; the changes above are read from the standards and schemas. The command `upgrade` of [citygml-tools](https://github.com/citygml4j/citygml-tools) shows how the author of citygml4j does it in practice: without extra options LoD4 is dropped, and openings given as implicit geometry are always skipped.

## Which rules of 3.0 are listed

The Atlas does not repeat the schema. Element names, attributes and data types are checked by any XML validator, and `CO-v3:global-gml` stands for all of that. Listed one by one are the rules on buildings and the core that a schema check does not find:

| Rule | Example that breaks it | Schema check |
|---|---|---|
| `CO-v3:global-referencinggeometries1` | a building refers to the wall polygon of its neighbour | valid |
| `CO-v3:global-referencinggeometries2` | a wall polygon is stored again in the building; a wall refers to a polygon of the building | valid |
| `CO-v3:global-referencinggeometries3` | the LoD3 surface refers to the LoD2 polygon | valid |
| `CO-v3:global-referencinggeometries4` | relation "shared" given for one building only | valid |
| `CO-v3:core-reference` | `generalizesTo` refers to a polygon | valid |
| `CO-v3:core-isorestrictions` | a solid with an inner shell | valid |
| `CO-v3:core-surface-orientation` | a roof surface that faces into the building | not tested; a schema cannot compute a direction |
| `CO-v3:con-boundaries` | a window bounded by a roof surface | valid |
| `CO-v3:bldg-boundaries` | a building bounded by a traffic area or a window surface, a building unit bounded by a wall, furniture with a boundary surface | valid |

"Valid" was measured in December 2026 with xmlschema 4.3.2 (Python) and the CityGML 3.0 schemas; a file with an unknown element name was rejected in the same run. The property `core:boundary` accepts any boundary surface in 3.0. In 2.0 each class had its own property, so the schema found more.

Left out: the rules `/req/<module>/elements` (schema check), `/req/global/alternativeaggregations` (the schema already rejects a building stored inside a group), the modules other than core, construction and building, the rules for extensions (ADE), and `/req/core/boundaries`, which speaks about abstract classes only. The rules have no defect records of their own, because nobody has reported yet how often they are broken.

## What was tested

December 2026: 150 test models (47 from this Atlas, 53 of the OGC experiment, 50 of val3dity) were written as CityGML 2.0 and as CityGML 3.0 with citygml4j 3.2.0, with equal coordinates. CityDoctor 3.18.3 gave the same codes with the same counts for all 150.

What this does not show:

- CityDoctor reads both versions into the same internal model, with the same library that wrote the files. The test shows that this tool treats them alike.
- The models are small and contain LoD2 solids; rooms, LoD4 and roads were not tested.
- 11 of the files have inner shells. CityDoctor did not report them as forbidden in 3.0.
- val3dity 2.7.0 and CityGmlHealer 0.4.1 do not read CityGML 3.0.

## Sources

- [OGC 12-019](https://portal.ogc.org/files/?artifact_id=47842), CityGML 2.0
- [OGC 20-010](https://docs.ogc.org/is/20-010/20-010.html), CityGML 3.0 conceptual model
- [OGC 21-006r2](https://docs.ogc.org/is/21-006r2/21-006r2.html), CityGML 3.0 GML encoding
- [CityJSON 2.0.1](https://www.cityjson.org/specs/2.0.1/) and [its comparison with CityGML 3.0](https://www.cityjson.org/citygml/v30/)
- [QualityADE](https://transfer.hft-stuttgart.de/gitlab/citydoctor/qualityade)
