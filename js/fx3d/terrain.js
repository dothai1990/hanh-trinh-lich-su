/**
 * js/fx3d/terrain.js — height-field ground, hills and low-poly mountain ranges (iteration-6 kit).
 *
 * Role:      build the land of a set once in init3d: a flat-shaded vertex-coloured height field
 *            (terrain, c09 pilot helper unchanged), a height function from a list of gaussian hills
 *            (hillsHF, the c09s01 recipe), a ridge of faceted cone mountains for the horizon
 *            (mountains, the _demo recipe) and a few colour ramps (groundRamp).
 * Inputs:    T (three host); pure height functions hf(x, z) -> y and colour functions
 *            col(x, z, y) -> [r,g,b] 0..1 (sRGB) or a hex string; world metres.
 * Outputs:   THREE meshes (not added to the scene unless stated) and pure functions.
 * API:       terrain(T, {w, d, nx, nz, hf, col, x=0, z=0, roughness=0.95}) -> Mesh (receiveShadow)
 *               keep nx*nz modest: 84x84 at quality 1, 56x56 below 0.75 (c09s01)
 *            terrainSurface({w, d, nx, nz, hf, x=0, z=0}) -> (px, pz) => y of the terrain MESH (seat people on it, not on hf)
 *            hillsHF(hills [[x, z, height, radius], ...], {base=0.25, noise=9, sharp=1.6, floor=0
 *                    (plain height: lift the land above a water plane), river?: {z(x) -> centre z, half, bed}}) -> hf(x, z)
 *            groundRamp({low, high, wet?, rock?, hLow=0.5, hHigh=3, wetHalf?, riverZ?}) -> col(x, z, y)
 *            mountains(T, {seed, n=14, x0=-90, dx=13, z=-45, depth=50, h=[10, 32], r=[8, 20],
 *                    color='#3a3456', snow=null|'#e8eef4', group=true}) -> Group of cones
 *                    (one shared material; snow caps add one more draw call per peak — keep n small)
 * Invariants: deterministic (T.rng(seed) / vnoise only); builders run in init3d. Camera rule: keep the
 *            camera >= ~1.5 m above hf() (AGENTS rule 37).
 * Failure:   builders throw only on a broken THREE.
 */
import { lerp, smooth, vnoise } from './util.js';

/**
 * Height-field terrain. hf(x, z) -> y; col(x, z, y) -> [r,g,b] 0..1 (linear-ish, sRGB-ish hex ok).
 * Flat shaded standard material with vertex colours.
 */
export function terrain(T, { w, d, nx, nz, hf, col, x = 0, z = 0, roughness = 0.95 }) {
  const { THREE } = T;
  const geo = new THREE.PlaneGeometry(w, d, nx, nz);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i) + x, pz = pos.getZ(i) + z;
    const y = hf(px, pz);
    pos.setY(i, y);
    const v = col(px, pz, y);
    if (typeof v === 'string') c.set(v); else c.setRGB(v[0], v[1], v[2], THREE.SRGBColorSpace);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness, metalness: 0 }));
  m.position.set(x, 0, z);
  m.receiveShadow = true;
  return m;
}

/**
 * The height of the terrain MESH at (px, pz) (what the eye sees), not of hf: the mesh is a triangle grid, so between its vertices
 * it can be up to ~0.2 m off hf on bumpy land (people seated at hf sank waist-deep, c07s02 review M9). Same options as terrain().
 * Pure; follows the PlaneGeometry triangulation (a, b, d) and (b, c, d).
 */
export function terrainSurface({ w, d, nx, nz, hf, x = 0, z = 0 }) {
  const sw = w / nx, sd = d / nz;
  return (px, pz) => {
    const u = (px - x + w / 2) / sw, v = (pz - z + d / 2) / sd;
    const ix = Math.max(0, Math.min(nx - 1, Math.floor(u))), iy = Math.max(0, Math.min(nz - 1, Math.floor(v)));
    const fu = u - ix, fv = v - iy;
    const H = (i, j) => hf(x - w / 2 + i * sw, z - d / 2 + j * sd);
    if (fu + fv <= 1) { const ha = H(ix, iy); return ha + fu * (H(ix + 1, iy) - ha) + fv * (H(ix, iy + 1) - ha); }
    const hc = H(ix + 1, iy + 1);
    return hc + (1 - fu) * (H(ix, iy + 1) - hc) + (1 - fv) * (H(ix + 1, iy) - hc);
  };
}

/** Height function from gaussian hills (+ optional river channel). Pure. */
export function hillsHF(hills, { base = 0.25, noise = 9, sharp = 1.6, floor = 0, river = null } = {}) {
  return (x, z) => {
    let y = floor + base * vnoise(x / noise, z / noise);
    for (const [hx, hz, h, r] of hills) {
      const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r);
      y += h * Math.exp(-d2 * sharp);
    }
    if (river) {
      const d = Math.abs(z - river.z(x));
      if (d < river.half) y = lerp(river.bed ?? -1.2, y, smooth(d / river.half));
    }
    return y;
  };
}

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/** Simple colour ramp: low ground -> high ground (+ wet band near a river, rock above hHigh*2). */
export function groundRamp({ low = '#4d4f26', high = '#2a4422', wet = null, rock = null, hLow = 0.5, hHigh = 3, wetHalf = 8, riverZ = null } = {}) {
  const L = rgb(low), H = rgb(high), W = wet && rgb(wet), R = rock && rgb(rock);
  return (x, z, y) => {
    if (W && riverZ && Math.abs(z - riverZ(x)) < wetHalf) return W;
    const n = 0.08 * (vnoise(x / 5, z / 5) - 0.5);
    if (R && y > hHigh * 2) return R.map((v) => v + n);
    const k = smooth((y - hLow) / (hHigh - hLow || 1));
    return [lerp(L[0], H[0], k) + n, lerp(L[1], H[1], k) + n, lerp(L[2], H[2], k) + n * 0.5];
  };
}

/** A row of faceted cone mountains (horizon). Returns a Group (add it yourself). */
export function mountains(T, { seed = 'fx3d-mtn', n = 14, x0 = -90, dx = 13, z = -45, depth = 50, h = [10, 32], r = [8, 20], color = '#3a3456', snow = null } = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const rr = T.rng(seed);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  const snowMat = snow ? new THREE.MeshStandardMaterial({ color: snow, roughness: 0.8, flatShading: true }) : null;
  for (let i = 0; i < n; i++) {
    const hh = lerp(h[0], h[1], rr()), rad = lerp(r[0], r[1], rr());
    const sides = 5 + Math.floor(rr() * 3);
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, sides), mat);
    m.position.set(x0 + i * dx + (rr() - 0.5) * 8, hh / 2 - 0.5, z - rr() * depth);
    m.rotation.y = rr() * Math.PI;
    m.castShadow = true;
    g.add(m);
    if (snowMat) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.3, hh * 0.3, sides), snowMat);
      cap.position.y = hh * 0.35 + 0.02;
      m.add(cap);
    }
  }
  return g;
}
