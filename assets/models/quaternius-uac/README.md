# Quaternius "Ultimate Animated Character Pack": 4 characters (CC0)

- **Author:** Quaternius (https://quaternius.com, https://www.patreon.com/quaternius)
- **Pack:** Ultimate Animated Character Pack (November 2019). Official page:
  https://quaternius.com/packs/ultimatedanimatedcharacter.html. The page's licence badge links to
  https://creativecommons.org/publicdomain/zero/1.0/ (page source checked 2026-10-16 in the official
  repository https://github.com/Quaternius/quaternius.github.io, `packs/ultimatedanimatedcharacter.html`).
- **Licence:** CC0 1.0 Universal (public domain). The pack's own `LICENSE.txt` is copied unchanged
  next to this file. No attribution is required; we credit the author anyway.
- **Where these files came from:** quaternius.com hosts the pack as a Google Drive folder, which the
  build machine could not reach (HTTP 503). The `.glb` files are byte copies from a public GitHub
  mirror that converted the pack's original `.gltf` files (base64 buffers) to `.glb` without changing
  them. The mirror also ships the pack's LICENSE.txt:
  `https://raw.githubusercontent.com/wellmota/tutory-personagens/318fec68a4940dc4f88b1def6f5056dcffa14ca4/quaternius-uac/<File>.glb`
  (repository https://github.com/wellmota/tutory-personagens, commit `318fec68`, downloaded 2026-10-16).

| File | Size | sha256 | Used as (scenes/_demo/c08_people.js) |
|---|---|---|---|
| Kimono_Male.glb | 1,028,492 | 950ccb96ff21ea76473947985faa2b17f3e184ea7505f949e60956c26bb7520b | farmer (robe -> linen, band -> ochre) |
| Worker_Male.glb | 1,030,460 | 1fa6571d558ef8bd1502ccc59c9949876e85f99744662827cdb6d1d870155498 | 2 workers (hat hidden, shirt/pants -> linen) |
| Casual_Male.glb | 1,238,360 | 16dadd7ea6f39c8f6d2c8cd60c7c12b585d689afc1e653c893803c0da84bdd8a | 2 workers (shirt/pants -> linen) |
| Casual2_Female.glb | 1,252,424 | 7c04975db0ab9820f5bf547503e164cf4b5eeb674d962e26896f363b4e55ecc2 | child (scaled to 1.12 m, bare legs) |

Each file is one skinned mesh (one skin, 23 joints; bone names such as `Fist.R` load as `FistR`),
with flat-colour materials and no textures. Each has 17 clips: Death, Defeat, Idle, Jump, PickUp, Punch, RecieveHit, Roll, Run,
Run_Carry, Shoot_OneHanded, SitDown, StandUp, SwordSlash, Victory, Walk, Walk_Carry. The kit
(`js/fx3d/characters.js`) maps only peaceful clips to poses. The fighting clips (Punch, SwordSlash,
Shoot, Death, RecieveHit) are never used (AGENTS rules 14 and 42).

To add another character from the same pack, copy it from the mirror at the same commit, add a row
above, and keep the pack's LICENSE.txt. Never use a model whose licence is not CC0, CC BY or CC BY-SA.
