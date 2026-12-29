import { Viewer, COLOURS } from "./viewer.js";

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
const file = path => ({ href: new URL(path, ROOT).href });
const slug = id => id.replaceAll(":", "_");
const to = (kind, id) => `#/${kind}/${encodeURIComponent(id)}`;
const table = (head, rows) => h(".scroll", h("table", h("thead", h("tr", head.map(x => h("th", { scope: "col" }, x)))), h("tbody", rows.map(r => h("tr", r.map(c => h("td", c)))))));
const list = items => h("ul.plain", items.map(x => h("li", x)));

const RELATION = { same: "same", same_conditional: "same, with a condition", narrower: "code covers less", broader: "code covers more", related: "related, not the same", unresolved: "not decided", no_equivalent: "no code for it" };
const KIND = { check: "check", code: "code list entry", rule: "rule", requirement: "requirement", requirement_id: "own requirement id, not an error code", named_error: "named error", repair_id: "names a repair, not an error", repair_routine: "repair routine", tool_status: "status of the tool", no_code: "no code" };
const LINK = { label: "Expected result stated upstream", described: "Defect described upstream", boundary_case: "Boundary case: tools may differ", implied: "Follows from the upstream label", observed: "Seen in a validator report only" };
const VERDICT = { known_building_restored: ["good", "Valid, and the known building is back"], valid_but_different: ["bad", "Valid, but not the known building"], valid_correctness_unknown: ["mid", "Valid; whether it is correct is not known"], not_valid: ["bad", "Still not valid"] };
const LEVEL = { validated_for_a_narrow_case: "One repair restored a known building, within the limit given below.", measured: "Repair tools were run on test files.", worked_case: "Causes and limits are recorded; no repair statistics.", proposals_only: "Only untested proposals.", none: "Nothing is known yet." };
const DECIDE = { file: "The file alone is enough to find and correct it.", source: "To correct it, the data the model was made from are needed.", observation: "To correct it, a measurement or picture of the real building is needed." };
const BASIS = { measured: "measured", upstream: "stated by the source", definition: "by definition", assumed: "assumed, not tested" };

let viewer, titles = {}, sources = {}, index = [], turn = 0;

/* ---------- 3D example ---------- */
function example(defect, entries) {
  const choice = h("div.choice"), box = h("section.example", choice), panel = h("div"), buttons = [];
  const label = e => e.fixture.split("/")[1].replace("SimpleSolid_SrefBS-GE-gml-", "");
  for (const e of entries) buttons.push(h("button", { type: "button", "aria-pressed": "false", title: e.scene ? null : "No 3D view: the file is not part of the Atlas or has no geometry", onclick: () => open(e) }, label(e), !e.scene && " (no 3D)"));
  const groups = Map.groupBy(entries.map((e, i) => [e, buttons[i]]).sort(([a], [b]) => b.scene - a.scene), ([e]) => e.variant);
  for (const [variant, pairs] of groups) {
    const v = defect.variants?.find(x => x.id === variant);
    choice.append(h("h3", v?.title ?? "Without a variant"), v && h("p.dim", v.description), h(".examples", pairs.map(p => p[1])));
  }
  box.append(panel);
  let latest = 0;
  async function open(e) {
    const mine = ++latest;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", entries[i] === e));
    const path = new URL(e.href, new URL(`defects/${slug(defect.id)}.json`, ROOT)).href, fixture = await get(path);
    const scene = e.scene ? await get(new URL("scene.json", path).href) : null;
    if (mine !== latest || !box.isConnected) return;
    viewer?.dispose(); viewer = null;
    panel.replaceChildren(scene ? stage(fixture, scene) : "", facts(fixture, e, path));
    viewer?.start();
  }
  return { box, start: () => open(entries.filter(e => e.scene).sort((a, b) => b.repaired_versions - a.repaired_versions)[0] ?? entries[0]) };
}

function stage(fixture, scene) {
  const canvasBox = h(".stage", { role: "img", "aria-label": `3D view of ${fixture.id}: ${fixture.description}` }), [first, ...others] = scene.models;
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
    h(".heads", h("div", h("strong", fixture.role === "defect" ? "Defective" : "Test file"), h("div", fixture.description)), others.length > 0 && h("div", select, note)),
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
  const at = p => ({ href: new URL(p, path).href }), repairs = f.repairs ?? [];
  return h("div",
    e.scene ? "" : h("p", f.description),
    table(["Test file", ""], [
      ["Id", h("a", at("fixture.json"), f.id)],
      ["Shows this defect because", [LINK[e.link], f.expected && `: ${f.expected}`]],
      ["Place of the defect", f.location ? f.location.basis : "Not recorded, so nothing is marked in red"],
      ...(f.validator_results ?? []).map(v => [v.tool, [v.result, v.note && h("span.dim", ` (${v.note})`)]]),
      ["Origin", [f.source.url ? h("a", { href: f.source.url }, sources[f.source.source] ?? f.source.source) : `${sources[f.source.source] ?? f.source.source}. ${f.source.note ?? ""}`, f.source.commit && `, commit ${f.source.commit.slice(0, 10)}`]],
      ["Licence", [f.licence.spdx ?? "None stated", f.licence.holder && `, ${f.licence.holder}`, f.licence.note && h("div.dim", f.licence.note)]],
      ["Files", f.files ? f.files.map((x, i) => [i > 0 && ", ", h("a", at(x.path), x.path)]) : "Not copied into the Atlas; open the origin"],
      ...(f.notes ?? []).map(n => ["Note", n])]),
    repairs.length > 0 && [h("h3", "What the repair tools did"), table(["Tool", "Result", "Polygons", "New points", "Steps"], repairs.map(r => [h("a", at(r.path), r.tool), h("span", { class: VERDICT[r.verdict][0] }, VERDICT[r.verdict][1], r.difference && ` (${r.difference})`),
      r.polygons?.join(" → ") ?? "", String(r.new_vertex_positions ?? ""), Object.entries(r.operations ?? {}).map(([k, n]) => h("div", n > 1 ? `${k} ×${n}` : k))]))]);
}

/* ---------- pages ---------- */
const codeTable = (codes, first) => table([first, "Code", "Version looked at", "Relation", "Note"], codes.map(c => [h("a", { href: to("source", c.source) }, sources[c.source] ?? c.source),
  [c.code && h("code", c.code), c.text && h("div.dim", c.text)], c.versions, [RELATION[c.relation], !["check", "code", "no_code"].includes(c.kind) && h("div.dim", KIND[c.kind])], c.note]));

async function defectPage(id) {
  const path = `defects/${slug(id)}.json`, d = await get(path), g = await get(`guides/${slug(id)}.json`), shown = d.fixtures.length > 0 && example(d, d.fixtures);
  const ref = x => h("a", { href: to("defect", x) }, titles[x] ?? x), why = x => h("span.dim", ` (${[BASIS[x.basis], x.evidence].filter(Boolean).join(": ")})`);
  const stat = r => { const k = r.known_building; return [r.tool, `${r.valid_in_both_validators_after} of ${r.defective_files}`, k ? `${k.restored} of ${k.files}` : "not known", String(r.files_with_new_vertex_positions), String(r.files_with_changed_extent), String(r.ids_lost)]; };
  const real = d.codes_in_sources.filter(c => c.relation !== "no_equivalent"), none = d.codes_in_sources.filter(c => c.relation === "no_equivalent");
  return [[
    h("h1", d.title), h(".facts", h("code", d.id), h("span", d.id_status === "ogc" ? "Code of the OGC experiment" : "Proposed id, may still change"), h("span", d.category.domain), h("span", d.category.level), h("span", d.citygml_classes.join(", ")), h("a", file(path), "JSON")),
    h("p.lead", d.definition), d.decidable_from && h("p.dim", DECIDE[d.decidable_from]),
    h("h2", "Examples"), shown ? shown.box : h("p", "No test geometry in the Atlas yet. ", h("a", file("CONTRIBUTING.md"), "How to propose one")),
    !shown && d.variants && list(d.variants.map(v => [h("strong", v.title), ". ", v.description])),
    h("h2", "Where it occurs"), real.length ? codeTable(real, "Source") : h("p", "No source has a code for it."),
    none.length > 0 && h("p.dim", "Without a code for it: ", [...new Set(none.map(c => sources[c.source]))].join(", ")),
    d.requirements && [h("h3", "Requirement of the standard"), list(d.requirements.map(r => [h("a", { href: to("requirement", r.requirement) }, r.requirement), r.relation === "related" ? " (related)" : " (this defect breaks part of it)", r.note && `: ${r.note}`]))],
    d.distinguish_from && [h("h2", "Not the same as"), list(d.distinguish_from.map(x => [ref(x.defect), ". ", x.difference, why(x)]))],
    d.tool_disagreements && [h("h2", "Where tools disagree"), list(d.tool_disagreements.map(x => [x.observation, why(x)]))],
    h("h2", "Repair"), h("p", LEVEL[g.evidence_level], " ", h("a", file(`guides/${slug(id)}.json`), "JSON")),
    g.validated_repairs && [h("h3", "Repair with proof"), list(g.validated_repairs.map(x => [x.method, ". Proof: ", x.evidence, ". Limit: ", x.limit]))],
    g.do_not_auto_repair_when && [h("h3", "Do not repair automatically when"), list(g.do_not_auto_repair_when)],
    g.evidence_needed && [h("h3", "Evidence needed"), list(g.evidence_needed)],
    g.causes && [h("h3", "Known causes"), list(g.causes.map(x => [x.cause, why(x)]))],
    g.repair_results && [h("h3", "Measured on test files"), table(["Tool", "Valid afterwards", "Known building restored", "Files with new points", "Files with changed size", "Files that lost ids"], g.repair_results.map(stat))],
    g.repair_methods && [h("h3", "Methods seen"), table(["Method", "Result", "Side effects"], g.repair_methods.map(x => [[x.method, x.tool && h("div.dim", x.tool)], [x.result, why(x)], x.side_effects]))],
    g.untested_proposals && [h("h3", "Untested proposals"), table(["First tell apart", "Then", "Only if", "Avoid", "Check afterwards"], g.untested_proposals.map(p => [p.alternatives, p.action, p.precondition, p.avoid, p.check_after]))],
    h("h3", "Limits"), list(g.limitations),
    d.open_question && [h("h2", "Open question"), h("p", d.open_question)],
  ], shown ? shown.start : null];
}
async function sourcePage(id) {
  const s = await get(`sources/${id}.json`), link = m => h("div", h("a", { href: to(m.target_type, m.target) }, m.target_type === "defect" ? titles[m.target] : m.target), h("span.dim", ` ${RELATION[m.relation]}`), m.note && h("div.dim", m.note));
  return [[h("h1", s.title), h(".facts", h("span", s.version), h("span", `Licence: ${s.licence.spdx ?? "see the note below"}`), s.url && h("a", { href: s.url }, "Website"), h("a", file(`sources/${id}.json`), "JSON")),
    h("p", `Commercial use: ${s.licence.commercial_use}. Taken into the Atlas: ${s.licence.material_in_atlas}.`), s.licence.note && h("p.dim", s.licence.note),
    s.codes.length > 0 && table(["Code", "Version looked at", "What it is", "Stands for"], s.codes.map(c => [[c.code && h("code", c.code), c.text && h("div.dim", c.text)], c.versions, KIND[c.kind], c.maps_to.length ? c.maps_to.map(link) : h("span.dim", c.note)]))]];
}
async function requirementPage(id) {
  const path = `requirements/${slug(id)}.json`, r = await get(path);
  return [[h("h1", r.id), h(".facts", h("span", `${r.standard}, section ${r.section}`), h("span", r.citygml_classes.join(", ")), h("a", file(path), "JSON")),
    h("p", "A requirement is a rule of the standard. It is not a defect and not a check of a tool."), h("h2", "Broken when"), h("p.lead", r.violated_when), h("p.dim", `Wording: ${r.wording}.`),
    h("h2", "Defects"), r.related_defects ? list(r.related_defects.map(x => [h("a", { href: to("defect", x.defect) }, titles[x.defect]), x.relation === "related" ? " (related)" : " (breaks part of the requirement)", x.note && `: ${x.note}`])) : h("p", "No defect concept is linked yet."),
    h("h2", "Codes"), codeTable(r.codes_in_sources, "Source")]];
}
const home = () => [[h("h1", "What can be wrong in a CityGML building"), h("p.lead", "Every tool has its own names for the same defects. The Atlas says which defect a code stands for, shows it in 3D, and tells what is known about its repair."),
  h("p", `${index.length} defects, ${index.filter(d => d.scenes).length} of them with a 3D example. Pick one on the left, or start here:`),
  list(["GE_S_NOT_CLOSED", "ucd:GE_SO_INTERSECTION_SHELLS", "GE_P_HOLE_OUTSIDE", "ucd:SE-bldg:BS-WRONG_TYPE"].filter(i => titles[i]).map(i => h("a", { href: to("defect", i) }, titles[i]))),
  h("p", "For programs and agents: ", h("a", file("AGENTS.md"), "AGENTS.md"), " and ", h("a", file("catalog.json"), "catalog.json"), ".")]];

/* ---------- list and routing ---------- */
let group = "defect";
const groups = {};
function fill() {
  const words = $("#search").value.toLowerCase().split(/\s+/).filter(Boolean), domain = $("#domain").value, only = $("#only3d").checked, here = decodeURIComponent(location.hash);
  for (const s of ["#domain", "#only3d"]) $(s).closest("label, select").hidden = group !== "defect";
  const rows = groups[group].filter(r => words.every(w => r.text.includes(w)) && (group !== "defect" || (!domain || r.domain === domain) && (!only || r.scenes)));
  $("#count").textContent = `${rows.length} of ${groups[group].length}`;
  $("#list").replaceChildren(...rows.map(r => { const href = to(group, r.id); return h("li", h("a", { href, "aria-current": decodeURIComponent(href) === here ? "page" : null }, r.title, h("small", h("span", r.sub), h("span", r.scenes > 0 && `${r.scenes} in 3D`)))); }));
  $("#list [aria-current]")?.scrollIntoView({ block: "nearest" });
}
async function route() {
  const mine = ++turn, [, kind = "", raw = ""] = location.hash.split("/"), id = decodeURIComponent(raw);
  group = { source: "source", sources: "source", requirement: "requirement", requirements: "requirement" }[kind] ?? "defect";
  document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === `#/${group}s` && kind ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  fill();
  let page, start;
  try { [page, start] = id ? await { defect: defectPage, source: sourcePage, requirement: requirementPage }[kind](id) : home(); }
  catch (e) { page = [h("h1", "Not found"), h("p", `${id || kind}: ${e.message}`)]; }
  if (mine !== turn) return;
  viewer?.dispose(); viewer = null;
  main.replaceChildren(...page.flat(Infinity).filter(x => x)); main.scrollTop = 0;
  document.title = id ? `${main.querySelector("h1").textContent} · CityGML Quality Atlas` : "CityGML Quality Atlas";
  start?.();
}
try {
  const [all, src, req] = await Promise.all(["index.json", "sources/catalog.json", "requirements/catalog.json"].map(get));
  index = all.defects;
  const items = c => c.links.filter(l => l.rel === "item"), base = l => l.href.split("/").pop().replace(".json", "");
  titles = Object.fromEntries(index.map(d => [d.id, d.title]));
  sources = Object.fromEntries(items(src).map(l => [base(l), l.title]));
  const row = r => ({ ...r, text: [r.title, r.id, r.sub, ...(r.codes ?? []), ...(r.citygml_classes ?? [])].join(" ").toLowerCase() });
  groups.defect = index.map(d => row({ ...d, sub: d.id })).sort((a, b) => ["geometry", "semantics", "schema", "referential integrity"].indexOf(a.domain) - ["geometry", "semantics", "schema", "referential integrity"].indexOf(b.domain));
  groups.source = Object.entries(sources).map(([id, title]) => row({ id, title, sub: id }));
  groups.requirement = items(req).map(l => { const [, id, where] = l.title.match(/^(\S+) \((.*)\)$/); return row({ id, title: id, sub: where }); });
  for (const s of ["#search", "#domain", "#only3d"]) $(s).addEventListener("input", fill);
  addEventListener("hashchange", route);
  await route();
} catch (e) {
  main.replaceChildren(h("h1", "The catalogue could not be loaded"), h("p", location.protocol === "file:" ? "Open the Atlas through a web server: run “python -m http.server” in the repository and open http://localhost:8000/web/." : e.message));
}
