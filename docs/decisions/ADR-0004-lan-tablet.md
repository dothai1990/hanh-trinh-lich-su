# ADR-0004 — Tablet over the PC's LAN address (opt-in, app allow-list; access key dropped 2026-10-16)

Status: accepted, 2026-10-12; **simplified 2026-10-16** (see the note below).
Originally accepted 2026-10-12. Related: iteration-2 spec section 1; `serve.py`, `play.bat`, `js/ui/tablet.js`,
`js/core/quality.js`, `js/core/compat.js`, `tests/test_lan.py`.

## Simplified 2026-10-16 (user request: "don't make it complicated"; later the same day the user chose ONE launcher)

The tablet QR did not work in practice. The access-key machinery added four places to fail for no benefit on a home network
(key in the URL, `302` + `SameSite=Strict` cookie, a manifest rewrite that needed `crossorigin="use-credentials"`, a `403` page that
told the user nothing about the real cause) and the QR carried one automatically chosen IPv4 address. The code path passed its tests, so the likely causes were environmental: the PC on the office Ethernet (10.50.x) while the tablet is on home Wi-Fi, Windows Firewall on a Public
profile (inbound dropped silently), a virtual adapter picked as "primary", and no second address to try. New contract, replacing the
bullets below where they differ:

- **Two QR codes, no key.** The panel shows "Mạng LAN (IPv4)" and "IPv6", each with its URL as text:
  `http://192.168.x.y:8735/` and `http://[2001:db8::1]:8735/` (brackets for IPv6). No `?k=`, no cookie, no redirect, no `403` page,
  no `.run/lan-token` (an old file is ignored), no manifest rewrite (`start_url` stays `./`; `crossorigin` on the manifest link is now harmless and unneeded),
  no public-icons exception (everything allow-listed is just served).
- **Dual-stack listener.** `serve.py` (started by `play.bat`) opens an IPv6 socket on `::` with `IPV6_V6ONLY=0` (it also accepts IPv4) on 8735 (port fallback as before); if
  IPv6 sockets are unavailable it falls back to IPv4-only `0.0.0.0` and the panel shows no IPv6 QR. A dual-stack socket reports IPv4 clients as `::ffff:a.b.c.d`;
  `is_loopback` unwraps that so the PC itself is still "local".
- **Address choice.** IPv4: default-route adapter, restricted on Windows to physical adapters that are up (PowerShell `Get-NetAdapter -Physical`), never loopback / 169.254 / VPN / Hyper-V / WSL.
  IPv6: global unicast first, then unique-local `fc00::/7`, never link-local `fe80::` (browsers cannot use a zone id), never 6to4/Teredo; none -> the panel says "Máy chưa có IPv6 dùng được".
- **Single launcher (user decision 2026-10-16, replaces "opt-in `play-tablet.bat`" and the local-vs-LAN split).** There is only `play.bat`; `play-tablet.bat` and the `--lan` mode are gone
  (`--lan`/`--new-key` are still accepted and ignored). The one server is always reachable from the LAN, so the home panel always shows the two QR codes and never says "start play-tablet.bat".
  `--tool` (smoke, shots, tests) stays on 127.0.0.1, writes no state and never closes other servers. Consequence: running `play.bat` on a non-home network exposes the app on that network;
  the README and the console say "home Wi-Fi only".
- **Kept unchanged:** close-first (only this project's own non-`--tool` `serve.py`), the app-only allow-list (docs, tools, tests, `.run`, `serve.py`, `assets/img/_src/` -> 404), no listings,
  GET/HEAD only, `/api/lan-info` only for loopback clients with a loopback `Host`, "agents never bind a LAN address" (the panel is screenshotted with env `HTLS_TEST_LAN`, tool mode only).
- **Trade-off accepted:** anyone on the same Wi-Fi who knows the address can open the app (and only the app). The key never protected against sniffing on plain HTTP either.
- Not verified by an agent: a real dual-stack bind on `::` and a real tablet (binding a wildcard address pops the Windows Firewall dialog); the user tests it at home (OPERATIONS "LAN / tablet mode").

The sections below are the 2026-10-12 text; the key, cookie, manifest-rewrite, public-icons, opt-in launcher and local-mode bullets are **superseded** by the list above.

## Context

The child uses a PC and a tablet (iPad Safari or Android Chrome; the family did not say which). The app needs a web server
because ES modules refuse `file://`, so the tablet must reach a server running on the PC. The PC is a **work laptop** that is
also used on an office network ("Public" Windows profile, 10.50.x). Binding a server to every interface on such a machine
exposes it to the whole office network and makes Windows pop a firewall dialog.

## Options

1. Bind `0.0.0.0` always. Simple, but a work laptop would serve the app (and, with a plain `SimpleHTTPRequestHandler`, the whole
   project folder, including `.run/` and `docs/`) to anyone on any network it joins.
2. Copy the app to the tablet (service worker / file transfer). A service worker needs a secure context; plain `http://<LAN IP>`
   is not one. Copying 100+ MB of mp3 and images by hand is not family-friendly.
3. **Opt-in LAN mode** with its own launcher, an access key, and a hard allow-list of what the server may hand out. Chosen.

## Decision

- **Local stays default.** `play.bat` runs `serve.py` and listens on `127.0.0.1` only, exactly as before.
- **LAN is a separate, explicit launcher.** `play-tablet.bat` runs `serve.py --lan`, which binds `0.0.0.0:8735` (falls back to an
  OS-chosen port if 8735 is busy). Both launchers keep the close-first rule and close this project's old server of either mode.
- **Access key.** A random key (`secrets.token_urlsafe(9)`, 12 characters) lives in `.run/lan-token` (git-ignored), created once and
  stable across runs so a tablet bookmark keeps working; `serve.py --lan --new-key` rotates it. Loopback clients never need it.
  A remote client passes with `?k=<key>` (the server answers `302` to the same URL without `k` and sets cookie `htls_k`,
  `HttpOnly; SameSite=Strict; Max-Age=1 year`) or with that cookie; otherwise `403` with a small Vietnamese page ("Hãy quét mã QR
  trên máy tính để mở"). A wrong `k` is also `403`. Comparison uses `hmac.compare_digest`.
- **Allow-list in both modes.** Only `/`, `index.html`, `manifest.webmanifest` and files with a known extension under `css/ js/
  vendor/ scenes/ content/ assets/` (never `assets/img/_src/`) are served. Everything else (docs, tools, tests, `.run`, `serve.py`,
  dot-files, directories) is `404`; no directory listing; only GET and HEAD (`405` for the rest). URL paths are normalised
  (`..`, backslashes, drive letters, NTFS stream colons, trailing dots and spaces, case) before the check.
- **Address discovery without exposing more.** `GET /api/lan-info` answers only loopback clients with a loopback `Host` header
  (others get 404) and returns `{lan, port, urls[], primary}`. The URLs come from IPv4 addresses of up adapters
  (`getaddrinfo` on the hostname plus the UDP-connect trick for the default route; no packet is sent), minus loopback,
  link-local and 0.0.0.0, default route first.
- **Pairing UX.** The PC home screen has "📱 Mở trên máy tính bảng": in LAN mode a panel with an offline QR code for the primary URL
  (vendored MIT `qrcode-generator` 2.0.4, `vendor/qrcode-generator-2.0.4/`) plus the other URLs as text; in local mode it tells the
  user to close the window and start `play-tablet.bat`. `#/tablet` opens the panel directly.
- **Home-screen app on the tablet.** `manifest.webmanifest` (fullscreen/standalone, landscape, icons from `assets/icons/`) plus the
  `apple-mobile-web-app-capable` meta. iOS and Android keep a separate cookie jar for the installed app, so in LAN mode the server
  serves the manifest to remote clients with `start_url` set to `/?k=<key>`. No service worker. Browsers fetch `<link rel=manifest>` without cookies unless it has `crossorigin="use-credentials"` (even same-origin), so `index.html` sets it (a missing attribute gave the tablet a 403 for the manifest; fixed after the iteration-2 review, pinned by a test). `/assets/icons/*` is served without the key because iOS fetches `apple-touch-icon` outside the page's cookie context; nothing else is public. The `302` after a valid key only targets an allowed app path (else `/`), never a protocol-relative `//host`.
- **Adaptive quality** (`js/core/quality.js`): `high` (backing store 2x / 2560 px), `medium` (1.25x / 1920 px), `low` (1x / 1280 px,
  grain off, particles x0.6). Auto mode steps down after about 2 s of frames averaging over 22 ms, never up. Settings
  "Tự động / Cao / Tiết kiệm"; `?quality=high|medium|low` overrides for tools.
- **Agent rule.** An agent run **never** binds `0.0.0.0` or a LAN address. LAN logic is exercised with `serve.py --tool --lan
  --bind 127.0.0.1` and, in unit tests, by setting `server.trust_loopback = False` so 127.0.0.1 is treated as a remote client.

## Consequences

- A tablet can use the app over home Wi-Fi with one QR scan; nothing is exposed unless the user starts `play-tablet.bat`.
- Even in LAN mode a stranger on the same network needs the key, and can fetch nothing but app files (no docs, tools, state).
- The key travels in a URL over plain HTTP: it protects against casual access, not against someone sniffing the Wi-Fi. That is
  acceptable for a home network and is why the docs say "home Wi-Fi only". On the first LAN start Windows asks to allow Python through
  the firewall; the user ticks **Private networks** only. On a corporate network the inbound traffic is usually blocked, which is fine.
- Because there is no secure context, no service worker, no install prompt; "Add to Home Screen" is manual.
- The key file is deliberately not in the repo (git-ignored). Rotating it invalidates every tablet cookie and bookmark; the tablet
  needs a new QR scan.
- Safari gaps are handled in `js/core/compat.js` (feature-detected `ctx.filter`, `roundRect` polyfill, prefixed fullscreen) and
  iOS/Android audio is unlocked once by a shared `<audio>` element plus WebAudio resume inside the first tap.
- Not measured: frame rate on a real tablet GPU. The quality governor is the safety net, not a guarantee.
