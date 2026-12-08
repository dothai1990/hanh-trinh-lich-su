/**
 * js/fx3d/index.js — the shared three.js kit for 3D scenes (iteration 6, 2026-10-15), one import.
 *
 * Role:      re-export every module of js/fx3d so a scene writes ONE import:
 *              import * as K from '../../js/fx3d/index.js';
 *            The kit was promoted from the c09 pilot helpers (scenes/c09/_lib.js) and extended for
 *            chapters 6, 7, 10, 11 (design docs/superpowers/specs/2026-10-15-iter6-threejs-c06-c07-
 *            c10-c11-design.md, MAINTAINERS §10). Unlike chapter _lib.js files, js/fx3d IS meant to
 *            be imported by every 3D chapter (do not copy it); chapter-only helpers stay in the
 *            chapter's own _lib.js.
 * Modules:   util.js     maths, easing, stop-motion step, vnoise, colour/palette mixing
 *            camera.js   camAt keyframes, setCam, orbit/dolly/flyover rigs, rigAt cuts
 *            sky.js      sky dome, PRESETS (night, dawn, golden, day, dusk, underwater, ice-age, space,
 *                        museum, mist), atmosphere() light rig + applyAtmosphere() per frame, stars
 *            terrain.js  height-field terrain, hillsHF, groundRamp, mountains
 *            water.js    tide plane (waterPlane/setWater), levelAt, wave surface, caustics
 *            figures.js  silhouette people (drawPerson, POSES, personSprite), sprites, frames, puffs,
 *                        shadowBlob, faceCamera
 *            cutout.js   photo cut-out creatures/people with tail/head/walk/bob/flap (poseCutout)
 *            photo.js    framed 3D photo card / photo billboard from an asset id (+ meta)
 *            bind.js     bindImages(S, g) — REQUIRED in init(S, g) when photo/cut-out objects exist
 *            props.js    roofs, houses, castle, boats, ships, trees/forest, ferns, rocks, stakes,
 *                        pennants, warmEnv, shared materials
 *            labels.js   2D overlay: chip, pin, pinXY, photoCard, dip, motes
 *            dispose.js  trackTree/trackAll for off-scene resources
 *            characters.js people: CC0 glTF characters (preloadCharacters at module top level,
 *                        gltfCharacter) + rounded procedural people (makeRoundPerson), one pure
 *                        poseCharacter(C, pose, t) for both (sample 2026-10-16, scenes/_demo/c08_people.js)
 * Scene skeleton (see scenes/_demo/s02.js for a live example of every piece):
 *            init3d(T, S) { S.A = K.atmosphere(T, {preset: 'golden'}); ...build, keep handles on S }
 *            init(S, g)   { K.bindImages(S, g); }
 *            render3d(T, b, t, S) { K.setCam(T, camFor(b, t), T.time, 0.2);
 *                                   K.applyAtmosphere(T, S.A, palFor(b, t), {anchor}); ...set state }
 *            render(g, b, t, S)   { K.pin(g, 'nhãn', {x, y, z}, 120, {alpha: K.win(t, 1, 30)}); }
 * Invariants: pure per-frame setters, builders only in init3d/init, no randomness except T.rng,
 *            no runtime network. Budget: ~<= 150 draw calls, honour T.quality.
 * Failure:   see each module.
 */
export * from './util.js';
export * from './camera.js';
export * from './sky.js';
export * from './terrain.js';
export * from './water.js';
export * from './figures.js';
export * from './cutout.js';
export * from './photo.js';
export * from './bind.js';
export * from './props.js';
export * from './labels.js';
export * from './dispose.js';
export * from './characters.js';
