# Restore files missing from a Google Drive copy

Google Drive refused to upload three files from this project. If your copy came from Drive, these
files may be missing. Download them from the public sources below. All three URLs were checked on
2026-10-29: each download matched its sha256 byte for byte.

| Project path | Source URL | Size (bytes) | sha256 |
|---|---|---|---|
| `vendor/three/three.core.js` | https://unpkg.com/three@0.180.0/build/three.core.js | 1,403,455 | `eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20` |
| `assets/models/quaternius-uac/Casual_Male.glb` | https://raw.githubusercontent.com/wellmota/tutory-personagens/318fec68a4940dc4f88b1def6f5056dcffa14ca4/quaternius-uac/Casual_Male.glb | 1,238,360 | `16dadd7ea6f39c8f6d2c8cd60c7c12b585d689afc1e653c893803c0da84bdd8a` |
| `assets/models/quaternius-uac/Casual2_Female.glb` | https://raw.githubusercontent.com/wellmota/tutory-personagens/318fec68a4940dc4f88b1def6f5056dcffa14ca4/quaternius-uac/Casual2_Female.glb | 1,252,424 | `7c04975db0ab9820f5bf547503e164cf4b5eeb674d962e26896f363b4e55ecc2` |

## Rules

1. Download a file only if it is missing, or if its sha256 is different from the table.
2. Use the exact URLs above: three.js version **r180** (npm `0.180.0`) and mirror commit
   **`318fec68`**. Do not use another version or `latest`. The code depends on these exact files.
3. After downloading, check the sha256. If it does not match, delete the file and stop. Report the
   problem. Do not use a file that fails the check.
4. Do not edit the files. Do not load three.js from a CDN at runtime. The project serves its own copy
   from `vendor/`.
5. `three.core.js` must sit in the same folder as `vendor/three/three.module.js`, because
   `three.module.js` imports `./three.core.js`.

## Script (Git Bash / Linux / macOS), run from the project root

```bash
set -e
fetch() {  # fetch <path> <url> <sha256>
  if [ -f "$1" ] && echo "$3  $1" | sha256sum -c --status; then echo "OK (already present) $1"; return; fi
  mkdir -p "$(dirname "$1")"
  curl -sSfL -o "$1" "$2"
  if echo "$3  $1" | sha256sum -c --status; then echo "OK (downloaded) $1"
  else echo "CHECKSUM MISMATCH $1"; rm -f "$1"; exit 1; fi
}
M=https://raw.githubusercontent.com/wellmota/tutory-personagens/318fec68a4940dc4f88b1def6f5056dcffa14ca4/quaternius-uac
fetch vendor/three/three.core.js https://unpkg.com/three@0.180.0/build/three.core.js eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20
fetch assets/models/quaternius-uac/Casual_Male.glb    $M/Casual_Male.glb    16dadd7ea6f39c8f6d2c8cd60c7c12b585d689afc1e653c893803c0da84bdd8a
fetch assets/models/quaternius-uac/Casual2_Female.glb $M/Casual2_Female.glb 7c04975db0ab9820f5bf547503e164cf4b5eeb674d962e26896f363b4e55ecc2
```

## Script (Windows PowerShell), run from the project root

```powershell
$M = 'https://raw.githubusercontent.com/wellmota/tutory-personagens/318fec68a4940dc4f88b1def6f5056dcffa14ca4/quaternius-uac'
$files = @(
  @('vendor/three/three.core.js', 'https://unpkg.com/three@0.180.0/build/three.core.js', 'eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20'),
  @('assets/models/quaternius-uac/Casual_Male.glb', "$M/Casual_Male.glb", '16dadd7ea6f39c8f6d2c8cd60c7c12b585d689afc1e653c893803c0da84bdd8a'),
  @('assets/models/quaternius-uac/Casual2_Female.glb', "$M/Casual2_Female.glb", '7c04975db0ab9820f5bf547503e164cf4b5eeb674d962e26896f363b4e55ecc2')
)
foreach ($f in $files) {
  $path, $url, $sha = $f
  if ((Test-Path $path) -and ((Get-FileHash $path -Algorithm SHA256).Hash -eq $sha)) { "OK (already present) $path"; continue }
  New-Item -ItemType Directory -Force (Split-Path $path) | Out-Null
  Invoke-WebRequest -Uri $url -OutFile $path -UseBasicParsing
  if ((Get-FileHash $path -Algorithm SHA256).Hash -eq $sha) { "OK (downloaded) $path" }
  else { Remove-Item $path; throw "CHECKSUM MISMATCH $path" }
}
```

## If a source is down

- **three.core.js:** use the same file from another npm CDN, such as
  `https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.js`, or run `npm pack three@0.180.0`
  and take `package/build/three.core.js` from the archive. The sha256 must still match.
- **.glb models:** the original pack is Quaternius's "Ultimate Animated Character Pack" (CC0),
  available at https://quaternius.com/packs/ultimatedanimatedcharacter.html. That pack has `.gltf`
  files, not `.glb`. Converting them gives a file with a different checksum. Ask the user before you
  use a converted file.

## Background

- [assets/models/quaternius-uac/README.md](../assets/models/quaternius-uac/README.md) lists the
  models, their licence (CC0), and how each one is used.
- [vendor/three/SOURCE.txt](../vendor/three/SOURCE.txt) gives the three.js version, licence (MIT),
  and checksums.
