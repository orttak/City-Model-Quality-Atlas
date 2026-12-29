import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

export const COLOURS = { RoofSurface: "#c4694f", WallSurface: "#d8d3c6", GroundSurface: "#8b8f7a", Window: "#6fa8cf", Door: "#8a6a4d", other: "#b9c4cc", inside: "#5a4a8a", defect: "#e8112d" };
const vec = p => new THREE.Vector3(...p);

function normalOf(ring) { // Newell; also works for rings that are not flat
  const n = new THREE.Vector3();
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); });
  return n;
}
const open = ring => { const r = ring.map(vec); if (r.length > 1 && r[0].equals(r.at(-1))) r.pop(); return r; };

export function triangles(rings) { // polygon with holes -> flat array of points; empty for a ring without area
  const loops = rings.map(open).filter(r => r.length > 2);
  if (!loops.length) return [];
  const n = normalOf(loops[0]);
  if (n.length() < 1e-9) return [];
  n.normalize();
  const u = new THREE.Vector3(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize(), v = n.clone().cross(u);
  const flat = loops.map(r => r.map(p => new THREE.Vector2(p.dot(u), p.dot(v)))), all = loops.flat(), all2 = flat.flat();
  return THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1)).flatMap(([a, b, c]) => {
    const [A, B, C] = [all2[a], all2[b], all2[c]], turn = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    return (turn < 0 ? [a, c, b] : [a, b, c]).map(i => all[i]);
  });
}

function build(model, highlight, size) {
  const group = new THREE.Group(), surfaces = [], byColour = {}, lines = [], ends = [], marked = new Set(highlight?.faces), focus = new THREE.Box3(), normals = [];
  const mesh = (points, material) => { const m = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(points), material); m.geometry.computeVertexNormals(); group.add(m); return m; };
  model.faces.forEach((f, i) => {
    const hit = marked.has(i) || highlight?.shells?.includes(f.shell);
    (byColour[hit ? COLOURS.defect : COLOURS[f.type] ?? COLOURS.other] ??= []).push(...triangles(f.rings));
    for (const ring of f.rings) {
      const gap = model.closing_point_written && ring.length > 1 && ring[0].join() !== ring.at(-1).join(); // GML repeats the first point; if not, the ring is open
      ring.forEach((p, k) => { if (k + 1 < ring.length || !gap) lines.push(vec(p), vec(ring[(k + 1) % ring.length])); });
      if (gap) ends.push(vec(ring[0]), vec(ring.at(-1)));
    }
    if (hit) { f.rings.flat().forEach(p => focus.expandByPoint(vec(p))); if (f.rings[0]?.length > 2) normals.push([normalOf(open(f.rings[0])).normalize(), new THREE.Box3().setFromPoints(open(f.rings[0])).getCenter(new THREE.Vector3())]); }
  });
  for (const [colour, points] of Object.entries(byColour)) if (points.length) {
    const own = { flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    surfaces.push(mesh(points, new THREE.MeshLambertMaterial({ ...own, color: colour, side: THREE.FrontSide })),
      mesh(points, new THREE.MeshLambertMaterial({ ...own, color: colour === COLOURS.defect ? "#8f0f20" : COLOURS.inside, side: THREE.BackSide })));
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({ color: "#20272d" })));
  const mark = new THREE.MeshBasicMaterial({ color: COLOURS.defect, depthTest: false, transparent: true }), r = size * 0.008;
  const ball = p => { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 16, 12), mark); b.position.copy(p); b.renderOrder = 2; group.add(b); focus.expandByPoint(p); };
  for (const p of [...ends, ...(highlight?.points ?? []).map(vec)]) ball(p);
  for (const [a, b] of (highlight?.edges ?? []).map(e => e.map(vec))) {
    focus.expandByPoint(a).expandByPoint(b);
    if (a.distanceTo(b) < r) { ball(a); continue; }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r * 0.7, 8), mark); tube.renderOrder = 2; group.add(tube);
  }
  const centre = new THREE.Box3().setFromPoints(lines).getCenter(new THREE.Vector3());
  return { group, surfaces, focus, outward: normals.map(([n, at]) => n.dot(at.sub(centre)) < 0 ? n.negate() : n) }; // a face may be turned the wrong way
}

/** Two views on one camera, so that both models are always seen from the same side. */
export class Viewer {
  constructor(stage) {
    this.stage = stage;
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 1000);
    this.camera.up.set(0, 0, 1);
    this.controls = new OrbitControls(this.camera, stage);
    this.controls.addEventListener("change", () => this.draw());
    this.views = [0, 1].map(() => {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const sun = new THREE.DirectionalLight("#fff", 1.7); sun.position.set(2, -3, 5);
      scene.add(new THREE.HemisphereLight("#fff", "#9aa4ad", 2.1), sun);
      stage.append(renderer.domElement);
      return { renderer, scene };
    });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(stage);
  }
  /** left and right: {model, highlight}; right may be null. */
  show(left, right, keepCamera) {
    const box = new THREE.Box3();
    for (const m of [left, right]) m?.model.faces.forEach(f => f.rings.flat().forEach(p => box.expandByPoint(vec(p))));
    this.sphere = box.getBoundingSphere(new THREE.Sphere());
    this.views.forEach((view, i) => {
      const input = [left, right][i];
      this.drop(view);
      view.renderer.domElement.hidden = !input;
      view.renderer.domElement.style.display = input ? "" : "none";
      if (input) { Object.assign(view, build(input.model, input.highlight, this.sphere.radius * 2)); view.scene.add(view.group); }
    });
    this.seeThrough(this.transparent);
    this.resize();
    if (!keepCamera) this.look();
  }
  look(focus) {
    const box = focus && !this.views[0].focus.isEmpty() ? this.views[0].focus : null;
    const target = box ? box.getCenter(new THREE.Vector3()) : this.sphere.center, radius = box ? Math.max(box.getSize(new THREE.Vector3()).length() / 2, this.sphere.radius * 0.12) : this.sphere.radius;
    const distance = radius / Math.sin(THREE.MathUtils.degToRad(35 / 2)) / Math.min(1, this.camera.aspect) * 1.08;
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(this.side(), distance);
    this.camera.near = this.sphere.radius / 500; this.camera.far = this.sphere.radius * 60;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.draw();
  }
  side() { // of eight corners the first one from which the marked faces are seen best
    const seen = d => this.views[0].outward.reduce((sum, n) => sum + Math.max(0, n.dot(d)), 0);
    return [1, -1].flatMap(z => [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector3(0.62 * x, 0.95 * y, 0.6 * z).normalize()))
      .reduce((best, d) => seen(d) > seen(best) + 0.05 ? d : best);
  }
  seeThrough(on) {
    this.transparent = on;
    for (const v of this.views) for (const m of v.surfaces ?? []) Object.assign(m.material, { transparent: !!on, opacity: on ? 0.38 : 1, depthWrite: !on, needsUpdate: true });
    this.draw();
  }
  resize() {
    for (const v of this.views) {
      const c = v.renderer.domElement;
      if (c.hidden || !c.clientWidth) continue;
      v.renderer.setSize(c.clientWidth, c.clientHeight, false);
      this.camera.aspect = c.clientWidth / c.clientHeight;
    }
    this.camera.updateProjectionMatrix();
    this.draw();
  }
  draw() {
    for (const v of this.views) if (!v.renderer.domElement.hidden) v.renderer.render(v.scene, this.camera);
  }
  drop(view) {
    view.group?.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    if (view.group) view.scene.remove(view.group);
    view.group = view.surfaces = null;
  }
  dispose() {
    this.observer.disconnect(); this.controls.dispose();
    for (const v of this.views) { this.drop(v); v.renderer.dispose(); v.renderer.forceContextLoss(); }
  }
}
