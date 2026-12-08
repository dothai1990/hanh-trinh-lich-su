# OPERATIONS — run, rebuild, verify, troubleshoot

Machine assumptions: Windows 11, Python 3.10 as `python` (Pillow, numpy, edge_tts installed), no Node, Microsoft Edge at
`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`. Run every command from the project root.

## Run the app

- Family use (PC and tablet): double-click `play.bat`. It runs `python serve.py`, which first closes this project's own old server, then listens **dual-stack** on port 8735 (falls back to an
  OS-chosen port if busy), writes `.run/server.json`, prints both tablet URLs and opens the PC browser at `http://127.0.0.1:8735/`. Closing the console window stops the server.
  There is ONE launcher and ONE mode (user decision 2026-10-16); see "LAN / tablet mode" below. The old `play-tablet.bat` no longer exists.
- Without opening a browser: `python serve.py --no-browser`.
- QA server for tools: `python serve.py --no-browser --port 0 --tool` (first stdout line `SERVING http://127.0.0.1:<port>/`; no close-first, no state file).
  Stop it by the PID you started. Never kill other python processes.
- URLs: `#/` home, `#/c/c05` chapter, `#/s/c05s04` scene, `#/credits`, `#/tablet` (home with the tablet panel open, PC only).
  Still frame: `/?scene=c05s04&beat=2&t=3.5&still=1&ui=0[&subs=1]`. Any mode also takes `&quality=high|medium|low`.
- Server flags: `--no-browser`, `--port N` (0 = OS chooses), `--tool`, `--root DIR`, `--bind HOST` (test-only). The old `--lan` and `--new-key` are accepted and ignored (one mode, no access key).

## LAN / tablet access (the one server)

Design and security reasoning: [ADR-0004](decisions/ADR-0004-lan-tablet.md) (simplified 2026-10-16: no access key, single launcher). How it runs:

- `play.bat` runs `python serve.py`: close-first, then listen **dual-stack** on port 8735 (an IPv6 socket on `::` with `IPV6_V6ONLY=0`, which also takes IPv4;
  if the machine has no IPv6 the server falls back to IPv4-only `0.0.0.0`; port fallback: OS-chosen), write `.run/server.json` (`{pid, port, script}`), look up the
  addresses (a few seconds, PowerShell), print the two tablet URLs (ASCII, because cmd.exe may not print diacritics) and the reminder "Chi dung o mang Wi-Fi gia dinh.", open the PC browser.
  There is **no access key, cookie, redirect or 403 page**; the app allow-list (ADR-0004) is the only gate. `--tool` servers (smoke, shots, tests) stay on 127.0.0.1 and never close anything.
- Addresses (`serve.discover_addresses`): IPv4 = the address of the adapter holding the default route, restricted on Windows to physical adapters that are up
  (`Get-NetAdapter -Physical`), so VPN / Hyper-V / WSL / VirtualBox addresses are skipped; loopback and `169.254.x.x` never. IPv6 = a global unicast address (`2000::/3`, not 6to4/Teredo)
  first, then a unique-local one (`fc00::/7`, `fd..`); **never link-local `fe80::`** (browsers cannot use a zone id). If there is none, the panel says "Máy chưa có IPv6 dùng được".
  URLs: `http://192.168.x.y:8735/` and `http://[2001:db8::1]:8735/` (brackets for IPv6). If the PowerShell lookup fails, the resolver list plus the UDP default-route trick (no packet sent) is used.
- On the PC home screen "📱 Mở trên máy tính bảng" (also `#/tablet`) always shows two QR codes side by side, "Mạng LAN (IPv4)" and "IPv6", each with its URL as text, and 3 steps.
  The page asks `GET /api/lan-info` (answered only to loopback clients with a loopback `Host` header): `{lan, port, ipv4: url|null, ipv6: url|null, urls[]}`.
- The tablet opens a URL directly; nothing is set or redirected. "Add to Home Screen" works as before (`start_url` is `./`).
- Verify without exposing anything (what agents do): `python serve.py --no-browser --port 0 --tool`, then talk to it with `http.client` or the PC browser.
  `python -m unittest tests.test_lan` simulates remote clients with `server.trust_loopback = False` and tests address selection with fake address lists.
  Screenshot the panel with fake addresses: set env `HTLS_TEST_LAN="192.168.1.20|2001:db8::1"` (either side may be empty; honoured ONLY with `--tool`) and run
  `python tools/shots.py --page tablet --size 1280x720` (decode the QR images with `cv2.QRCodeDetector().detectAndDecodeMulti`).
  **Never bind `0.0.0.0`, `::` or a LAN address in an agent run** (firewall dialog on the user's screen, exposes the office network).
- The old `.run/lan-token` file and `play-tablet.bat` are gone / unused; it can be deleted by hand (git-ignored, harmless).

### Windows Firewall

First LAN start: Windows asks whether Python may communicate on networks. Tick **Private networks** only; leave **Public networks** unticked.
If the prompt never appeared or was dismissed:
- Settings -> Network & Internet -> Wi-Fi -> the home network -> Network profile type = **Private**.
- Windows Security -> Firewall & network protection -> Allow an app through firewall -> `python.exe` -> tick **Private** only.
- The rule must allow inbound TCP for `python.exe` on the Private profile; the Windows prompt creates it for IPv4 and IPv6 together. If one QR works and the other does not, check this rule first.
- Do not turn the firewall off. A work/corporate network is "Public" or "Domain" and normally blocks inbound traffic: that is the intended
  protection, and the tablet simply cannot connect there.

### Tablet / LAN troubleshooting

| Symptom | Cause / fix |
|---|---|
| Panel says "Máy tính chưa kết nối mạng Wi-Fi nào" | No usable IPv4 and no IPv6 on a physical adapter that is up (cable out, Wi-Fi off, only a VPN). Connect Wi-Fi, close the black window and run `play.bat` again. The console shows "Khong tim thay mang Wi-Fi/LAN nao". |
| IPv6 side says "Máy chưa có IPv6 dùng được" | The PC has only link-local `fe80::` (the router hands out no IPv6) or the server fell back to IPv4-only. Normal: use the IPv4 code. |
| Tablet times out | Wrong Wi-Fi (guest network or isolated SSID), tablet on mobile data, Public profile or firewall rule missing, or the PC is on the office Ethernet (10.50.x) while the tablet is on home Wi-Fi. Try the other QR. Only a second device can test this; `127.0.0.1` on the PC proves nothing. |
| IPv4 QR fails, IPv6 QR works (or the reverse) | Router/AP client isolation, or the firewall allows only one family. Use the working one. |
| QR address has another port than 8735 | Normal when 8735 was busy: the QR always shows the real port. Rescan after each start. |
| Everything except the app is 404 | By design (allow-list): docs, tools, tests, `.run`, `serve.py`, `assets/img/_src/` are never served. |
| No sound on iPad | Tap once anywhere (the first tap unlocks audio); check the silent switch and volume; the 🔊/🔇 button. |
| Blur or soft glows missing on an older iPad | `ctx.filter` unsupported (`g.caps.filter` false): scenes skip blur by design, the rest is identical. |
| Choppy on a tablet | Home -> "Chất lượng hình" -> Tiết kiệm (or `?quality=low` in the URL to test). Auto mode already steps down after ~2 s of frames averaging over 22 ms; its choice is remembered per device (localStorage `htls.quality.v1`). |
| No fullscreen button | The browser has no Fullscreen API for pages (iPhone Safari); use Add to Home Screen. |
| Old behaviour after updating code | The old server is still running: close its window and start again (close-first also does it on launch). |

## Tests and smoke

```
python -m unittest discover -s tests              # 246 tests, no network
python tools/smoke.py                              # ?check=all in headless Edge; exit 0 = CHECK PASS
python tools/smoke.py --check c05s04               # one scene
python tools/smoke.py --check _demo                # engine demo scene (+ the demo explore/cards fixtures)
python tools/smoke.py --check c05s02x1,c01s03x3    # explore scenes by id (several ids, comma separated)
python tools/smoke.py --check cards                # only the card data (cards.json, unlock points, visuals)
python tools/smoke.py --query cardsfix=1 --check _demo   # extra URL params (fixture cards)
python tools/smoke.py --quality low                # same checks with the tablet "Tiết kiệm" level pinned (&quality=low)
```
`--check all` covers the 37 main scenes (c01-c06, c10, c11), the 33 explore scenes of enabled chapters and `content/cards/cards.json` (71 entries on 2026-10-13). Explore scenes get the same checks as main scenes (beat ids vs `content/explore/cXX.json`, render at b in -1..n-1, determinism, black frames).
Exit codes: 0 pass, 1 CHECK FAIL or unreadable result, 2 tool problem (no Edge, server did not start). The report lists errors and warnings per scene.
Warnings like "mp3 listed but not reachable" appeared when the machine was under heavy load; re-run the single scene before treating it as real.

Player self-test (state machine, needs a server): run `python serve.py --no-browser --port 0 --tool`, then headless Edge with a fresh profile on
`http://127.0.0.1:<port>/scenes/_demo/selftest.html` using `--dump-dom --virtual-time-budget=120000`; expect title `SELFTEST PASS`. Stop the server afterwards.

## Screenshots for visual review

```
python tools/shots.py c05s04                          # all beats (intro -1 + every beat) x start,mid,end,hold
python tools/shots.py c05s04 --beats=2,3 --times 1,4.5,9 --subs
python tools/shots.py c01s01 --beats=-1,0             # negative beats need the = form
python tools/shots.py c03s05 --beats=0 --quality low  # what a weak tablet shows (1x/1280 px, thinned particles, no grain)
python tools/shots.py c05s02x1 --beats=all --times 4,10,17 --subs   # an explore scene (t = 17 is a hold frame: check the subtitle band)
python tools/shots.py c05s02 --targets --beats=all --times hold      # the 🔍 rings (with explore ids) of a PARENT scene at each held beat
python tools/shots.py c05s04x1 --beats=0 --reveal                    # the untouched scratch cover of a reveal beat
python tools/shots.py --page cards --query unlockall=1               # card book with every card collected
python tools/shots.py --page cards/trex --size 1180x820              # one card (locked look: without unlockall)
```
Git Bash rewrites `#/cards` into a Windows path, so write routes without the leading `#/` (`--page cards/trex`); `shots.py` undoes the rewrite.
URL params the still page understands (used by `shots.py`, handy by hand): `&targets=1` (draw the parent's rings with ids, `ui=0` pages), `&reveal=1` (lay the cover), `?unlockall=1` (every card shown collected, memory only, never saved), `?cardsfix=1` (use `scenes/_demo/cards.json` and the test progress key `htls.cards.test`).
Output `.shots/<scene>_b<k>_t<sec>.png` (1280x720; `--size WxH`). Times: `start`=0.3, `mid`=d/2, `end`=d, `hold`=d+2, or seconds.
Each frame is retried once (4x virtual-time budget) on timeout, missing file or a uniformly black PNG (headless `--screenshot` can fire before the page draws); the Edge process tree is killed on timeout. A frame that still fails prints `HẾT GIỜ` / `THIẾU` / `TỐI` and gives exit 1 while the other frames are still reported. `TỐI` also covers a FLAT dark page (luma std dev < 1.5 and mean < 40: the empty stage colour `#05060a` a screenshot shows when it fires before the first draw, typical for 3D scenes under parallel load; use `--workers 1` for 3D). The beat durations are read from the `?check=` JSON (tried twice) before falling back to the scene source. `--workers N` (default 3) lowers the load; `--allow-dark` accepts a legitimately black frame. `.shots/` is git-ignored. View the PNGs; do not assume.

## Rebuild narration voices

```
python tools/make_voice.py --dry-run                 # plan only, no network
python tools/make_voice.py                           # all chapters; only changed beats are regenerated
python tools/make_voice.py --chapter c05 --force     # regenerate a chapter (main + explore; cards of that chapter)
python tools/make_voice.py --explore                 # only the explore scenes (content/explore/*.json)
python tools/make_voice.py --cards                   # only the card read-alouds (content/cards/cards.json -> assets/audio/cards/<id>.mp3)
python tools/make_voice.py --main --explore          # flags combine
```
Needs Internet (edge-tts talks to Microsoft). Default concurrency 3 (4 once gave `NoAudioReceived`), retries with backoff 2/4/8/16 s.
Exit 0 ok, 1 bad JSON, 2 network/TTS failure (finished beats stay valid; re-run to resume). edge-tts sometimes answers `NoAudioReceived`: just re-run. Output: `assets/audio/narration/*.mp3` (main beats `<scene>-<beat>.mp3` and explore beats `<exploreId>-<beat>.mp3`), `assets/audio/cards/<cardId>.mp3` and ONE `manifest.json` (card rows are keyed `card-<id>` with `file: ../cards/<id>.mp3`). Rows of kinds or chapters you did not process are kept; `--explore-dir/--cards-file/--cards-out-dir` override the defaults.
Afterwards run `python -m unittest discover -s tests` (pins hash freshness) and listen to changed beats: pronunciation of `say` respellings is not machine-checked.

## Fetch and cut out images

```
python tools/fetch_images.py --search "Stegosaurus restoration"      # explore Commons (prints candidates and licence)
python tools/fetch_images.py --only c05/trex --cutout                # download one + cut out
python tools/fetch_images.py --force --cutout                        # everything again
python tools/cutout.py                                               # re-cut all sidecars in assets/img/_src
python tools/cutout.py c05/trex                                      # one id
```
Needs Internet only for fetching. Licence filter: Public Domain, CC0, CC BY, CC BY-SA; anything else is rejected and the run exits 1.
`PLAN` keys in `tools/cutout.py` (besides `mode`, `tol`, `force`, `rect`): `crop` (fractions x0,y0,x1,y1 kept from the source), `erase` (list of fraction rectangles painted with the border colour before removal: scale bars, captions, signatures on the background), `everywhere` (remove background-coloured pixels anywhere, e.g. gaps between legs) and `erode` (px, default 1, trims halo fringes), `hints` (sure background or subject areas, with `min_part`) and `seeds` (flood-fill points) for hard pictures. `AUTHOR_FIX` in `fetch_images.py` fills in authors Commons does not give. GrabCut edges change on every run: re-cut only when needed. Crop and erase act on the original pixels first; the original in `_src` is never modified.
Outputs `assets/img/<ch>/<name>.png|jpg`, updates `meta.json` sizes and rewrites `assets/credits.json`. The `chicken` uses GrabCut, which needs
`pip install opencv-python-headless` (build-time only; not needed by the app or tests). Review each result over dark and magenta backgrounds.

## Explore scenes and cards (iteration 3)

- **Where things live:** `content/explore/c01.json`, `c05.json` (33 scenes, 93 beats), `content/cards/cards.json` (30 cards, the 30th is the c11 card `pham_tuan`), `scenes/cXX/sYYx<n>.js` (+ `_explore_wp<n>.js` helpers), `js/core/explore.js`, `targets.js`, `cards.js`, `js/ui/reveal.js`, `cards.js`, `cardart.js`, `toast.js`.
- **Player state in the browser** (all try/catch, per device): `htls.progress.v1` (`done`, and `seen` for explores), `htls.cards.v1` (`{cardId: {at: sceneId}}`), sessionStorage `htls.return.v1` (`{explore, parent, beat, from}`, the return path). To reset a child's book while testing: DevTools -> Application -> Local Storage -> delete `htls.cards.v1` (ask before doing it on the family's real profile).
- **Routes:** `#/s/<exploreId>` (an explore scene), `#/s/<parentId>?at=k` (parent held at the end of beat k, waiting for the tap), `#/cards`, `#/cards/<id>`.
- **Voice after editing an explore or card text:** `python tools/make_voice.py --explore` / `--cards` (needs Internet; unchanged rows are skipped; `--dry-run` shows the plan). The unit test `ManifestMatchesExploreAndCards` fails until the mp3 hashes match.
- **Targets (the glowing rings):** `targets=1` in `shots.py` draws them with the explore id under each ring. Rings show only while the parent waits for the next tap (`done` phase) and only for entries whose beat window `from..to` contains the held beat.
- **Reveal beats:** `--reveal` shot = the untouched cover. To try the interaction for real use the app (mouse hover-rubbing also clears the cover) or CDP with a scratch profile; a cover dissolves at `need` (0.6) cleared, after 25 s, or on "Tiếp ▶". There is no automated test of the rubbing itself; the Q9 review ran it with CDP mouse and touch events (emulated, not a real tablet).
- **Smoke covers all of it:** `python tools/smoke.py --check all` prints one line per scene incl. explores and a `cards` entry; run `--quality low` on at least one heavy explore (for example `c01s04x1`, `c05s02x3`).
- **Common failures** (smoke / unit-test messages): `module beats ... != JSON beats` = module beat ids differ from `content/explore`; `explore[i] (id): not listed in content/explore/... with parent` or `window from=.. to=.. outside beats` = a parent's `explore:` entry is wrong; `ring covers the next hotspot` (warning) = move the ring; `unlock scene ... does not exist` / `unlock beat ... not in ...` = fix the card's `unlock`; `mp3 missing for <id>-<beat>` = rerun `make_voice.py`.

## 3D scenes and headless WebGL (iteration 5)

- **Headless Edge has no GPU.** `tools/smoke.py` defines `WEBGL_FLAGS = ("--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader")` (ANGLE on SwiftShader, a CPU WebGL2: slow but deterministic). `smoke.py` and `shots.py` pass them to every Edge run, so `python tools/smoke.py --check c09s03` and `python tools/shots.py c09s03 --beats=all --times 0.5,2,4,6` render the real WebGL picture. Never run `--screenshot` by hand without these flags: the 3D layer would be missing and the scene would show the "no WebGL" frame. `tests/test_engine_3d.py::ToolFlagsTest` pins the flags.
- **Cost:** a 3D still takes 6-15 s under SwiftShader (more under load); use `--workers 2` and small batches (`--beats=4 --times 0.5,2,4,6`). `--quality low` pins the tablet level (no shadows, no antialias, lower pixel ratio) for a heavy beat.
- **Fixtures:** `python tools/smoke.py --check _demo` covers the engine demo scene (`scenes/_demo/s02.js` = `_demo3d`: 3D determinism, recap frames); `tools/shots.py _demo3d` renders it. `scenes/_demo/selftest3d.html` (served with `--tool`, headless Edge + the same flags, `--dump-dom`) tests the WebGL layer and dispose-on-navigation.
- **People sample (2026-10-16):** `python tools/smoke.py --check _democ08` / `python tools/shots.py _democ08 --beats=all --times 2,mid --workers 1` (route `#/s/_democ08`, `scenes/_demo/c08_people.js`): the A/B/C people comparison for chapter 8 (CC0 glTF characters vs rounded code people vs the current silhouettes). It loads 4 `.glb` files (4.4 MB, `assets/models/quaternius-uac/`) at module import; `serve.py` serves `.glb` as `model/gltf-binary`. Comparison picture: `docs/samples/2026-10-16-c08-people-compare.png`.
- **Check mode needs WebGL:** a 3D scene whose host cannot start is an ERROR in `?check=`; on a real browser without WebGL the child sees the friendly 2D message frame (`drawNo3d`) instead.
- **Recap beats** (`recap:` in a beat, c06+): there is nothing to run; verify with `python tools/shots.py <scene> --beats=<last> --times 0.5,3,8,hold` (cards appear one by one, the "Tiếp theo" plate fills in for the last sentence).
- **New voice for a changed beat:** `python tools/make_voice.py --main --chapter cXX` / `--explore` (needs Internet; edge-tts sometimes answers 403 `Invalid response status`: update edge-tts or re-run later, finished beats are kept).
- **`--check all` can hit the Edge timeout** now that two scenes render WebGL in software (seen 2026-10-15 under load: `LỖI CÔNG CỤ: Edge không kết thúc kịp`); re-run with `--budget-ms 400000` (passed, 73 entries) or check the 3D scenes alone (`--check c09s01,c09s03`).
- Allow-list: `vendor/` is already served (extension-listed), so `vendor/three/*.js` needs no `serve.py` change.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Port 8735 busy | Another program owns it. `play.bat` falls back to an OS-chosen port and prints/opens that URL. Our own old server is closed automatically. |
| `play.bat`: "Khong tim thay Python" | Install Python 3 with "Add Python to PATH". |
| `shots.py` times out or says "không xác định được thời lượng" under load | Run smaller batches (`--beats=0,1`, `--workers 2`); heavy beats can take 12-15 s per frame under load. A frame is retried once and black PNGs are rejected. |
| Smoke/shots: Edge not found (exit 2) | Pass `--edge "<path to msedge.exe>"`. |
| Smoke result missing / empty | Page crashed or timed out: raise `--budget-ms`, run one scene (`--check <id>`), open `/?check=<id>` in a normal browser and read the console. |
| Stale behaviour after editing | Old server still serving: restart with `play.bat` (close-first) or restart your `--tool` server. The server sends `no-store`, so browser cache is not the cause; try Ctrl+F5 anyway. |
| `make_voice.py` says offline / exit 2 | No Internet or edge-tts blocked. Re-run later; finished beats are kept. The app still works without new mp3 (speechSynthesis or a silent timer, subtitles always). |
| `make_voice.py` fails with `SSLCertVerificationError ... self signed certificate in certificate chain` or 403 (2026-10-16, this PC) | The installed edge-tts 7.2.8 is rejected (403) and the network does TLS inspection, so edge-tts' own certifi bundle fails. Workaround used without installing anything: unpack edge-tts 7.3.1 into a scratch folder and run `python -S wrapper.py <make_voice args>` where the wrapper puts that folder first on `sys.path`, appends the system site-packages, calls `from pip._vendor import truststore; truststore.inject_into_ssl()` and then `runpy.run_path('tools/make_voice.py', run_name='__main__')`. Do NOT put that folder on `PYTHONPATH` of a plain `python` (it makes `certifi_win32` crash every Python start: repair with the `python -S -c ...` one-liner in HANDOFF). The permanent fix is `pip install -U edge-tts` (the user's call). |
| No sound in the app | AudioContext is locked until a user gesture: press "Bắt đầu" on the home page (opening a scene URL directly never unlocks it). Check mute (M) and system volume. |
| Narration plays in a robotic voice | mp3 missing from the manifest, so the Web Speech fallback is used. Run `make_voice.py`. |
| Orphan Edge or python processes after a crash | Find the exact PIDs you started (`.run/server.json` for the launcher), stop only those. Delete leftover `msedge`-profile temp folders only after listing them. |
| Image looks cut off / floating | `meta.json` `ground`, `tail`, `head` values; see MAINTAINERS section 7. |
