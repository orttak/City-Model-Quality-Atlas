import { documents } from "./docs.js";

const ROOT = new URL("..", import.meta.url), $ = s => document.querySelector(s), main = $("#main");
const cache = new Map();
const get = path => { // records never change while the page is open
  const url = new URL(path, ROOT).href;
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); }).catch(e => { cache.delete(url); throw e; })); // a failed load may be tried again
  return cache.get(url);
};
/** h("p.dim", {…}, children): text always goes in as text, never as HTML. */
function h(tag, ...rest) {
  const [name, ...classes] = tag.split("."), el = document.createElement(name || "div");
  if (classes.length) el.className = classes.join(" ");
  for (const x of rest.flat(Infinity)) {
    if (x == null || x === false) continue;
    if (x instanceof Node || typeof x !== "object") el.append(x);
    else for (const [k, v] of Object.entries(x)) if (v != null && v !== false) k.startsWith("on") ? el.addEventListener(k.slice(2), v) : el.setAttribute(k, v === true ? "" : v);
  }
  return el;
}
const file = path => ({ href: `#/file/${encodeURIComponent(path)}` }); // opens in this page, not as a download
const slug = id => id.replaceAll(":", "_");
const to = (kind, id) => `#/${kind}/${encodeURIComponent(id)}`;
const table = (head, rows) => h(".scroll", h("table", h("thead", h("tr", head.map(x => h("th", { scope: "col" }, x)))), h("tbody", rows.map(r => h("tr", r.map(c => h("td", c)))))));
const filePage = documents({ h, table, root: ROOT, go: (path, heading) => file(path).href + (heading ? `/${heading}` : "") });
const list = items => h("ul.plain", items.map(x => h("li", x)));

const RELATION = { same: "same", same_conditional: "same, with a condition", narrower: "code covers less", broader: "code covers more", related: "related, not the same", unresolved: "not decided", no_equivalent: "no code for it" };
const KIND = { check: "check", code: "code list entry", rule: "rule", requirement: "requirement", requirement_id: "own requirement id, not an error code", named_error: "named error", repair_id: "names a repair, not an error", repair_routine: "repair routine", tool_status: "status of the tool", no_code: "no code" };
const LINK = { label: "Expected result stated upstream", described: "Defect described upstream", boundary_case: "Boundary case: tools may differ", implied: "Follows from the upstream label", observed: "Seen in a validator report only" };
const VERDICT = { known_building_restored: ["good", "Valid, and the known building is back"], valid_but_different: ["bad", "Valid, but not the known building"], valid_correctness_unknown: ["mid", "Valid; whether it is correct is not known"], not_valid: ["bad", "Still not valid"] };
const LEVEL = { validated_for_a_narrow_case: "One repair restored a known building, within the limit given below.", measured: "Repair tools were run on test files.", worked_case: "Causes and limits are recorded; no repair statistics.", proposals_only: "Only untested proposals.", none: "Nothing is known yet." };
const DECIDE = { file: "The file alone is enough to find and correct it.", source: "Correcting it needs the data the model was made from.", observation: "Correcting it needs a measurement or picture of the real building." };
const APPLIES = { yes: "applies", changed: "applies, but differs", no: "does not apply" }, FORMATS = ["CityGML 2.0", "CityGML 3.0", "CityJSON 2.0"];
const BASIS = { measured: "measured", upstream: "stated by the source", definition: "by definition", assumed: "assumed, not tested" };

const SOURCE_TYPE = { tool: "Tools", specification: "Standards and rule lists", data_model: "Quality data models", publication: "Papers and articles", test_data: "Test files", atlas: "Own observations" };
const ROLE = { defect: "Shows a defect", boundary_case: "Close to a limit", control: "Free of defects", unlabelled: "No expected result known" };
const MODULE = { global: "all modules", core: "core module", construction: "construction module", building: "building module" };
const moduleGroup = q => `${q.format}, ${MODULE[q.module]}`;
const LEVELS = { ring: "Rings: the outline of a polygon", polygon: "Polygons", "surface aggregate": "Surfaces", triangle: "Surfaces", "triangulated surface": "Surfaces", shell: "Shells: the closed skin of a body", solid: "Solids", "composite solid": "Solids", line: "Lines and curves", "composite curve": "Lines and curves", feature: "Position of buildings and objects" };
const CATEGORY = { geometry: ["Geometry", "geometry"], semantics: ["Semantics", "semantics"], "referential integrity": ["References", "references"], schema: ["Schema", "schema"] }; // name, colour in style.css
const hue = domain => CATEGORY[domain] ? `--c:var(--${CATEGORY[domain][1]});--c-bg:var(--${CATEGORY[domain][1]}-bg)` : null;
const DOMAINS = { semantics: "Surface types and attributes", schema: "File and schema", "referential integrity": "Ids and references" };
const defectGroup = d => DOMAINS[d.domain] ?? LEVELS[d.level] ?? "Geometry in general";
const groupOrder = [...new Set([...Object.values(LEVELS), "Geometry in general", ...Object.values(DOMAINS), ...Object.values(SOURCE_TYPE), ...Object.values(ROLE), ...["CityGML 2.0", "CityGML 3.0"].flatMap(format => Object.keys(MODULE).map(module => moduleGroup({ format, module })))])];

let viewer, titles = {}, sources = {}, models = {}, rules = {}, index = [], turn = 0;
const nameOf = id => sources[id]?.title ?? id;
const fact = (label, ...value) => h("span", h("b", label), " ", value);
/** Text of a record; the id of a test model in it becomes a link with the name of the model. */
const rich = text => String(text ?? "").split(/((?:HFT|QIE|V3D|own|contrib)\/[\w-]+)/).map(x => models[x] ? h("a", { href: to("model", x) }, models[x].title) : x);
const dataFile = path => h("p.dim.end", "Data of this page: ", h("a", file(path), "JSON file"), ". Something missing or wrong? ", h("a", { href: "#/contribute" }, "Add or correct it"), ".");

/* ---------- 3D example ---------- */
function example(defect, entries) {
  const choice = h("div.choice"), box = h("section.example", choice), panel = h("div"), buttons = [];
  for (const e of entries) buttons.push(h("button", { type: "button", "aria-pressed": "false", onclick: () => open(e) }, e.title, !e.scene && h("small", "no 3D view")));
  const groups = Map.groupBy(entries.map((e, i) => [e, buttons[i]]).sort(([a], [b]) => b.scene - a.scene), ([e]) => e.variant);
  for (const [variant, pairs] of groups) {
    const v = defect.variants?.find(x => x.id === variant);
    choice.append(h("h3", v?.title ?? "Other examples"), v && v.description.replace(/\.$/, "") !== v.title && h("p.dim", v.description), h(".examples", pairs.map(p => p[1])));
  }
  box.append(panel);
  let latest = 0;
  async function open(e) {
    const mine = ++latest;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", entries[i] === e));
    const [fixture, scene, path] = await model(e.fixture);
    if (mine !== latest || !box.isConnected) return;
    viewer?.dispose(); viewer = null;
    panel.replaceChildren(scene ? stage(fixture, scene) : "", facts(fixture, e, path));
    viewer?.start();
  }
  return { box, start: () => open(entries.filter(e => e.scene).sort((a, b) => b.repaired_versions - a.repaired_versions)[0] ?? entries[0]) };
}
let three = null; // viewer.js; loaded with the first 3D view, so that the pages work without it
const load3d = () => import("./viewer.js").then(m => three = m, e => console.error(e));
async function model(id) {
  const m = models[id];
  if (!m) throw new Error("no such test model");
  const [fixture, scene] = await Promise.all([get(m.href), m.scene ? get(m.href.replace("fixture.json", "scene.json")) : null, m.scene && load3d()]);
  return [fixture, scene, new URL(m.href, ROOT).href];
}

function stage(fixture, scene) {
  if (!three) return h("p", "The 3D view could not be loaded. Reload the page to try again.");
  const { Viewer, COLOURS } = three;
  const canvasBox = h(".stage", { role: "img", "aria-label": `3D view: ${fixture.title}` }), [first, ...others] = scene.models;
  const name = m => m.label === "known correct" ? "Known correct building" : `After ${m.label}`;
  const note = h("div"), select = h("select", { "aria-label": "Version on the right" }, others.map((m, i) => h("option", { value: i }, name(m))));
  const pick = keep => {
    const m = others[select.value], r = fixture.repairs?.find(x => x.tool === m?.label), [tone, text] = VERDICT[r?.verdict] ?? [];
    note.replaceChildren(r ? h("span", { class: tone }, text) : m ? "The file this test was made from" : "");
    if (r?.difference) note.append(h("div.dim", r.difference));
    viewer.show({ model: first, highlight: scene.highlight }, m && { model: m }, keep);
  };
  select.addEventListener("change", () => pick(true));
  const types = [...new Set(scene.models.flatMap(m => m.faces.map(f => f.type ?? "other")))];
  const key = (c, t) => h("span.key", { style: `--c:${c}` }, t), marked = Object.keys(scene.highlight).length > 0;
  const el = h(".viewer",
    h(".heads", h("div", h("strong", fixture.role === "defect" ? "With the defect" : "Test model"), h("div", fixture.title)), others.length > 0 && h("div", select, note)),
    canvasBox,
    h(".tools", h("label", h("input", { type: "checkbox", onchange: e => viewer.seeThrough(e.target.checked) }), " See through"),
      marked && h("button", { type: "button", onclick: () => viewer.look(true) }, "Go to the defect"), h("button", { type: "button", onclick: () => viewer.look() }, "Whole model"),
      marked && key(COLOURS.defect, "face, edge or point concerned"), key(COLOURS.inside, "inner side of a face"),
      types.map(t => key(COLOURS[t] ?? COLOURS.other, t === "other" ? "no surface type" : COLOURS[t] ? t : `${t} (shown without own colour)`)),
      h("span.dim", "Drag to turn, scroll to zoom")));
  try {
    viewer = new Viewer(canvasBox);
    viewer.start = () => { const inner = scene.highlight.shells || new Set(first.faces.map(f => f.shell)).size > 1; if (inner) { el.querySelector("input").checked = true; viewer.transparent = true; } pick(); };
  } catch { canvasBox.replaceWith(h("p", { style: "padding:12px" }, "The 3D view needs WebGL, which this browser does not offer.")); }
  return el;
}

function facts(f, e, path) {
  const at = p => file(decodeURIComponent(new URL(p, path).href.slice(ROOT.href.length))), repairs = f.repairs ?? [];
  return h("div",
    table(["About this test model", ""], [
      ["Description", f.description],
      ...(e ? [["Why it counts as an example", [LINK[e.link], f.expected && `: ${f.expected}`]]] : f.expected ? [["Expected result", f.expected]] : []),
      ["Place of the defect", f.location ? f.location.basis : "Not recorded, so nothing is marked in red"],
      ...(f.validator_results ?? []).map(v => [v.tool, [v.result, v.note && h("span.dim", ` (${v.note})`)]]),
      ["Origin", [f.source.url ? h("a", { href: f.source.url }, nameOf(f.source.source)) : `${nameOf(f.source.source)}. ${f.source.note ?? ""}`, f.source.commit && `, commit ${f.source.commit.slice(0, 10)}`]],
      ["Licence", [f.licence.spdx ?? "None stated", f.licence.holder && `, ${f.licence.holder}`, f.licence.note && h("div.dim", f.licence.note)]],
      ["Files", f.files ? f.files.map((x, i) => [i > 0 && ", ", h("a", at(x.path), x.path)]) : "Not copied into the Atlas; open the origin"],
      ...(f.notes ?? []).map(n => ["Note", rich(n)]),
      ["Id for programs", h("a", at("fixture.json"), f.id)]]),
    repairs.length > 0 && [h("h3", "What the repair tools did"), table(["Tool", "Result", "Polygons", "New points", "Steps"], repairs.map(r => [h("a", at(r.path), r.tool), h("span", { class: VERDICT[r.verdict][0] }, VERDICT[r.verdict][1], r.difference && ` (${r.difference})`),
      r.polygons?.join(" → ") ?? "", String(r.new_vertex_positions ?? ""), Object.entries(r.operations ?? {}).map(([k, n]) => h("div", n > 1 ? `${k} ×${n}` : k))]))]);
}

/* ---------- pages ---------- */
const byStrength = (a, b) => Object.keys(RELATION).indexOf(a.relation) - Object.keys(RELATION).indexOf(b.relation) || nameOf(a.source).localeCompare(nameOf(b.source));
const codeTable = codes => table(["Source", "Name or code there", "Compared with this page", "Version looked at", "Note"], codes.toSorted(byStrength).map(c => [h("a", { href: to("source", c.source) }, nameOf(c.source)),
  [c.code && h("code", c.code), c.text && h("div.dim", c.text)], [RELATION[c.relation], !["check", "code", "no_code"].includes(c.kind) && h("div.dim", KIND[c.kind])], h("span.dim", c.versions), rich(c.note)]));

async function defectPage(id) {
  const path = `defects/${slug(id)}.json`, d = await get(path), g = await get(`guides/${slug(id)}.json`), shown = d.fixtures.length > 0 && example(d, d.fixtures);
  const ref = x => h("a", { href: to("defect", x) }, titles[x] ?? x), why = x => h("span.dim", " (", BASIS[x.basis], x.evidence && [": ", rich(x.evidence)], ")");
  const stat = r => { const k = r.known_building; return [r.tool, `${r.valid_in_both_validators_after} of ${r.defective_files}`, k ? `${k.restored} of ${k.files}` : "not known", String(r.files_with_new_vertex_positions), String(r.files_with_changed_extent), String(r.ids_lost)]; };
  const real = d.codes_in_sources.filter(c => c.relation !== "no_equivalent"), none = d.codes_in_sources.filter(c => c.relation === "no_equivalent");
  return [[
    h("h1", d.title), h("p.lead", d.definition),
    h(".facts", h("span.tag", { style: hue(d.category.domain) }, CATEGORY[d.category.domain]?.[0] ?? d.category.domain), fact("Group", defectGroup(d.category)), fact("Id", h("code", d.id), d.id_status === "ogc" ? " (OGC code)" : " (proposed, may still change)")),
    d.decidable_from && h("p.dim", DECIDE[d.decidable_from]), h("div.toc"),
    h("h2", "Examples"), shown ? shown.box : h("p", "No test model in the Atlas yet. ", h("a", { href: "#/contribute" }, "Add one")),
    !shown && d.variants && list(d.variants.map(v => [h("strong", v.title), ". ", v.description])),
    h("h2", "What others call it"), real.length ? codeTable(real) : h("p", "No source has a code for it."),
    none.length > 0 && h("p.dim", "Without a code for it: ", [...new Set(none.map(c => nameOf(c.source)))].join(", ")),
    h("h2", "In each format"), table(["Format", "This defect", "Classes concerned", "What to know"], d.formats.map(x => [x.format, APPLIES[x.applies], x.classes?.join(", "), [rich(x.note), x.basis && x.basis !== "definition" && why(x)]])),
    FORMATS.some(f => !d.formats.some(x => x.format === f)) && h("p.dim", "Not looked at yet: ", FORMATS.filter(f => !d.formats.some(x => x.format === f)).join(", ")),
    d.requirements && [h("h3", "Requirement of the standard"), list(d.requirements.map(r => [`${rules[r.requirement]?.format}: `, h("a", { href: to("requirement", r.requirement) }, rules[r.requirement]?.title ?? r.requirement), ({ related: " (related)", breaks: " (this defect breaks it)" })[r.relation] ?? " (this defect breaks part of it)", r.note && `: ${r.note}`]))],
    d.distinguish_from && [h("h2", "Not the same as"), list(d.distinguish_from.map(x => [ref(x.defect), ". ", rich(x.difference), why(x)]))],
    d.tool_disagreements && [h("h2", "Where tools disagree"), list(d.tool_disagreements.map(x => [rich(x.observation), why(x)]))],
    h("h2", "Repair"), h("p", LEVEL[g.evidence_level]),
    g.validated_repairs && [h("h3", "Repair with proof"), list(g.validated_repairs.map(x => [x.method, ". Proof: ", rich(x.evidence), ". Limit: ", x.limit]))],
    g.do_not_auto_repair_when && [h("h3", "Do not repair automatically when"), list(g.do_not_auto_repair_when)],
    g.evidence_needed && [h("h3", "Evidence needed"), list(g.evidence_needed)],
    g.causes && [h("h3", "Known causes"), list(g.causes.map(x => [x.cause, why(x)]))],
    g.repair_results && [h("h3", "Measured on test files"), table(["Tool", "Valid afterwards", "Known building restored", "Files with new points", "Files with changed size", "Files that lost ids"], g.repair_results.map(stat))],
    g.repair_methods && [h("h3", "Methods seen"), table(["Method", "Result", "Side effects"], g.repair_methods.map(x => [[x.method, x.tool && h("div.dim", x.tool)], [rich(x.result), why(x)], x.side_effects]))],
    g.untested_proposals && [h("h3", "Untested proposals"), table(["First tell apart", "Then", "Only if", "Avoid", "Check afterwards"], g.untested_proposals.map(p => [p.alternatives, p.action, p.precondition, p.avoid, p.check_after]))],
    h("h3", "Limits"), list(g.limitations.map(rich)),
    d.open_question && [h("h2", "Open question"), h("p", rich(d.open_question))],
    h("p.dim.end", "Data of this page: ", h("a", file(path), "defect"), " and ", h("a", file(`guides/${slug(id)}.json`), "repair guide"), " as JSON. Something missing or wrong? ", h("a", { href: "#/contribute" }, "Add or correct it"), "."),
  ], shown ? shown.start : null];
}
async function sourcePage(id) {
  const s = await get(`sources/${id}.json`), link = m => h("div", h("a", { href: to(m.target_type, m.target) }, (m.target_type === "defect" ? titles[m.target] : rules[m.target]?.title) ?? m.target), h("span.dim", ` ${RELATION[m.relation]}`), m.note && h("div.dim", rich(m.note)));
  return [[h("h1", s.title), h("p.lead", s.summary),
    h(".facts", fact("Group", SOURCE_TYPE[s.source_type]), fact("By", s.publisher), fact("Version looked at", s.version), s.url && h("a", { href: s.url }, "Open the original")),
    s.citations && [h("h2", "Reference"), list(s.citations.map(c => c.url ? h("a", { href: c.url }, c.text) : c.text))],
    h("h2", "Codes and names"), s.codes.length > 0 ? table(["Name or code there", "Stands for", "What it is", "Version looked at"], s.codes.map(c => [[c.code && h("code", c.code), c.text && h("div.dim", c.text)], c.maps_to.length ? c.maps_to.map(link) : h("span.dim", rich(c.note)), KIND[c.kind], h("span.dim", c.versions)])) : h("p", "This source has no codes of its own."),
    h("h2", "Licence"), h("p", `${s.licence.spdx ?? "No standard licence"}. Commercial use: ${s.licence.commercial_use}. Taken into the Atlas: ${s.licence.material_in_atlas}.`), s.licence.note && h("p.dim", s.licence.note),
    dataFile(`sources/${id}.json`)]];
}
async function requirementPage(id) {
  const path = `requirements/${slug(id)}.json`, r = await get(path);
  return [[h("h1", r.title), h("p", "A requirement is a rule of the standard. It is not a defect and not a check of a tool."),
    h(".facts", fact("Standard", `${r.standard}, section ${r.section}`), fact("Concerns", r.citygml_classes.join(", ")), fact("Id", h("code", r.id))),
    h("h2", "Broken when"), h("p.lead", r.violated_when), h("p.dim", `Wording: ${r.wording}.`),
    h("h2", "Defects"), r.related_defects ? list(r.related_defects.map(x => [h("a", { href: to("defect", x.defect) }, titles[x.defect]), ({ related: " (related)", breaks: " (breaks the requirement)" })[x.relation] ?? " (breaks part of the requirement)", x.note && `: ${x.note}`])) : h("p", "No defect is linked yet."),
    h("h2", "Who checks or names it"), codeTable(r.codes_in_sources), dataFile(path)]];
}
async function modelPage(id) {
  const [f, scene, path] = await model(id), shows = [...new Set(f.demonstrates.map(d => d.defect))];
  const body = h("div"); // the 3D view is made only when the page is shown, see route()
  return [[h("h1", f.title), h(".facts", fact("Group", ROLE[f.role]), f.format && fact("Format", f.format), shows.length > 0 && fact("Shows", shows.map((d, i) => [i > 0 && ", ", h("a", { href: to("defect", d) }, titles[d])]))), body, dataFile(models[id].href)],
    () => { body.replaceChildren(scene ? stage(f, scene) : "", facts(f, null, path)); viewer?.start(); }];
}
const overview = (title, lead, kind, card) => [[h("h1", title), h("p.lead", lead), grouped(groups[kind].filter(r => kind !== "defect" || !category || r.domain === category)).map(([name, rows]) => [h("h2", name), h(".cards", rows.map(r => h("a.card", { href: to(kind, r.id) }, h("strong", r.title), card(r).filter(Boolean).map(x => h("span", x)))))])]];
const LANDING = {
  defect: () => overview("What can be wrong", "From a single point of an outline to the ids of a whole file. Choose a category on the left to see only one kind.", "defect", d => [d.definition]),
  source: () => overview("Where the knowledge comes from", "Tools, standards and papers, each with its own names for the defects. Open one to see what its codes stand for.", "source", s => [s.publisher, s.summary, s.codes > 0 && `${s.codes} codes or names`]),
  requirement: () => overview("What the standard asks for", "The rules of CityGML 2.0 and 3.0 for buildings and the core. Of 3.0 only those that a schema check does not find are listed one by one. A rule is not a defect: each page links to the defects that break it.", "requirement", r => [r.sub]),
  model: () => overview("Test models", "Small models, most of them made to show exactly one defect. Use them to try a validator or a repair tool.", "model", m => [m.sub]),
};
const REPO = "https://github.com/orttak/City-Model-Quality-Atlas";
const contribute = () => [[h("h1", "Add what you found"), h("p.lead", "The Atlas grows when somebody reports a case it does not know yet. You need the smallest file that shows it, and the tool with its exact version."),
  h("h2", "Which case is yours?"), table(["You have", "First look here", "Then add"], [
    ["A code of a tool that the Atlas does not know, or explains wrongly", "Type the code into the search on the left", "a mapping in the record of the source"],
    ["A known defect that looks different from the examples", "Open the defect and read its examples", "a variant, and a test model that shows it"],
    ["A model that shows a known defect well", "Open the defect and compare the test models", "a test model"],
    ["An error that no defect describes", "Read “Not the same as” on the closest defects", "an issue; a maintainer gives the id"]]),
  h("h2", "How it gets in"), h("ol", ["Search first, as shown above.", [h("a", { href: `${REPO}/issues/new/choose` }, "Open an issue on GitHub"), ", or change the records in a pull request."], "Run the build and the check. The check says what is missing.", "A maintainer reads the evidence and decides."].map(x => h("li", x))),
  h("p", "All steps with examples: ", h("a", file("CONTRIBUTING.md"), "contribution guide"), ". Agents read ", h("a", file("AGENTS.md"), "AGENTS.md"), " first.")]];
const home = () => [[h("h1", "What can be wrong in a 3D building model"), h("p.lead", "Every tool has its own names for the same defects. The Atlas says which defect a code stands for, shows it in 3D, and tells what is known about its repair."),
  h(".cards", h("button.card", { type: "button", onclick: () => $("#search").focus() }, h("strong", "I have a code from a tool"), h("span", "Type it into the search, for example “val3dity 302”.")),
    h("a.card", { href: "#/sources" }, h("strong", "I want to compare tools"), h("span", `${groups.source.length} tools, standards and papers and what their codes mean.`)),
    h("a.card", { href: "#/contribute" }, h("strong", "I found something new"), h("span", "How a new error, variant or test model gets into the Atlas."))),
  h("h2", "Good ones to start with"), h("p", `${index.length} defects, ${index.filter(d => d.scenes).length} of them with a 3D example.`),
  h(".cards", ["GE_S_NOT_CLOSED", "ucd:GE_SO_INTERSECTION_SHELLS", "GE_P_HOLE_OUTSIDE", "ucd:SE-bldg:BS-WRONG_TYPE"].map(i => index.find(d => d.id === i)).filter(Boolean).map(d => h("a.card", { href: to("defect", d.id) }, h("strong", d.title), h("span", d.definition)))),
  h("p.dim", "Each defect page says what holds for CityGML 2.0, CityGML 3.0 and CityJSON 2.0. ", h("a", file("VERSIONS.md"), "What differs between the versions"), "."),
  h("p.dim.end", "For programs and agents: ", h("a", file("AGENTS.md"), "AGENTS.md"), " and ", h("a", file("catalog.json"), "catalog.json"), ". Source: ", h("a", { href: REPO }, "GitHub"), ".")]];

/* ---------- list and routing ---------- */
let group = "defect", category = "";
const groups = {}, grouped = rows => [...Map.groupBy(rows, r => r.group)].sort(([a], [b]) => groupOrder.indexOf(a) - groupOrder.indexOf(b));
const NAV = { defect: "Defects", source: "Sources", requirement: "Requirements", model: "Test models" };
const typed = () => $("#search").value.toLowerCase().split(/\s+/).filter(Boolean);
const found = (g, words = typed()) => groups[g].filter(r => words.every(w => r.text.includes(w)));
function fill() {
  const words = typed(), only = $("#only3d").checked, here = decodeURIComponent(location.hash);
  $("#only3d").closest("label").hidden = !["defect", "model"].includes(group);
  const matching = found(group).filter(r => !["defect", "model"].includes(group) || !only || r.scenes);
  const rows = matching.filter(r => group !== "defect" || !category || r.domain === category);
  $("#categories").hidden = group !== "defect";
  $("#categories").replaceChildren(...[["", ["All"]], ...Object.entries(CATEGORY)].map(([id, [name]]) => h("button", { type: "button", "aria-pressed": String(category === id), style: hue(id), onclick: () => { category = id; if (location.hash === "#/defects") route(); else fill(); $("#categories [aria-pressed=true]").focus(); } }, name, h("small", String(matching.filter(r => !id || r.domain === id).length)))));
  const hit = r => words.length > 0 && !words.every(w => r.title.toLowerCase().includes(w)) && r.names?.find(n => words.every(w => n.toLowerCase().includes(w))); // say which code was found
  const elsewhere = matching.length ? [] : Object.keys(NAV).filter(g => g !== group && found(g).length);
  $("#count").replaceChildren(...rows.length ? [`${rows.length} of ${groups[group].length}`] : elsewhere.length ? ["Nothing in this list. Found in: ", ...elsewhere.flatMap((g, i) => [i ? ", " : "", h("a", { href: `#/${g}s` }, `${NAV[g]} (${found(g).length})`)])] : [matching.length ? "Nothing in this category." : "Nothing found. A code that is missing here may still exist."]);
  $("#list").replaceChildren(...grouped(rows).map(([name, part]) => h("section", h("h2", { style: hue(part[0].domain) }, name), h("ul", part.map(r => { const href = to(group, r.id); return h("li", h("a", { href, "aria-current": decodeURIComponent(href) === here ? "page" : null }, h("span", r.title), (hit(r) || r.sub) && h("small", hit(r) || r.sub), group === "defect" && r.scenes > 0 && h("span.n", `${r.scenes} in 3D`))); })))));
  $("#list [aria-current]")?.scrollIntoView({ block: "nearest" });
}
async function route() {
  const mine = ++turn, [, kind = "", raw = "", part = ""] = location.hash.split("/"), id = decodeURIComponent(raw);
  const section = kind.replace(/s$/, "");
  const before = group;
  group = groups[section] ? section : kind === "file" ? group : "defect"; // a file keeps the list one came from
  if (group !== before && !found(group).length) $("#search").value = ""; // a search that means nothing in this list
  if (kind === "defect" && index.find(d => d.id === id)?.domain !== category) category = ""; // a link may lead out of the chosen category
  document.querySelectorAll("nav a").forEach(a => ["#/" + kind, `#/${section}s`].includes(a.getAttribute("href")) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  fill();
  let page, start;
  try { [page, start] = id ? await { defect: defectPage, source: sourcePage, requirement: requirementPage, model: modelPage, file: filePage }[kind](id, decodeURIComponent(part)) : (LANDING[section] ?? (kind === "contribute" ? contribute : home))(); }
  catch (e) { page = [h("h1", "Not found"), h("p", `There is no page for “${id || kind}”. `, h("a", { href: "#/" }, "Back to the start"), h("span.dim", ` (${e.message})`))]; }
  if (mine !== turn) return;
  viewer?.dispose(); viewer = null;
  main.replaceChildren(...page.flat(Infinity).filter(x => x)); main.scrollTop = 0; scrollTo(0, 0);
  if (id && matchMedia("(max-width: 800px)").matches) main.scrollIntoView(); // the list stands above the page there
  main.querySelector(".toc")?.append(...[...main.querySelectorAll(":scope > h2")].map(x => h("button", { type: "button", onclick: () => x.scrollIntoView() }, x.textContent)));
  main.style.scrollPaddingTop = `${main.querySelector(".toc")?.offsetHeight ?? 0}px`; // the section buttons stay on top and must not cover a heading
  document.title = kind ? `${main.querySelector("h1").textContent} · City Model Quality Atlas` : "City Model Quality Atlas";
  start?.();
}
/* ---------- light and dark ---------- */
const system = matchMedia("(prefers-color-scheme: dark)"), theme = () => document.documentElement.dataset.theme ?? (system.matches ? "dark" : "light");
const label = () => $("#theme").textContent = theme() === "dark" ? "Light mode" : "Dark mode";
$("#theme").addEventListener("click", () => {
  const next = theme() === "dark" ? "light" : "dark", own = next !== (system.matches ? "dark" : "light"); // back at the system's choice: follow the system again
  if (own) document.documentElement.dataset.theme = next; else delete document.documentElement.dataset.theme;
  try { own ? localStorage.setItem("atlas-theme", next) : localStorage.removeItem("atlas-theme"); } catch { /* storage is off: the choice lasts until the page is closed */ }
  label();
});
system.addEventListener("change", label);
label();

try {
  const all = await get("index.json"), byId = rows => Object.fromEntries(rows.map(x => [x.id, x]));
  index = all.defects; sources = byId(all.sources); models = byId(all.fixtures); rules = byId(all.requirements);
  titles = Object.fromEntries(index.map(d => [d.id, d.title]));
  const row = r => ({ ...r, text: [r.title, r.id, r.sub, r.more, ...(r.codes?.length ? r.codes : []), ...(r.names ?? []), ...(r.citygml_classes ?? r.formats?.flatMap(x => x.classes ?? []) ?? [])].join(" ").toLowerCase() });
  groups.defect = index.map(d => row({ ...d, more: d.definition, group: defectGroup(d), names: [...d.codes.map(c => c.replace(/^\S+/, nameOf)), d.id] }));
  groups.source = all.sources.map(s => row({ ...s, sub: s.publisher, group: SOURCE_TYPE[s.source_type] }));
  groups.requirement = all.requirements.map(q => row({ ...q, sub: `Section ${q.section}`, group: moduleGroup(q), names: [q.id] }));
  groups.model = all.fixtures.map(m => row({ ...m, sub: nameOf(m.source), group: ROLE[m.role], scenes: m.scene, names: [m.id] }));
  for (const rows of Object.values(groups)) rows.sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
  for (const s of ["#search", "#only3d"]) $(s).addEventListener("input", fill);
  addEventListener("hashchange", route);
  await route();
} catch (e) {
  main.replaceChildren(h("h1", "The catalogue could not be loaded"), h("p", location.protocol === "file:" ? "Open the Atlas through a web server: run “python -m http.server” in the repository and open http://localhost:8000/web/." : e.message));
}
