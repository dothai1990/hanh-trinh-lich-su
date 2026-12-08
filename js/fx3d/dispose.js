/**
 * js/fx3d/dispose.js — GPU-resource bookkeeping helpers for 3D scenes (iteration-6 kit).
 *
 * Role:      the host (js/core/three3d.js) disposes, on unmount, every geometry/material/texture
 *            reachable from T.scene plus everything passed to T.track(). Objects that are NOT in the
 *            scene graph at unmount — templates kept only on S, geometries swapped in and out of a
 *            mesh (pennant frames), meshes removed from the scene, render targets — must be tracked.
 *            These helpers do that in one call. Scenes never call .dispose() themselves (AGENTS
 *            rule 35; tests/test_engine_3d.py greps render3d for it).
 * Inputs:    T (three host); any Object3D / geometry / material / texture / render target.
 * Outputs:   the same object (chainable).
 * API:       trackTree(T, obj)  T.track every geometry, material and material texture in obj's subtree
 *            trackAll(T, ...xs) T.track each argument (geometries, materials, textures, targets)
 *            Policy: everything in T.scene at unmount is freed automatically; use trackTree for
 *            off-scene templates (e.g. a ship cloned per instance: track the template once).
 * Invariants: idempotent (T.track uses a Set; three's dispose is safe to repeat); call in init3d only.
 * Failure:   none (null/undefined arguments are ignored).
 */

/** Track every geometry/material/texture below obj for disposal on unmount. */
export function trackTree(T, obj) {
  if (!obj) return obj;
  obj.traverse((o) => {
    if (o.geometry) T.track(o.geometry);
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      T.track(m);
      for (const v of Object.values(m)) if (v && v.isTexture) T.track(v);
    }
  });
  return obj;
}

/** Track several resources at once. */
export function trackAll(T, ...xs) {
  for (const x of xs) if (x) T.track(x);
  return xs[0];
}
