/**
 * js/core/three3d.js — three.js host for 3D scenes (iteration 5, `mode: '3d'`).
 *
 * Role:      give a scene module that declares `mode: '3d'` a WebGL world under the normal
 *            2D canvas, keep it sized/quality-capped like the 2D stage, render it purely from
 *            (b, t), and free every GPU resource on unmount. Also draws the friendly 2D frame
 *            shown when WebGL is not available (drawNo3d).
 * 3D scene contract (in addition to the normal scene contract, AGENTS rule 3):
 *            export default { id, mode: '3d', beats[], images?, init?(S, g),
 *              init3d(T, S),            // build meshes, materials, lights ONCE (may write S)
 *              render3d(T, b, t, S),    // pure function of (b, t): set transforms, camera,
 *                                       // light and material params; no Math.random/Date,
 *                                       // never create/dispose objects here
 *              render(g, b, t, S) }     // 2D overlay on top (labels, era plate, fact cards,
 *                                       // particles); the 2D canvas starts TRANSPARENT for a
 *                                       // 3D frame, so do not paint a full-screen background
 *            T = { THREE, scene, camera, renderer, W: 1920, H: 1080, rng, quality,
 *                  qualityLevel, time,             // time = scene time like g.time
 *                  canvasTexture(w, h, draw(ctx, canvas)) -> THREE.CanvasTexture (sRGB, tracked),
 *                  glow(color, size, opacity=1) -> additive THREE.Sprite (soft glow, tracked),
 *                  project(v) -> {x, y, z, visible} logical 1920×1080 px of a Vector3,
 *                                {x,y,z} or Object3D (world position) for 2D labels,
 *                  track(obj) -> obj (dispose it on unmount: geometry/material/texture) }
 *            The 2D render receives the same T as g.three (null on 2D scenes, recap beats and
 *            the no-WebGL fallback), e.g. `const p = g.three?.project(S.drum)`.
 *            Defaults set by the host: PerspectiveCamera(45°, 16/9, 0.1, 2000) at the origin,
 *            black background, renderer.outputColorSpace sRGB, ACESFilmic tone mapping,
 *            PCF soft shadows (off on 'low'); the scene may change any of them in init3d.
 * Inputs:    createThree(bundle, {canvas?, width, height, level}) -> Promise<host>
 *              canvas  existing <canvas> (on-screen layer) or none (offscreen: check mode,
 *                      chapter thumbnails); width/height = backing pixels (16:9);
 *              level   js/core/quality.js level: antialias only above 'low' (fixed at
 *                      creation), shadows off on 'low', backing size from the caller.
 * Outputs:   host { ok, reason, error, T, canvas,
 *                   render(b, t, time)   render3d + renderer.render (throws render errors),
 *                   resize(w, h)         backing size (pixel ratio stays 1: the caller caps it),
 *                   applyQuality(level)  shadows on/off, T.quality,
 *                   dispose() }          geometries, materials, textures, render lists,
 *                                        renderer + forced context loss; idempotent.
 *            reason: null | 'nowebgl' | 'import' | 'init' | 'lost'.
 *            is3d(bundle), drawNo3d(g, bundle, host) (2D fallback frame, never throws).
 * Invariants: three.js is imported lazily (vendor/three/three.module.js, r180, no CDN) so 2D
 *            chapters never load it. preserveDrawingBuffer is on so stills, headless
 *            screenshots and drawImage() captures (recap cards, check digests) see the frame.
 *            Determinism: the host itself adds no time or randomness; same (b, t) -> same
 *            pixels as long as render3d sets every animated property from (b, t).
 * Failure:   no WebGL / three import failure / init3d exception -> host.ok = false with
 *            reason + error (never throws); stage.drawFrame then draws drawNo3d. A lost
 *            context flips ok off (reason 'lost') until the browser restores it.
 */
import { rng } from './rng.js';
import { makeCanvas, glowSprite } from './canvas.js';
import { currentLevel } from './quality.js';
import { font } from '../fx/text.js';

export const is3d = (bundle) => bundle?.mod?.mode === '3d';

let threeP = null;
/** Lazy, cached import of the vendored three.js module. */
export function loadThree() {
  if (!threeP) {
    threeP = import(new URL('vendor/three/three.module.js', document.baseURI).href);
    threeP.catch(() => { threeP = null; });
  }
  return threeP;
}

const failed = (reason, error) => ({
  ok: false, reason, error: String(error || reason), T: null, canvas: null,
  render() {}, resize() {}, applyQuality() {}, dispose() {},
});

function disposeMaterial(m, seen) {
  if (!m || seen.has(m)) return;
  seen.add(m);
  for (const v of Object.values(m)) if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); }
  m.dispose();
}

export async function createThree(bundle, { canvas = null, width = 960, height = 540, level = currentLevel() } = {}) {
  let THREE;
  try { THREE = await loadThree(); } catch (e) { return failed('import', `three.js: ${e.message || e}`); }
  const cv = canvas || makeCanvas(width, height);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: cv, antialias: level.name !== 'low', alpha: false,
      preserveDrawingBuffer: true, powerPreference: 'default',
    });
  } catch (e) {
    return failed('nowebgl', `WebGL: ${e.message || e}`);
  }
  renderer.setPixelRatio(1);
  renderer.setSize(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)), false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.enabled = level.name !== 'low';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 2000);
  const tracked = new Set();
  const glowTex = new Map();
  const tmp = new THREE.Vector3();

  const T = {
    THREE, scene, camera, renderer, W: 1920, H: 1080, rng,
    quality: level.q, qualityLevel: level, time: 0,
    track(obj) { if (obj) tracked.add(obj); return obj; },
    canvasTexture(w, h, draw) {
      const c = makeCanvas(w, h);
      draw(c.getContext('2d'), c);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      tracked.add(tex);
      return tex;
    },
    glow(color = '#ffffff', size = 1, opacity = 1) {
      let tex = glowTex.get(color);
      if (!tex) {
        tex = new THREE.CanvasTexture(glowSprite(color));
        tex.colorSpace = THREE.SRGBColorSpace;
        glowTex.set(color, tex);
        tracked.add(tex);
      }
      const mat = new THREE.SpriteMaterial({
        map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false,
      });
      const s = new THREE.Sprite(mat);
      s.scale.set(size, size, 1);
      tracked.add(mat);
      return s;
    },
    project(v) {
      if (!v) return { x: 0, y: 0, z: 1, visible: false };
      if (v.isObject3D) v.getWorldPosition(tmp); else tmp.set(v.x || 0, v.y || 0, v.z || 0);
      camera.updateMatrixWorld();
      tmp.project(camera);
      return { x: (tmp.x + 1) * 960, y: (1 - tmp.y) * 540, z: tmp.z, visible: tmp.z > -1 && tmp.z < 1 };
    },
  };

  const host = {
    ok: true, reason: null, error: null, T, canvas: cv, disposed: false,
    render(b, t, time = t) {
      if (!host.ok) return;
      T.time = time;
      if (typeof bundle.mod.render3d === 'function') bundle.mod.render3d(T, b, t, bundle.S);
      renderer.render(scene, camera);
    },
    resize(w, h) {
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      if (cv.width !== w || cv.height !== h) renderer.setSize(w, h, false);
    },
    applyQuality(L) {
      T.quality = L.q; T.qualityLevel = L;
      const sh = L.name !== 'low';
      if (renderer.shadowMap.enabled !== sh) {
        renderer.shadowMap.enabled = sh;
        scene.traverse((o) => {
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          ms.forEach((m) => { m.needsUpdate = true; });
        });
      }
    },
    dispose() {
      if (host.disposed) return;
      host.disposed = true;
      host.ok = false;
      cv.removeEventListener('webglcontextlost', onLost);
      cv.removeEventListener('webglcontextrestored', onRestored);
      const seen = new Set();
      try {
        scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          ms.forEach((m) => disposeMaterial(m, seen));
          if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
        });
        if (scene.background?.isTexture) scene.background.dispose();
        for (const x of tracked) {
          if (seen.has(x)) continue;
          if (x.isMaterial) disposeMaterial(x, seen);
          else if (typeof x.dispose === 'function') x.dispose();
        }
        tracked.clear();
        glowTex.clear();
        renderer.renderLists.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      } catch (e) {
        console.warn('[three3d] dispose', e);
      }
    },
  };
  const onLost = (e) => { e.preventDefault(); if (!host.disposed) { host.ok = false; host.reason = 'lost'; host.error = 'WebGL context lost'; } };
  const onRestored = () => { if (!host.disposed) { host.ok = true; host.reason = null; host.error = null; } };
  cv.addEventListener('webglcontextlost', onLost);
  cv.addEventListener('webglcontextrestored', onRestored);

  try {
    if (typeof bundle.mod.init3d === 'function') bundle.mod.init3d(T, bundle.S);
  } catch (e) {
    host.dispose();
    host.reason = 'init';
    host.error = `init3d: ${e.message || e}`;
    console.error(`[three3d] ${bundle.id}`, e);
  }
  return host;
}

/** Friendly 2D frame for a 3D scene that cannot render (no WebGL, lost context, init error). */
export function drawNo3d(g, bundle, host) {
  const { ctx } = g;
  const bg = ctx.createRadialGradient(960, 480, 60, 960, 540, 1100);
  bg.addColorStop(0, '#2a2140');
  bg.addColorStop(0.55, '#110f22');
  bg.addColorStop(1, '#05060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1920, 1080);
  g.fx.glow(960, 330, 220 + 20 * g.wave(g.time, 0.25), '#ffb347', 0.35);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffe0a8';
  ctx.font = font(92, 800);
  ctx.fillText('🎬', 960, 330);
  ctx.font = font(54, 800);
  ctx.fillText(bundle.title || 'Cảnh 3D', 960, 470);
  ctx.fillStyle = '#e8ecff';
  ctx.font = font(36, 600);
  const lost = host && host.reason === 'lost';
  ctx.fillText(lost ? 'Hình 3D đang được vẽ lại, em chờ một chút nhé!' : 'Máy này chưa vẽ được hình 3D.', 960, 570);
  ctx.fillStyle = '#aeb6d8';
  ctx.font = font(30, 500);
  ctx.fillText('Em vẫn nghe kể chuyện và bấm Tiếp ▶ được nhé!', 960, 640);
  ctx.restore();
}
