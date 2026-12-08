/**
 * js/fx3d/characters.js — people for 3D scenes: rigged glTF characters (CC0) and rounded procedural
 * people built in code, both posed purely from t (iteration-6 kit, sample 2026-10-16).
 *
 * Role:      replace the boxy / flat-sprite people of the 3D chapters with (A) CC0 rigged + animated
 *            glTF characters (Quaternius "Ultimate Animated Character Pack", assets/models/
 *            quaternius-uac/, LICENSE.txt there) recoloured per era, and (B) rounded procedural people
 *            (capsules, spheres, lathe kilts/robes, smooth shading, soft back-face outline, eyes) in the
 *            spirit of hero-quiz/web/chars3d.js. A missing / broken model falls back to (B).
 *            Sample status: used by scenes/_demo/c08_people.js (#/s/_democ08) only so far.
 * Inputs:    T (three host, js/core/three3d.js); model URLs relative to the app root; option objects
 *            (metres, hex colours); scene time t (seconds) for the pose setters.
 * API:       preloadCharacters({key: url}) -> Promise<{key: entry|null}>   ASYNC, call it at the TOP
 *              LEVEL of the scene module (`const M = await K.preloadCharacters({...})`): init3d is
 *              synchronous, so the models must be parsed before it runs. Loads the vendored
 *              GLTFLoader + SkeletonUtils lazily (vendor/three/addons/, never a CDN), caches per URL
 *              for the page lifetime, never rejects (a failed file -> null + console.warn).
 *              entry = {url, scene, clips: {name: AnimationClip}, height, minY}
 *            gltfCharacter(T, entry, {height=1.7, colors: {materialName: '#hex'}, hide: [materialName],
 *              shadow=true, fallback: makeRoundPerson opts}) -> Group (feet at y = 0, faces +z)
 *              userData {kind: 'gltf', mixer, actions: {name: action}, bones: {name: Bone}, model,
 *              clipNames[]}; entry null -> makeRoundPerson(T, fallback) (kind 'round').
 *              Materials are cloned per character (recolour is local); geometry is shared with the
 *              cached source (the host frees GPU buffers on unmount; a re-mount re-uploads them).
 *            makeRoundPerson(T, {height=1.7, kid=false, skin, top=null (bare torso = skin), kilt,
 *              robe=null|'#hex' (long robe to the ankles), wrap=null|'#hex' (head cloth), band,
 *              hair='#2a1a10', belt, outline=true, outlineColor='#2a1a12', shadow=true, merge=false}) -> Group
 *              (feet at y = 0, faces +z) userData {kind: 'round', J: joints, height}
 *            mergeRound(T, C, {fill}) — draw-call merge of a rounded person (~24-30 meshes -> ~10-14, same look; call
 *              it after the last material edit; makeRoundPerson({merge: true}) does it at the end)
 *            mergeStatic(T, group, {keep}) — draw-call merge of the static Mesh children of a set group (one mesh per
 *              material); keep = meshes that must stay separate
 *            attach(C, where, obj) — hold a prop: where 'handR'|'handL'|'head'|'back' (round) or a bone
 *              name / the same aliases (glTF: handR = 'Fist.R', handL = 'Fist.L', head = 'Head'). The
 *              prop takes the hand's local frame (y up the forearm for round people).
 *            poseCharacter(C, pose, t, {speed=1, phase=0, amount=1, lean=0, seat=0.45, bones}) — PURE
 *              per-frame setter for both kinds. pose: 'stand' | 'walk' | 'run' | 'wave' | 'pull' |
 *              'sit' | 'carry' | 'hoe'. glTF clips used: stand Idle, walk Walk, run Run, carry/pull
 *              Walk_Carry, sit SitDown (held at its end), wave Victory, hoe PickUp; clip time =
 *              (t * speed + phase) mod duration, set with action.time + mixer.update(0) (no clock).
 *              o.clip = an explicit clip name (glTF only) overrides the pose -> clip table.
 *              `lean` tilts the whole body forward about the feet (rad); `bones` = {boneName:
 *              [rx, ry, rz]} extra Euler offsets for glTF bones (after the clip).
 *            ROUND_POSES — the pose names makeRoundPerson understands (same list as above).
 * Invariants: deterministic: pose setters reset EVERY joint / bone they own from (pose, t) each frame
 *            (glTF: the clip is re-applied from t and last frame's `bones` offsets are undone first;
 *            never reset bones to rest yourself — three's PropertyMixer skips unchanged values), no clock, no
 *            randomness. Builders (gltfCharacter, makeRoundPerson) only in init3d; resources are
 *            tracked with T.track, never disposed here. No runtime network (local files only).
 *            Child safety: people hold tools (hoe, rope, basket), never weapons; no clip that hits
 *            (Punch, SwordSlash, Shoot, Death, RecieveHit) is mapped to a pose.
 * Failure:   preloadCharacters resolves null for a model that fails (404, parse error, no WebGL
 *            needed); gltfCharacter(T, null, ...) returns the rounded fallback; poseCharacter on an
 *            unknown pose uses 'stand'. Builders throw only on a broken THREE.
 */

const CLIP = { stand: 'Idle', walk: 'Walk', run: 'Run', carry: 'Walk_Carry', pull: 'Walk_Carry', sit: 'SitDown', wave: 'Victory', hoe: 'PickUp' };
const BONE_ALIAS = { handR: 'Fist.R', handL: 'Fist.L', head: 'Head', back: 'Torso' };
// GLTFLoader sanitises node names (PropertyBinding.sanitizeNodeName: 'Fist.R' -> 'FistR')
const san = (n) => String(n).replace(/\s/g, '_').replace(/[[\].:/]/g, '');
const boneOf = (U, n) => U.bones[n] || U.bones[san(n)] || null;
export const ROUND_POSES = ['stand', 'walk', 'run', 'wave', 'pull', 'sit', 'carry', 'hoe'];

// ---------------------------------------------------------------------------------------
// loading (async, top level of the scene module)
// ---------------------------------------------------------------------------------------
const cache = new Map();        // absolute url -> Promise<entry|null>
let addonsP = null;

function addons() {
  if (!addonsP) {
    const base = document.baseURI;
    addonsP = Promise.all([
      import(new URL('vendor/three/three.module.js', base).href),
      import(new URL('vendor/three/addons/loaders/GLTFLoader.js', base).href),
      import(new URL('vendor/three/addons/utils/SkeletonUtils.js', base).href),
    ]).then(([THREE, L, SU]) => ({ THREE, GLTFLoader: L.GLTFLoader, SU }));
    addonsP.catch(() => { addonsP = null; });
  }
  return addonsP;
}

function loadOne(url) {
  const abs = new URL(url, document.baseURI).href;
  if (!cache.has(abs)) {
    cache.set(abs, addons().then(({ THREE, GLTFLoader, SU }) => new GLTFLoader().loadAsync(abs).then((g) => {
      const scene = g.scene || g.scenes[0];
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      const clips = {};
      for (const c of g.animations || []) clips[c.name] = c;
      return { url: abs, scene, clips, height: Math.max(1e-3, box.max.y - box.min.y), minY: box.min.y, su: SU };
    })).catch((e) => { console.warn('[characters] model failed', url, e); return null; }));
  }
  return cache.get(abs);
}

/** Load + parse glTF characters once per page. Resolves {key: entry|null}; never rejects. */
export async function preloadCharacters(urls) {
  const keys = Object.keys(urls || {});
  const got = await Promise.all(keys.map((k) => loadOne(urls[k]).catch(() => null)));
  const out = {};
  keys.forEach((k, i) => { out[k] = got[i]; });
  return out;
}

// ---------------------------------------------------------------------------------------
// glTF characters
// ---------------------------------------------------------------------------------------
/** Clone a preloaded glTF character, recolour it and give it a mixer. entry null -> rounded fallback. */
export function gltfCharacter(T, entry, o = {}) {
  const SU = entry?.su;
  if (!entry || !SU) return makeRoundPerson(T, { height: o.height ?? 1.7, ...(o.fallback || {}) });
  const { THREE } = T;
  const H = o.height ?? 1.7;
  const k = H / entry.height;
  const model = SU.clone(entry.scene);
  model.scale.setScalar(k);
  model.position.y = -entry.minY * k;
  const colors = o.colors || {}, hide = new Set(o.hide || []);
  const bones = {};
  const own = new Map();
  model.traverse((n) => {
    if (n.isBone) bones[n.name] = n;
    if (!n.isMesh) return;
    n.castShadow = o.shadow !== false;
    n.receiveShadow = false;
    n.frustumCulled = false;     // skinned bounds do not follow the clip
    const list = Array.isArray(n.material) ? n.material : [n.material];
    const next = list.map((m) => {
      if (!own.has(m)) {
        const c = T.track(m.clone());
        if (colors[m.name]) c.color.set(colors[m.name]);
        if (hide.has(m.name)) c.visible = false;
        c.roughness = Math.max(c.roughness ?? 1, 0.75);
        c.metalness = 0;
        own.set(m, c);
      }
      return own.get(m);
    });
    n.material = Array.isArray(n.material) ? next : next[0];
  });
  const root = new THREE.Group();
  const tilt = new THREE.Group();       // lean about the feet
  tilt.add(model);
  root.add(tilt);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const name of Object.keys(entry.clips)) {
    const a = mixer.clipAction(entry.clips[name]);
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.enabled = false;
    a.play();
    actions[name] = a;
  }
  root.userData = { kind: 'gltf', THREE, mixer, actions, bones, model, tilt, undo: [], clipNames: Object.keys(actions), height: H,
    tmpQ: new THREE.Quaternion(), tmpE: new THREE.Euler(), tmpV: new THREE.Vector3() };
  return root;
}

function poseGltf(C, pose, t, o) {
  const U = C.userData;
  // undo last frame's bone offsets. NOT a reset to the rest pose: a PropertyMixer only writes a
  // bone when its blended value differs from the previous update (three.js change detection), so
  // the bones must hold exactly what the mixer last wrote for every frame to be reproducible.
  for (const [b, q] of U.undo) b.quaternion.copy(q);
  U.undo.length = 0;
  let name = o.clip || CLIP[pose] || 'Idle';
  if (!U.actions[name]) name = U.actions.Idle ? 'Idle' : U.clipNames[0];
  for (const n of U.clipNames) { const a = U.actions[n]; a.enabled = n === name; a.setEffectiveWeight(n === name ? 1 : 0); a.setEffectiveTimeScale(1); }
  const a = U.actions[name];
  if (a) {
    const d = a.getClip().duration || 1;
    let x;
    if (pose === 'sit' && !o.clip) x = d - 1e-3;                                   // hold the seated end frame
    else x = ((t * (o.speed ?? 1) + (o.phase || 0)) % d + d) % d;
    a.time = Math.min(x, d - 1e-4);
    U.mixer.update(0);
  }
  if (o.bones) {
    for (const [bn, e] of Object.entries(o.bones)) {
      const b = boneOf(U, bn);
      if (!b) continue;
      U.tmpE.set(e[0] || 0, e[1] || 0, e[2] || 0);
      U.tmpQ.setFromEuler(U.tmpE);
      U.undo.push([b, b.quaternion.clone()]);
      b.quaternion.multiply(U.tmpQ);
    }
  }
  U.tilt.rotation.set(o.lean || 0, 0, 0);
}

// ---------------------------------------------------------------------------------------
// rounded procedural people
// ---------------------------------------------------------------------------------------
const geoCache = new WeakMap();
function geos(T) {
  let G = geoCache.get(T);
  if (G) return G;
  const { THREE } = T;
  const tr = (g) => T.track(g);
  const lathe = (pts, seg = 20) => tr(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
  G = {
    sph: tr(new THREE.SphereGeometry(1, 20, 14)),
    eye: tr(new THREE.SphereGeometry(1, 10, 8)),
    // torso: soft barrel (waist -> chest -> shoulders), y 0..1
    torso: lathe([[0, 0], [0.82, 0.02], [0.9, 0.25], [1.0, 0.62], [0.92, 0.88], [0.55, 1.0], [0, 1.02]]),
    // short flared kilt, y 0 (hem) .. 1 (waist)
    kilt: lathe([[1.0, 0], [0.96, 0.08], [0.82, 0.55], [0.72, 1.0]]),
    // long robe to the ankles
    robe: lathe([[1.0, 0], [0.95, 0.06], [0.72, 0.6], [0.64, 1.0]]),
    // head cloth: back half of a slightly squashed dome + lappets handled by scale
    wrap: tr(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    band: tr(new THREE.TorusGeometry(1, 0.12, 8, 24)),
  };
  geoCache.set(T, G);
  return G;
}

const capCache = new WeakMap();
/** Capsule of radius r and TOTAL length len (centred), cached per (T, r, len). */
function capGeo(T, r, len) {
  let M = capCache.get(T);
  if (!M) { M = new Map(); capCache.set(T, M); }
  const key = r.toFixed(4) + ':' + len.toFixed(4);
  if (!M.has(key)) M.set(key, T.track(new T.THREE.CapsuleGeometry(r, Math.max(1e-3, len - 2 * r), 6, 14)));
  return M.get(key);
}

const matCache = new WeakMap();
function rmat(T, color, o = {}) {
  let M = matCache.get(T);
  if (!M) { M = new Map(); matCache.set(T, M); }
  const key = color + '|' + (o.line ? 'L' : '') + (o.basic ? 'B' : '');
  if (!M.has(key)) {
    const { THREE } = T;
    const m = o.line
      ? new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
      : o.basic ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, flatShading: false });
    M.set(key, T.track(m));
  }
  return M.get(key);
}

/** Rounded procedural person (feet at y = 0, faces +z). */
export function makeRoundPerson(T, o = {}) {
  const { THREE } = T;
  const G = geos(T);
  const H = o.height ?? 1.7, kid = !!o.kid;
  const skin = o.skin || '#b07a4e';
  const line = o.outline !== false;
  const lineM = rmat(T, o.outlineColor || '#2a1a12', { line: true });
  const shadow = o.shadow !== false;
  // proportions of a 1.0-tall person (kids: bigger head, shorter legs)
  const P = kid
    ? { hip: 0.44, thigh: 0.21, shin: 0.2, legR: 0.055, torso: 0.27, torR: 0.12, head: 0.135, neck: 0.022, uarm: 0.16, farm: 0.15, armR: 0.04 }
    : { hip: 0.5, thigh: 0.245, shin: 0.235, legR: 0.05, torso: 0.3, torR: 0.115, head: 0.104, neck: 0.028, uarm: 0.17, farm: 0.16, armR: 0.037 };
  const s = H;   // world scale: everything below in "fraction of height" * s
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);                 // lean about the feet + bob
  const mesh = (geo, m, parent, x, y, z, sx, sy, sz, outline = false) => {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z); me.scale.set(sx, sy, sz);
    me.castShadow = shadow;
    parent.add(me);
    if (outline && line) {
      const ol = new THREE.Mesh(geo, lineM);
      ol.position.copy(me.position); ol.scale.set(sx * 1.07 + 0.006 * s, sy * 1.04 + 0.006 * s, sz * 1.07 + 0.006 * s);
      parent.add(ol);
    }
    return me;
  };
  const piv = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const skinM = rmat(T, skin), topM = rmat(T, o.top || skin), kiltM = rmat(T, o.kilt || '#efe6d0');
  // capsule between pivot (0,0,0) and (0,-len,0) of radius r
  const limb = (parent, len, r, m) => mesh(capGeo(T, r, len), m, parent, 0, -len / 2, 0, 1, 1, 1);
  // ---- hips + legs
  const hips = piv(body, 0, P.hip * s, 0);
  const legs = [];
  for (const sx of [-1, 1]) {
    const hp = piv(hips, sx * P.torR * 0.55 * s, 0, 0);
    limb(hp, P.thigh * s, P.legR * s, skinM);
    const kn = piv(hp, 0, -P.thigh * s, 0);
    limb(kn, P.shin * s, P.legR * 0.9 * s, skinM);
    const ft = mesh(G.sph, rmat(T, o.sandal || '#6a4a2a'), kn, 0, -P.shin * s - P.legR * 0.2 * s, P.legR * 0.9 * s, P.legR * 1.1 * s, P.legR * 0.55 * s, P.legR * 2.0 * s);
    legs.push({ hip: hp, knee: kn, foot: ft });
  }
  // ---- torso (pivot at the waist so it can bend)
  const waist = piv(hips, 0, 0, 0);
  mesh(G.torso, topM, waist, 0, -0.02 * s, 0, P.torR * 1.25 * s, P.torso * s, P.torR * 0.95 * s, true);
  if (o.robe) {
    mesh(G.robe, rmat(T, o.robe), hips, 0, -P.hip * s + 0.03 * s, 0, P.torR * 1.9 * s, P.hip * s + 0.03 * s, P.torR * 1.55 * s, true);
  } else if (o.kilt !== null) {
    const kl = P.thigh * 0.85;
    mesh(G.kilt, kiltM, hips, 0, -kl * s, 0, P.torR * 1.55 * s, kl * s + 0.03 * s, P.torR * 1.3 * s, true);
  }
  if (o.belt) mesh(G.band, rmat(T, o.belt), waist, 0, 0.015 * s, 0, P.torR * 1.13 * s, P.torR * 0.9 * s, P.torR * 1.13 * s).rotation.x = Math.PI / 2;
  // ---- neck + head
  const neckY = P.torso * s;
  mesh(capGeo(T, P.armR * 1.15 * s, (P.neck + 0.04) * s), skinM, waist, 0, neckY + P.neck * 0.5 * s, 0, 1, 1, 1);
  const head = piv(waist, 0, neckY + (P.neck + P.head * 0.95) * s, 0);
  const hr = P.head * s;
  mesh(G.sph, skinM, head, 0, 0, 0, hr * 0.95, hr, hr * 0.97, true);
  const eyeM = rmat(T, '#1d140e', { basic: true });
  for (const sx of [-1, 1]) {
    mesh(G.eye, eyeM, head, sx * hr * 0.36, hr * 0.08, hr * 0.86, hr * 0.12, hr * 0.16, hr * 0.08);
    mesh(G.eye, rmat(T, '#ffffff', { basic: true }), head, sx * hr * 0.36 + hr * 0.04, hr * 0.14, hr * 0.92, hr * 0.04, hr * 0.05, hr * 0.03);
  }
  mesh(G.sph, rmat(T, '#d98a6a'), head, 0, -hr * 0.12, hr * 0.92, hr * 0.12, hr * 0.1, hr * 0.1);    // nose
  if (o.wrap) {
    const wm = rmat(T, o.wrap);
    mesh(G.wrap, wm, head, 0, hr * 0.08, -hr * 0.04, hr * 1.1, hr * 1.12, hr * 1.12);
    mesh(G.sph, wm, head, 0, -hr * 0.55, -hr * 0.45, hr * 1.0, hr * 0.85, hr * 0.55);              // cloth falling at the back
    if (o.band) mesh(G.band, rmat(T, o.band), head, 0, hr * 0.32, -hr * 0.02, hr * 1.06, hr * 1.06, hr * 1.06).rotation.x = Math.PI / 2 - 0.18;
  } else {
    mesh(G.wrap, rmat(T, o.hair || '#2a1a10'), head, 0, hr * 0.06, -hr * 0.06, hr * 1.04, hr * 1.06, hr * 1.04);
    if (kid) mesh(G.sph, rmat(T, o.hair || '#2a1a10'), head, hr * 0.85, -hr * 0.2, -hr * 0.1, hr * 0.22, hr * 0.5, hr * 0.22);   // side-lock
  }
  // ---- arms (pivot at the shoulder)
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = piv(waist, sx * P.torR * 1.25 * s, (P.torso - 0.035) * s, 0);
    mesh(G.sph, topM, sh, 0, 0, 0, P.armR * 1.35 * s, P.armR * 1.35 * s, P.armR * 1.35 * s);
    limb(sh, P.uarm * s, P.armR * s, o.sleeves ? topM : skinM);
    const el = piv(sh, 0, -P.uarm * s, 0);
    limb(el, P.farm * s, P.armR * 0.88 * s, skinM);
    const hand = piv(el, 0, -P.farm * s, 0);
    mesh(G.sph, skinM, hand, 0, -P.armR * 0.3 * s, 0, P.armR * 1.15 * s, P.armR * 1.3 * s, P.armR * 1.0 * s);
    arms.push({ sh, el, hand });
  }
  root.userData = { kind: 'round', height: H, J: { body, hips, waist, head, legs, arms, P, s } };
  return o.merge ? mergeRound(T, root, { fill: o.fill }) : root;
}

// ---------------------------------------------------------------------------------------
// draw-call merge for rounded people
// ---------------------------------------------------------------------------------------
const mergeMatCache = new WeakMap();
/** Shared lit material that takes its colour from vertex colours; `fill` > 0 adds fill * vertex colour as self-light. */
function vertexMat(T, fill) {
  let M = mergeMatCache.get(T);
  if (!M) { M = new Map(); mergeMatCache.set(T, M); }
  const key = fill || 0;
  if (!M.has(key)) {
    const m = new T.THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0, vertexColors: true });
    m.userData.pFill = true;
    if (key > 0) {
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * ' + key.toFixed(3) + ';'); };
      m.customProgramCacheKey = () => 'rmFill' + key;
    }
    M.set(key, T.track(m));
  }
  return M.get(key);
}

/** Merge `items` [{mesh, matrix}] (same target joint) into one Mesh; colour = vertex colours when `colored`. */
function mergeItems(T, items, material, colored) {
  const { THREE } = T;
  let nv = 0, ni = 0;
  for (const it of items) { nv += it.mesh.geometry.attributes.position.count; ni += it.mesh.geometry.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = colored ? new Float32Array(nv * 3) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0, cast = false;
  for (const { mesh, matrix } of items) {
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    nm.getNormalMatrix(matrix);
    const c = mesh.material.color;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(matrix);
      pos.set([v.x, v.y, v.z], (vo + i) * 3);
      if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); }
      if (U) uv.set([U.getX(i), U.getY(i)], (vo + i) * 2);
      if (col) col.set([c.r, c.g, c.b], (vo + i) * 3);
    }
    for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    vo += P.count; io += g.index.count;
    cast = cast || mesh.castShadow;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  T.track(geo);
  const me = new THREE.Mesh(geo, material);
  me.castShadow = cast;
  me.receiveShadow = items.some((it) => it.mesh.receiveShadow);
  return me;
}

/**
 * Draw-call merge of STATIC scenery: the direct Mesh children of `group` that share a material (and shadow flags) become one mesh
 * each (a set of 70 boxes of 25 colours -> 25 draw calls). Never moves anything: the merged mesh sits at the group's origin with
 * the original local transforms baked in. Skipped: meshes in o.keep (anything a render3d moves, fades or swaps), instanced,
 * skinned, non-indexed, material arrays, invisible. Call once at the end of a set's builder. Returns the number of meshes saved.
 */
export function mergeStatic(T, group, o = {}) {
  const keep = new Set(o.keep || []);
  const groups = new Map();
  for (const ch of group.children) {
    if (!ch.isMesh || ch.isInstancedMesh || ch.isSkinnedMesh || !ch.visible || keep.has(ch) || ch.userData.keep
      || Array.isArray(ch.material) || !ch.geometry.index || !ch.geometry.attributes.position) continue;
    ch.updateMatrix();
    const key = ch.material.uuid + (ch.castShadow ? 'c' : '') + (ch.receiveShadow ? 'r' : '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ mesh: ch, matrix: ch.matrix.clone() });
  }
  let saved = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const me = mergeItems(T, list, list[0].mesh.material, false);
    for (const it of list) group.remove(it.mesh);
    group.add(me);
    saved += list.length - 1;
  }
  return saved;
}

/**
 * Draw-call merge of a rounded person (AGENTS rule 43 budget; ~24-30 meshes -> ~10-14): inside every joint group
 * (hips, waist, head, hip, knee, shoulder, elbow; the hand sphere joins the elbow mesh) the plain unlit-or-matte meshes are baked
 * into ONE vertex-coloured mesh, back-face outlines into one more per outline material, other materials (metal, flat shaded,
 * textured, transparent) into one per material. The joint hierarchy and every pose stay as they are. Call it AFTER the last
 * material change (dress, caps): later colour edits of a merged person no longer reach the meshes. Skipped meshes: invisible,
 * instanced, skinned, non-indexed, material arrays, or `userData.keep`. o.fill = self-light factor (c07 look). Returns C.
 */
export function mergeRound(T, C, o = {}) {
  const U = C.userData;
  if (U.kind !== 'round' || U.merged) return C;
  const J = U.J, fill = o.fill || 0;
  const targets = [[J.hips, null], [J.waist, null], [J.head, null]];
  for (const L of J.legs) targets.push([L.hip, null], [L.knee, null]);
  for (const R of J.arms) targets.push([R.sh, null], [R.el, null], [R.el, R.hand]);
  const batches = new Map();    // joint -> items
  for (const [joint, via] of targets) {
    const src = via || joint;
    src.updateMatrix();
    const kids = src.children.filter((ch) => ch.isMesh && !ch.isInstancedMesh && !ch.isSkinnedMesh && ch.visible && !ch.userData.keep
      && !Array.isArray(ch.material) && ch.geometry.index && ch.geometry.attributes.position);
    if (!kids.length) continue;
    if (!batches.has(joint)) batches.set(joint, []);
    for (const mesh of kids) {
      mesh.updateMatrix();
      batches.get(joint).push({ mesh, matrix: via ? via.matrix.clone().multiply(mesh.matrix) : mesh.matrix.clone() });
    }
  }
  const lit = (m) => (m.isMeshStandardMaterial && !m.flatShading && !m.metalness && !m.map && !m.envMap && !m.transparent && !m.emissiveMap && m.side === 0)
    || (m.isMeshBasicMaterial && !m.map && !m.transparent && m.side === 0);
  for (const [joint, items] of batches) {
    const groups = new Map();
    for (const it of items) {
      const m = it.mesh.material;
      const key = lit(m) ? 'lit' : m.uuid;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    }
    for (const [key, list] of groups) {
      const me = key === 'lit' ? mergeItems(T, list, vertexMat(T, fill), true) : mergeItems(T, list, list[0].mesh.material, false);
      for (const it of list) it.mesh.parent.remove(it.mesh);
      joint.add(me);
    }
  }
  U.merged = true;
  return C;
}

const sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;

function poseRound(C, pose, t, o) {
  const J = C.userData.J, P = J.P, s = J.s;
  const A = o.amount ?? 1;
  const ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
  // reset every joint
  J.body.position.set(0, 0, 0); J.body.rotation.set(o.lean || 0, 0, 0);
  J.hips.position.set(0, P.hip * s, 0); J.hips.rotation.set(0, 0, 0);
  J.waist.rotation.set(0, 0, 0); J.head.rotation.set(0, 0, 0);
  for (const L of J.legs) { L.hip.rotation.set(0, 0, 0); L.knee.rotation.set(0, 0, 0); }
  for (const R of J.arms) { R.sh.rotation.set(0, 0, 0); R.el.rotation.set(0, 0, 0); R.hand.rotation.set(0, 0, 0); }
  const [aL, aR] = J.arms, [lL, lR] = J.legs;
  // helpers: fwd(angle) swings a limb forward (+z); out(angle) lifts it sideways
  const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
  const legSet = (L, fwd, knee) => { L.hip.rotation.set(-fwd, 0, 0); L.knee.rotation.set(Math.max(0, knee), 0, 0); };
  const breath = 0.012 * sin(t * 1.7 + (o.phase || 0));
  switch (pose) {
    case 'walk': case 'carry': case 'pull': case 'run': {
      const run = pose === 'run', pull = pose === 'pull';
      const st = (run ? 0.75 : pull ? 0.42 : 0.45) * A, w = sin(ph);
      legSet(lL, w * st, (run ? 1.3 : 0.55) * Math.max(0, -cos(ph)) * A + (pull ? 0.25 : 0));
      legSet(lR, -w * st, (run ? 1.3 : 0.55) * Math.max(0, cos(ph)) * A + (pull ? 0.25 : 0));
      const bob = Math.abs(cos(ph)) * (run ? 0.045 : 0.018) * s;
      J.hips.position.y = P.hip * s - (pull ? 0.03 * s : 0) - (run ? 0.02 * s : 0) + bob;
      J.waist.rotation.y = w * 0.12 * A;
      J.waist.rotation.x = run ? 0.18 : pull ? 0.32 : 0.03;
      J.head.rotation.x = pull ? -0.28 : run ? -0.12 : 0;
      if (pose === 'carry') {          // basket on the head held with both hands
        armSet(aL, 2.75, 0.28, 0.9, -1); armSet(aR, 2.75, 0.28, 0.9, 1);
      } else if (pull) {               // both hands forward on the rope, shoulders reaching
        armSet(aL, 1.15 + 0.08 * w, 0.12, 0.35, -1); armSet(aR, 1.15 - 0.08 * w, 0.12, 0.35, 1);
      } else {
        const as = (run ? 0.9 : 0.42) * A;
        armSet(aL, -w * as, 0.08, run ? 1.4 : 0.25, -1); armSet(aR, w * as, 0.08, run ? 1.4 : 0.25, 1);
      }
      break;
    }
    case 'wave': {
      J.waist.rotation.x = breath;
      armSet(aL, 0.05, 0.08, 0.15, -1);
      J.arms[1].sh.rotation.set(-0.2, 0, 2.5);
      J.arms[1].el.rotation.set(0, 0, 0.55 + 0.45 * sin(t * 7));
      J.head.rotation.z = 0.08 * sin(t * 3.5);
      break;
    }
    case 'sit': {
      // seat height o.seat (m above the feet): hips drop so the thighs rest on it
      J.hips.position.y = (o.seat ?? 0.26 * s) + P.legR * s;
      legSet(lL, 1.5, 1.5); legSet(lR, 1.45, 1.45);
      J.waist.rotation.x = 0.06 + breath;
      armSet(aL, 0.7, 0.05, 0.6, -1); armSet(aR, 0.75, 0.05, 0.7, 1);
      break;
    }
    case 'hoe': {
      // raise the hoe over the shoulder (0..0.55 of the cycle), strike the soil (0.55..0.7), pull
      const c = ((t * (o.speed ?? 1) + (o.phase || 0)) % 1 + 1) % 1;
      const up = c < 0.55 ? Math.sin((c / 0.55) * Math.PI / 2) : c < 0.7 ? 1 - (c - 0.55) / 0.15 : 0;
      const bend = 0.12 + 0.38 * (1 - up);
      J.waist.rotation.x = bend;
      J.head.rotation.x = -bend * 0.5;
      legSet(lL, 0.3, 0.25); legSet(lR, -0.2, 0.2);
      J.hips.position.y = P.hip * s - 0.025 * s;
      const sh = 0.5 + 2.0 * up;
      armSet(aL, sh, 0.12, 0.5 - 0.3 * up, -1);
      armSet(aR, sh - 0.15, 0.12, 0.55 - 0.3 * up, 1);
      break;
    }
    default: {   // stand
      J.waist.rotation.x = breath;
      J.head.rotation.y = 0.12 * sin(t * 0.6 + (o.phase || 0));
      armSet(aL, 0.05, 0.1, 0.12, -1); armSet(aR, 0.05, 0.1, 0.12, 1);
    }
  }
}

// ---------------------------------------------------------------------------------------
// shared API
// ---------------------------------------------------------------------------------------
/** Hold a prop on a hand/head/back (round) or a bone (glTF). */
export function attach(C, where, obj) {
  const U = C.userData;
  if (U.kind === 'round') {
    const J = U.J;
    const target = where === 'handL' ? J.arms[0].hand : where === 'head' ? J.head : where === 'back' ? J.waist : J.arms[1].hand;
    target.add(obj);
    return obj;
  }
  const b = boneOf(U, BONE_ALIAS[where] || where);
  if (!b) throw new Error(`characters.attach: no bone '${where}'`);
  // Measured in the bind pose with the root unscaled: (1) undo the bone's world scale so props keep
  // metre units; (2) for a hand, turn the prop so its local -y runs along the forearm (elbow -> fist)
  // and its +z points to the character's front, i.e. the same hand frame as a rounded person.
  const THREE = U.THREE;
  C.updateMatrixWorld(true);
  const k = b.getWorldScale(U.tmpV).x || 1;
  obj.scale.multiplyScalar(1 / k);
  if ((where === 'handR' || where === 'handL') && b.parent) {
    const hand = b.getWorldPosition(new THREE.Vector3()), elbow = b.parent.getWorldPosition(new THREE.Vector3());
    const y = elbow.sub(hand).normalize();                      // prop +y points back to the elbow
    const z = new THREE.Vector3(0, 0, 1).addScaledVector(y, -y.z).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const qWorld = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const qBone = b.getWorldQuaternion(new THREE.Quaternion());
    obj.quaternion.copy(qBone.invert().multiply(qWorld).multiply(obj.quaternion));
  }
  b.add(obj);
  return obj;
}

/** Pure per-frame pose setter for both kinds of character. */
export function poseCharacter(C, pose, t, o = {}) {
  const p = ROUND_POSES.includes(pose) ? pose : 'stand';
  if (C.userData.kind === 'gltf') poseGltf(C, p, t, o);
  else poseRound(C, p, t, o);
}
