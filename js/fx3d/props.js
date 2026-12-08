/**
 * js/fx3d/props.js — low-poly, flat-shaded props built in code (iteration-6 kit): roofs and houses,
 * castles, boats and ships, trees, ferns, rocks, stakes, cloth pennants, and a warm environment map
 * for metals.
 *
 * Role:      the things that have no usable photo (rule D: reconstructions, generic villages, ships,
 *            forests) as cheap three.js geometry with the documentary palette: flat shading, muted
 *            colours, few draw calls (instancing for anything repeated). boatRoof, saddleRoof, hullGeo,
 *            warmEnv and the stake/pennant recipes are the c09 pilot helpers unchanged.
 * Inputs:    T (three host); option objects (metres, hex colours); seeds for T.rng.
 * Outputs:   geometries / Groups / InstancedMeshes, NOT added to the scene (add them yourself). Every
 *            Group carries handles in userData (listed per builder) for render3d to animate.
 * API:       mat(T, color, {rough=1, metal=0, flat=true, side, emissive}) -> MeshStandardMaterial,
 *              cached per (T, args) so props share materials (fewer programs/draw-state changes)
 *            boatRoof(T, L, Wd, H, curl) / saddleRoof(T, L, Wd, H, curl, N) -> BufferGeometry
 *              (Đông Sơn curled roof, ridge along x, base y = 0)
 *            hullGeo(T, L=5, B=1.2, D=0.6, up=0.35) -> ExtrudeGeometry (deck y = 0, keel -D, along x)
 *            boat(T, {length=4.2, beam=0.9, depth=0.35, color, rowers=0, rowerSize=1.05, mast=false,
 *              sail=null|'#e8d2a0', pennant=false}) -> Group, userData {hull, rowers[] (Sprites with
 *              POSES.rowA/rowB frames — setFrame them), sail, pennant}
 *            ship(T, {length=12, beam=3.2, draft=1.0, color, masts=2|3, rig='square'|'junk'|'lateen',
 *              sailColor, cabin=true, lantern=false, stern=1.4, bow=1.0}) -> Group, userData {sails[],
 *              masts[], hull, lantern|null}; bow points +x; waterline y = 0
 *            house(T, {w=3.6, d=2.6, h=1.8, roof='gable'|'saddle'|'hip'|'thatch'|'flat', wall, roofColor,
 *              stilts=0 (post height), door=true}) -> Group (base on y = 0 (+stilts))
 *            castle(T, {size=18, wallH=5, towerH=8, towerR=1.8, keep=true, color='#8a8274',
 *              roofColor='#5a3a30', gate=true, banner=false}) -> Group, userData {towers[], keep, gate}
 *              (crenellations are ONE InstancedMesh)
 *            tree(T, {kind='round'|'conifer'|'palm'|'bare', h=4, color, trunk}) -> Group
 *            forest(T, {seed, n=40, area=[x0, z0, x1, z1], hf=()=>0, kinds=['round','conifer'],
 *              h=[3, 6], avoid=(x, z)=>false, color}) -> Group of 2 InstancedMeshes per kind
 *            fern(T, {size=1, color='#4f7a36', fronds=7}) -> Group of crossed alpha planes (one
 *              shared frond texture); ferns(T, {seed, n=30, area, hf, size=[0.6,1.4]}) -> InstancedMesh
 *            rock(T, {r=1, seed, color='#6a6458'}) -> Mesh (jittered icosahedron)
 *            stakes(T, n, {wood='#8a6238', tip='#9a9aa4'}) -> {wood, tip} InstancedMeshes (wood count
 *              n + 1: the extra one is the stake being driven; tips n) — c09s03 recipe
 *            pennantGeos(T, w=1.2, h=0.6) -> 3 stepped cloth-wave PlaneGeometries (tracked; setFrame
 *              by swapping mesh.geometry); pennantTex(c, w, h) ochre cloth painter
 *            warmEnv(T, top, mid, bot) -> prefiltered env Texture (bronze/metal needs one)
 * Invariants: deterministic (T.rng(seed) only); budget ~<= 150 draw calls per frame for the whole
 *            scene — prefer forest/ferns (instanced) over many tree() groups. No weapons, no
 *            national flags (pennants are plain ochre cloth), no crew on war ships (iteration-4 rules).
 * Failure:   builders throw only on a broken THREE.
 */
import { TAU, lerp } from './util.js';
import { silTex, figureSprite, POSES } from './figures.js';

const matCache = new WeakMap();
/** Shared flat standard material per (T, colour, options). */
export function mat(T, color, o = {}) {
  const { THREE } = T;
  let m = matCache.get(T);
  if (!m) { m = new Map(); matCache.set(T, m); }
  const k = `${color}|${o.rough ?? 1}|${o.metal ?? 0}|${o.flat ?? true}|${o.side ?? 0}|${o.emissive || ''}|${o.map ? o.map.uuid : ''}`;
  let x = m.get(k);
  if (!x) {
    x = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 1, metalness: o.metal ?? 0, flatShading: o.flat ?? true, side: o.side ?? THREE.FrontSide, emissive: o.emissive || '#000000', map: o.map || null });
    T.track(x);
    m.set(k, x);
  }
  return x;
}

/** Curved "boat" roof shape (as on the drum houses): extruded saddle profile, length L, width Wd. */
export function boatRoof(T, L = 4, Wd = 2.6, H = 1.6, curl = 0.9) {
  const { THREE } = T;
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2 - 0.6, H + curl);
  sh.quadraticCurveTo(-L / 2 + 0.2, H * 0.55, 0, H * 0.75);
  sh.quadraticCurveTo(L / 2 - 0.2, H * 0.55, L / 2 + 0.6, H + curl);
  sh.lineTo(L / 2, 0);
  sh.lineTo(-L / 2, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Wd, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -Wd / 2);
  return geo;
}

/**
 * Saddle (gable) roof with up-curled ends like the houses engraved on Đông Sơn drums: ridge along
 * x (length L + overhang), eaves at z = ±Wd/2, ridge height H, ends curl up by `curl`. Base at y = 0.
 */
export function saddleRoof(T, L = 4.4, Wd = 3.4, H = 1.7, curl = 0.9, N = 8) {
  const { THREE } = T;
  const pos = [];
  const half = L / 2 + 0.7;
  const ridge = (x) => H + curl * (x / half) ** 2;
  const eave = (x) => 0.15 + 0.45 * curl * (x / half) ** 2;
  for (let i = 0; i < N; i++) {
    const x0 = -half + (2 * half * i) / N, x1 = -half + (2 * half * (i + 1)) / N;
    for (const sz of [-1, 1]) {
      const z = (sz * Wd) / 2;
      const a = [x0, eave(x0), z], b = [x1, eave(x1), z], c = [x1, ridge(x1), 0], d = [x0, ridge(x0), 0];
      if (sz > 0) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      else pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
  for (const sx of [-1, 1]) { // gable triangles
    const x = sx * half;
    const tri = [[x, eave(x), -Wd / 2], [x, eave(x), Wd / 2], [x, ridge(x), 0]];
    if (sx > 0) pos.push(...tri[0], ...tri[2], ...tri[1]); else pos.push(...tri[0], ...tri[1], ...tri[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Small prefiltered environment map (warm/cool gradient room) for metals (bronze looks black
 * without one). Built once; tracked for disposal. Returns a THREE.Texture.
 */
export function warmEnv(T, top = '#3a3040', mid = '#ffcf8a', bot = '#20140c') {
  const { THREE, renderer } = T;
  const pm = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene();
  const tex = T.canvasTexture(8, 128, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, top); gr.addColorStop(0.45, mid); gr.addColorStop(0.6, '#8a6a4a'); gr.addColorStop(1, bot);
    c.fillStyle = gr; c.fillRect(0, 0, 8, 128);
  });
  const geo = new THREE.SphereGeometry(10, 16, 10);
  const mt = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide });
  es.add(new THREE.Mesh(geo, mt));
  const rt = pm.fromScene(es, 0.04);
  geo.dispose(); mt.dispose(); pm.dispose();
  T.track(rt);
  return rt.texture;
}

/** Hull geometry (crescent extruded), length L, beam B, depth D; deck at y=0, keel at -D. */
export function hullGeo(T, L = 5, B = 1.2, D = 0.6, up = 0.35) {
  const { THREE } = T;
  const s = new THREE.Shape();
  s.moveTo(-L / 2, up);
  s.quadraticCurveTo(-L * 0.36, -D, 0, -D);
  s.quadraticCurveTo(L * 0.36, -D, L / 2, up);
  s.lineTo(L * 0.3, 0); s.lineTo(-L * 0.3, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: B, bevelEnabled: false, curveSegments: 5 });
  g.translate(0, 0, -B / 2);
  return g;
}

/** Ochre cloth (pennants; c09s03). */
export function pennantTex(c, w, h) {
  const gr = c.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#e0a63a'); gr.addColorStop(1, '#f2cc5a');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(120,60,20,0.35)'; c.fillRect(0, h * 0.42, w, h * 0.16);
}

/** Three stepped cloth-wave frames (pennant), hoist at x = 0 (c09s03). Tracked. */
export function pennantGeos(T, w = 1.2, h = 0.6) {
  const { THREE } = T;
  return [0, 1, 2].map((k) => {
    const geo = new THREE.PlaneGeometry(w, h, 6, 1);
    geo.translate(w / 2, 0, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3 + k * 2.1) * 0.12 * p.getX(i));
    geo.computeVertexNormals();
    T.track(geo);
    return geo;
  });
}

/** Instanced stakes: wood (n + 1, last = the one being driven) + iron tips (n) (c09s03). */
export function stakes(T, n, { wood = '#8a6238', tip = '#9a9aa4' } = {}) {
  const { THREE } = T;
  const w = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 6), new THREE.MeshStandardMaterial({ color: wood, emissive: '#2a1a0a', roughness: 1, flatShading: true }), n + 1);
  const t = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.32, 6), new THREE.MeshStandardMaterial({ color: tip, emissive: '#1a1a20', roughness: 0.4, metalness: 0.5 }), n);
  w.castShadow = true;
  return { wood: w, tip: t };
}

// ---------------------------------------------------------------------------------------
// boats and ships
// ---------------------------------------------------------------------------------------

function sailPainter(rig, color) {
  return (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(40,30,20,0.55)'; c.lineWidth = Math.max(2, w * 0.03);
    if (rig === 'junk') for (let y = h * 0.12; y < h; y += h / 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + h * 0.02); c.stroke(); }
    else { for (let x = w / 5; x < w; x += w / 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }
    c.strokeRect(2, 2, w - 4, h - 4);
  };
}

/** Small open boat (rowers optional). Bow at +x, deck y = 0. */
export function boat(T, o = {}) {
  const { THREE } = T;
  const L = o.length ?? 4.2, B = o.beam ?? 0.9, D = o.depth ?? 0.35;
  const g = new THREE.Group();
  const wood = mat(T, o.color || '#7a5c38', { emissive: '#1a1208' });
  const hull = new THREE.Mesh(hullGeo(T, L, B, D, o.up ?? 0.25), wood);
  hull.castShadow = true;
  g.add(hull);
  const rowers = [];
  if (o.rowers) {
    const fr = [silTex(T, 96, 160, POSES.rowA), silTex(T, 96, 160, POSES.rowB)];
    for (let k = 0; k < o.rowers; k++) {
      const s = figureSprite(T, fr, o.rowerSize ?? 1.05, 0.6);
      s.position.set(-L * 0.26 + (k * L * 0.52) / Math.max(1, o.rowers - 1), 0, 0);
      g.add(s); rowers.push(s);
    }
  }
  let sail = null, pennant = null;
  if (o.mast || o.sail) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, L * 0.75, 5), wood);
    mast.position.set(L * 0.05, L * 0.375, 0);
    g.add(mast);
    if (o.sail) {
      sail = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.42, L * 0.5), mat(T, o.sail, { side: THREE.DoubleSide, flat: false }));
      sail.position.set(L * 0.05, L * 0.45, 0);
      sail.rotation.y = Math.PI / 2 - 0.3;
      sail.castShadow = true;
      g.add(sail);
    }
  }
  if (o.pennant) {
    const geos = pennantGeos(T, 0.9, 0.45);
    pennant = new THREE.Mesh(geos[0], mat(T, '#ffffff', { map: T.canvasTexture(64, 40, (c) => pennantTex(c, 64, 40)), side: THREE.DoubleSide, flat: false }));
    pennant.userData.geos = geos;
    pennant.position.set(L * 0.4, 1.4, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4), wood);
    pole.position.set(L * 0.4, 0.8, 0);
    g.add(pole, pennant);
  }
  g.userData = { hull, rowers, sail, pennant };
  return g;
}

/** Sea-going ship (no crew drawn). Bow at +x, waterline y = 0. */
export function ship(T, o = {}) {
  const { THREE } = T;
  const L = o.length ?? 12, B = o.beam ?? 3.2, D = o.draft ?? 1.0;
  const rig = o.rig || 'square';
  const g = new THREE.Group();
  const hullM = mat(T, o.color || '#5a4434', { emissive: '#1c140e' });
  const deckM = mat(T, o.deck || '#6a543c', { emissive: '#1a120a' });
  // hull: crescent with raised stern castle (stern) and bow (bow)
  const s = new THREE.Shape();
  const st = o.stern ?? 1.4, bw = o.bow ?? 1.0;
  s.moveTo(-L / 2, st + 0.6);
  s.quadraticCurveTo(-L * 0.38, -D, 0, -D);
  s.quadraticCurveTo(L * 0.4, -D, L / 2, bw + 0.4);
  s.lineTo(L * 0.36, 0.5); s.lineTo(-L * 0.3, 0.5); s.lineTo(-L * 0.36, st); s.closePath();
  const hgeo = new THREE.ExtrudeGeometry(s, { depth: B, bevelEnabled: false, curveSegments: 6 });
  hgeo.translate(0, 0, -B / 2);
  const hull = new THREE.Mesh(hgeo, hullM);
  hull.castShadow = true;
  g.add(hull);
  if (o.cabin !== false) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(L * 0.16, 1.1, B * 0.8), deckM);
    cab.position.set(-L * 0.36, st + 0.4, 0);
    g.add(cab);
  }
  const nm = o.masts ?? 2;
  const sailTex = T.canvasTexture(128, 160, (c) => sailPainter(rig, o.sailColor || (rig === 'junk' ? '#9a7a5a' : '#e4d6b4'))(c, 128, 160));
  const sailM = mat(T, '#ffffff', { map: sailTex, side: THREE.DoubleSide, flat: false });
  const masts = [], sails = [];
  for (let i = 0; i < nm; i++) {
    const mx = lerp(L * 0.22, -L * 0.18, nm > 1 ? i / (nm - 1) : 0.5);
    const h = (i === 0 && nm > 2 ? 0.85 : 1) * L * 0.62;
    const mg = new THREE.Group();
    mg.position.set(mx, 0.5, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, h, 5), deckM);
    mast.position.y = h / 2;
    mg.add(mast);
    let sail;
    if (rig === 'lateen') {
      const sh = new THREE.Shape(); sh.moveTo(-L * 0.2, h * 0.25); sh.lineTo(L * 0.18, h * 0.95); sh.lineTo(L * 0.12, h * 0.3); sh.closePath();
      sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), sailM);
    } else {
      sail = new THREE.Mesh(new THREE.PlaneGeometry(B * (rig === 'junk' ? 1.1 : 1.3), h * 0.55, 4, 1), sailM);
      sail.position.y = h * 0.6;
      sail.rotation.y = Math.PI / 2;
      const p = sail.geometry.attributes.position; // billow
      for (let k = 0; k < p.count; k++) p.setZ(k, 0.25 * Math.cos((p.getX(k) / (B * 0.65)) * Math.PI / 2));
      sail.geometry.computeVertexNormals();
    }
    sail.castShadow = true;
    mg.add(sail);
    g.add(mg);
    masts.push(mg); sails.push(sail);
  }
  let lantern = null;
  if (o.lantern) { lantern = T.glow('#ffb860', 3.4, 0.9); lantern.position.set(-L / 2 + 0.3, st + 1.2, 0); g.add(lantern); }
  g.userData = { hull, masts, sails, lantern };
  return g;
}

// ---------------------------------------------------------------------------------------
// buildings
// ---------------------------------------------------------------------------------------

function gableGeo(T, w, d, h) {
  const { THREE } = T;
  const s = new THREE.Shape();
  s.moveTo(-d / 2 - 0.25, 0); s.lineTo(0, h); s.lineTo(d / 2 + 0.25, 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.4, bevelEnabled: false });
  geo.translate(0, 0, -(w + 0.4) / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/** A house: walls + roof (+ stilts, door). Ridge along x. */
export function house(T, o = {}) {
  const { THREE } = T;
  const w = o.w ?? 3.6, d = o.d ?? 2.6, h = o.h ?? 1.8, st = o.stilts ?? 0;
  const g = new THREE.Group();
  const wallM = mat(T, o.wall || '#8a6a44');
  const roofM = mat(T, o.roofColor || '#6a4a30', { side: THREE.DoubleSide });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM);
  walls.position.y = st + h / 2;
  walls.castShadow = walls.receiveShadow = true;
  g.add(walls);
  if (st > 0) {
    const pm = mat(T, '#3a2a1a');
    for (const [px, pz] of [[-w / 2 + 0.2, -d / 2 + 0.2], [w / 2 - 0.2, -d / 2 + 0.2], [-w / 2 + 0.2, d / 2 - 0.2], [w / 2 - 0.2, d / 2 - 0.2]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, st, 5), pm);
      p.position.set(px, st / 2, pz); g.add(p);
    }
  }
  const kind = o.roof || 'gable';
  let roof;
  if (kind === 'saddle') roof = new THREE.Mesh(saddleRoof(T, w, d + 0.8, h * 0.95, 0.7), roofM);
  else if (kind === 'thatch') { roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 1.1, 8), roofM); roof.position.y = h * 0.55; }
  else if (kind === 'hip') { roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.55, h * 0.8, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(w / d, 1, 1); roof.position.y = h * 0.4; }
  else if (kind === 'flat') { roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.2, d + 0.3), roofM); roof.position.y = 0.1; }
  else roof = new THREE.Mesh(gableGeo(T, w, d, h * 0.7), roofM);
  const rg = new THREE.Group();
  rg.position.y = st + h;
  rg.add(roof);
  roof.castShadow = true;
  g.add(rg);
  if (o.door !== false) {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), mat(T, '#1a120a'));
    door.position.set(0, st + 0.6, d / 2 + 0.01);
    g.add(door);
  }
  g.userData = { walls, roof };
  return g;
}

/** Castle: 4 curtain walls, corner towers with cone roofs, keep, gate; crenellations instanced. */
export function castle(T, o = {}) {
  const { THREE } = T;
  const S = o.size ?? 18, wh = o.wallH ?? 5, th = o.towerH ?? 8, tr = o.towerR ?? 1.8;
  const stone = mat(T, o.color || '#8a8274');
  const roofM = mat(T, o.roofColor || '#5a3a30');
  const g = new THREE.Group();
  const walls = [];
  for (const [x, z, ry] of [[0, -S / 2, 0], [0, S / 2, 0], [-S / 2, 0, Math.PI / 2], [S / 2, 0, Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(S, wh, 1.2), stone);
    w.position.set(x, wh / 2, z); w.rotation.y = ry;
    w.castShadow = w.receiveShadow = true;
    g.add(w); walls.push(w);
  }
  // crenellations (merlons) along the 4 walls: one InstancedMesh
  const per = Math.max(4, Math.floor(S / 1.6));
  const mer = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.8, 1.3), stone, per * 4);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < per; i++) {
      const u = -S / 2 + (i + 0.5) * (S / per);
      const p = side === 0 ? [u, wh + 0.4, -S / 2] : side === 1 ? [u, wh + 0.4, S / 2] : side === 2 ? [-S / 2, wh + 0.4, u] : [S / 2, wh + 0.4, u];
      m4.makeRotationY(side >= 2 ? Math.PI / 2 : 0); m4.setPosition(p[0], p[1], p[2]);
      mer.setMatrixAt(k++, m4);
    }
  }
  mer.castShadow = true;
  g.add(mer);
  const towers = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const t = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(tr, tr * 1.1, th, 10), stone);
    body.position.y = th / 2; body.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(tr * 1.3, tr * 2.2, 10), roofM);
    cap.position.y = th + tr * 1.1; cap.castShadow = true;
    t.add(body, cap);
    t.position.set((x * S) / 2, 0, (z * S) / 2);
    g.add(t); towers.push(t);
  }
  let keep = null;
  if (o.keep !== false) {
    keep = new THREE.Group();
    const kb = new THREE.Mesh(new THREE.BoxGeometry(S * 0.32, th * 1.25, S * 0.32), stone);
    kb.position.y = th * 0.625; kb.castShadow = true;
    const kr = new THREE.Mesh(new THREE.ConeGeometry(S * 0.26, S * 0.22, 4), roofM);
    kr.rotation.y = Math.PI / 4; kr.position.y = th * 1.25 + S * 0.11; kr.castShadow = true;
    keep.add(kb, kr);
    g.add(keep);
  }
  let gate = null;
  if (o.gate !== false) {
    gate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), mat(T, '#1c140e'));
    gate.position.set(0, 1.6, S / 2 + 0.62);
    g.add(gate);
  }
  g.userData = { walls, towers, keep, gate, merlons: mer };
  return g;
}

// ---------------------------------------------------------------------------------------
// plants and rocks
// ---------------------------------------------------------------------------------------

function crownGeo(T, kind) {
  const { THREE } = T;
  if (kind === 'conifer') { const g = new THREE.ConeGeometry(0.45, 1, 7); g.translate(0, 0.5, 0); return g; }
  if (kind === 'palm') { const g = new THREE.ConeGeometry(0.6, 0.25, 7, 1, true); g.translate(0, 0.9, 0); return g; }
  if (kind === 'bare') { const g = new THREE.IcosahedronGeometry(0.3, 0); g.translate(0, 0.9, 0); return g; }
  const g = new THREE.IcosahedronGeometry(0.42, 1); g.translate(0, 0.72, 0); return g;
}
const CROWN = { round: '#4f7a36', conifer: '#2f5a32', palm: '#5a8a3a', bare: '#5a4a3a' };

/** One tree (Group). Height h. */
export function tree(T, o = {}) {
  const { THREE } = T;
  const kind = o.kind || 'round', h = o.h ?? 4;
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, kind === 'palm' ? 0.95 : 0.55, 5), mat(T, o.trunk || '#4a3624'));
  trunk.position.y = kind === 'palm' ? 0.47 : 0.27;
  if (kind === 'palm') trunk.rotation.z = 0.12;
  const crown = new THREE.Mesh(crownGeo(T, kind), mat(T, o.color || CROWN[kind] || CROWN.round, { side: kind === 'palm' ? THREE.DoubleSide : THREE.FrontSide }));
  g.add(trunk, crown);
  g.scale.setScalar(h);
  g.traverse((x) => { if (x.isMesh) x.castShadow = true; });
  return g;
}

/** Instanced forest: per kind one trunk + one crown InstancedMesh. */
export function forest(T, o = {}) {
  const { THREE } = T;
  const r = T.rng(o.seed || 'fx3d-forest');
  const area = o.area || [-50, -50, 50, 50];
  const hf = o.hf || (() => 0);
  const kinds = o.kinds || ['round', 'conifer'];
  const n = Math.round((o.n ?? 40) * (T.quality < 0.75 ? 0.6 : 1));
  const [h0, h1] = o.h || [3, 6];
  const avoid = o.avoid || (() => false);
  const pts = kinds.map(() => []);
  let guard = 0;
  while (pts.reduce((a, p) => a + p.length, 0) < n && guard++ < n * 20) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r());
    if (avoid(x, z)) continue;
    pts[Math.floor(r() * kinds.length) % kinds.length].push([x, hf(x, z), z, lerp(h0, h1, r()), r() * TAU]);
  }
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  kinds.forEach((kind, ki) => {
    const list = pts[ki];
    if (!list.length) return;
    const tg = new THREE.CylinderGeometry(0.06, 0.1, kind === 'palm' ? 0.95 : 0.55, 5);
    tg.translate(0, kind === 'palm' ? 0.47 : 0.27, 0);
    const trunks = new THREE.InstancedMesh(tg, mat(T, o.trunk || '#4a3624'), list.length);
    const crowns = new THREE.InstancedMesh(crownGeo(T, kind), mat(T, o.color || CROWN[kind] || CROWN.round, { side: kind === 'palm' ? THREE.DoubleSide : THREE.FrontSide }), list.length);
    list.forEach(([x, y, z, h, a], i) => {
      v.set(x, y - 0.05, z); q.setFromAxisAngle(up, a); s.set(h, h, h);
      m4.compose(v, q, s);
      trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
    });
    trunks.castShadow = crowns.castShadow = true;
    g.add(trunks, crowns);
  });
  return g;
}

let frondCache = null;
function frondTex(T) {
  if (frondCache && frondCache.T === T) return frondCache.tex;
  const tex = T.canvasTexture(64, 128, (c) => {
    c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(32, 128); c.quadraticCurveTo(30, 60, 36, 4); c.stroke();
    for (let i = 0; i < 14; i++) {
      const y = 120 - i * 8, l = 26 * (1 - i / 16);
      for (const sgn of [-1, 1]) { c.beginPath(); c.ellipse(32 + sgn * l / 2, y - 3, l / 2, 3, sgn * -0.5, 0, TAU); c.fill(); }
    }
  });
  frondCache = { T, tex };
  return tex;
}

/** One fern: crossed frond planes in a rosette (alpha-tested, one shared texture). */
export function fern(T, o = {}) {
  const { THREE } = T;
  const size = o.size ?? 1, nf = o.fronds ?? 7;
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: frondTex(T), color: o.color || '#4f7a36', alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const geo = new THREE.PlaneGeometry(0.4 * size, 0.9 * size);
  geo.translate(0, 0.45 * size, 0);
  for (let i = 0; i < nf; i++) {
    const f = new THREE.Mesh(geo, m);
    f.rotation.set(0, (i / nf) * TAU, 0);
    f.rotateX(-0.55);
    g.add(f);
  }
  return g;
}

/** Instanced ferns over an area (each instance = 3 crossed fronds baked into one geometry). */
export function ferns(T, o = {}) {
  const { THREE } = T;
  const r = T.rng(o.seed || 'fx3d-ferns');
  const n = Math.round((o.n ?? 30) * (T.quality < 0.75 ? 0.6 : 1));
  const area = o.area || [-20, -20, 20, 20];
  const hf = o.hf || (() => 0);
  const [s0, s1] = o.size || [0.6, 1.4];
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.PlaneGeometry(0.4, 0.9);
    p.translate(0, 0.45, 0); p.rotateX(-0.55); p.rotateY((i / 5) * TAU);
    parts.push(p);
  }
  // merge the 5 fronds by hand (no addons)
  const pos = [], uv = [], idx = [];
  let off = 0;
  for (const p of parts) {
    pos.push(...p.attributes.position.array); uv.push(...p.attributes.uv.array);
    idx.push(...Array.from(p.index.array, (v) => v + off));
    off += p.attributes.position.count;
    p.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: frondTex(T), color: o.color || '#4f7a36', alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const im = new THREE.InstancedMesh(geo, m, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r()), sc = lerp(s0, s1, r());
    v.set(x, hf(x, z), z); q.setFromAxisAngle(up, r() * TAU); s.set(sc, sc, sc);
    m4.compose(v, q, s); im.setMatrixAt(i, m4);
  }
  return im;
}

/** Jittered low-poly rock. */
export function rock(T, o = {}) {
  const { THREE } = T;
  const r = T.rng(o.seed || 'fx3d-rock');
  const geo = new THREE.IcosahedronGeometry(o.r ?? 1, 1);
  const p = geo.attributes.position;
  // jitter shared corners identically (key by rounded position)
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let j = seen.get(k);
    if (j == null) { j = 0.75 + r() * 0.5; seen.set(k, j); }
    p.setXYZ(i, p.getX(i) * j, p.getY(i) * j * 0.7, p.getZ(i) * j);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(T, o.color || '#6a6458'));
  m.castShadow = m.receiveShadow = true;
  return m;
}
