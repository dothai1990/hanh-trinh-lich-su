"""tests/test_engine_3d.py — static checks of the iteration-5 engine: three.js vendoring, the
3D scene contract, the recap beat and the headless-WebGL tool flags.

Role:      stdlib-only unit tests (no browser, no network). The live behaviour is covered by
           `python tools/smoke.py --check _demo` (3D determinism, recap frames) and
           scenes/_demo/selftest3d.html (WebGL layer, dispose on navigation).
Inputs:    project files: vendor/three/*, js/core/{three3d,recap,stage,loader,check}.js,
           js/main.js, scenes/**/s*.js, tools/smoke.py, tools/shots.py, serve.py; iteration 6: the
           shared 3D kit js/fx3d/*.js (headers, re-exports, purity), scenes/c09/_lib.js on the kit,
           scenes/_archive_2d/ (archived 2D chapters, never routed).
Outputs:   unittest results.
Invariants: read-only; never starts a server or Edge.
Failure:   assertion messages name the file and the broken rule.
"""
import glob
import hashlib
import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.path.insert(0, ROOT)
import smoke  # noqa: E402
import shots  # noqa: E402
import serve  # noqa: E402


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def sha256(rel):
    with open(os.path.join(ROOT, rel), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


class VendorThreeTest(unittest.TestCase):
    def test_files_licence_and_hashes(self):
        src = read("vendor/three/SOURCE.txt")
        self.assertIn("r180", src)
        self.assertIn("MIT", src)
        self.assertIn("MIT License", read("vendor/three/LICENSE"))
        for name in ("three.module.js", "three.core.js"):
            rel = "vendor/three/" + name
            self.assertIn("SPDX-License-Identifier: MIT", read(rel)[:300], rel)
            self.assertIn(sha256(rel), src, "%s hash not recorded in SOURCE.txt" % rel)

    def test_addons_hashes_and_local_imports(self):
        """2026-10-16: GLTFLoader + utils (r180) for js/fx3d/characters.js; only `from 'three'` rewritten."""
        src = read("vendor/three/addons/SOURCE.txt")
        self.assertIn("three@0.180.0", src)
        for rel in ("loaders/GLTFLoader.js", "utils/BufferGeometryUtils.js", "utils/SkeletonUtils.js"):
            path = "vendor/three/addons/" + rel
            self.assertIn(sha256(path), src, "%s hash not recorded in addons/SOURCE.txt" % path)
            for spec in re.findall(r"^\s*(?:import|export)[^;]*?from\s+'([^']+)'", read(path), re.M):
                self.assertTrue(spec.startswith("../"), "%s imports %s" % (path, spec))
        self.assertTrue(serve.is_allowed_path("/vendor/three/addons/loaders/GLTFLoader.js"))
        self.assertTrue(serve.is_allowed_path("/assets/models/quaternius-uac/Kimono_Male.glb"))
        self.assertIn("CC0", read("assets/models/quaternius-uac/LICENSE.txt"))

    def test_no_remote_imports(self):
        mod = read("vendor/three/three.module.js")
        for spec in re.findall(r"^\s*(?:import|export)[^;]*?from\s+'([^']+)'", mod, re.M):
            self.assertEqual(spec, "./three.core.js")
        engine = read("js/core/three3d.js")
        self.assertIn("vendor/three/three.module.js", engine)
        self.assertNotRegex(engine, r"https?://")

    def test_served_by_the_app(self):
        for p in ("/vendor/three/three.module.js", "/vendor/three/three.core.js", "/scenes/_demo/s02.js"):
            self.assertTrue(serve.is_allowed_path(p), p)


class ThreeContractTest(unittest.TestCase):
    def test_demo_fixture_shape(self):
        s = read("scenes/_demo/s02.js")
        self.assertIn("id: '_demo3d'", s)
        self.assertIn("mode: '3d'", s)
        for fn in ("init3d(T, S)", "render3d(T, b, t, S)", "render(g, b, t, S)"):
            self.assertIn(fn, s)

    def test_render3d_is_pure(self):
        for path in glob.glob(os.path.join(ROOT, "scenes", "**", "*.js"), recursive=True):
            src = open(path, encoding="utf-8").read()
            if "render3d(" not in src:
                continue
            m = re.search(r"\n  render3d\(T, b, t, S\) \{(.*?)\n  \},", src, re.S)
            self.assertTrue(m, "%s: render3d(T, b, t, S) { ... } not found" % path)
            body = m.group(1)
            for bad in ("Math.random", "Date", "performance.now", "new THREE.", ".dispose("):
                self.assertNotIn(bad, body, "%s: render3d must not use %s" % (path, bad))

    def test_engine_wiring(self):
        stage = read("js/core/stage.js")
        self.assertIn("composite", stage)
        self.assertIn("drawRecap", stage)
        self.assertIn("drawNo3d", stage)
        self.assertIn("'_demo3d'", read("js/core/check.js"))
        self.assertIn("_demo3d", read("js/main.js"))
        self.assertIn("_demo3d: 'scenes/_demo/s02.js'", read("js/core/loader.js"))
        host = read("js/core/three3d.js")
        for k in ("preserveDrawingBuffer: true", "forceContextLoss", "webglcontextlost", "shadowMap.enabled"):
            self.assertIn(k, host)
        self.assertIn("bundle.three.dispose()", read("js/ui/scene.js"))


class RecapBeatTest(unittest.TestCase):
    def test_recap_is_the_last_beat(self):
        for path in glob.glob(os.path.join(ROOT, "scenes", "**", "s*.js"), recursive=True):
            src = open(path, encoding="utf-8").read()
            pos = src.find("recap:")
            if pos < 0:
                continue
            beats = [(m.start(), int(m.group(1))) for m in re.finditer(r"\bid:\s*'b(\d+)'", src)]
            before = [n for at, n in beats if at < pos]
            self.assertTrue(before, "%s: recap before any beat id" % path)
            self.assertEqual(before[-1], max(n for _, n in beats), "%s: recap must be on the last beat" % path)

    def test_recap_module_contract(self):
        r = read("js/core/recap.js")
        self.assertIn("export function drawRecap(g, bundle, b, t, capture)", r)
        self.assertIn("__recap:", r)          # cached cards
        self.assertIn("Tiếp theo", r)
        self.assertNotIn("Math.random", r)
        self.assertNotIn("Date", r)


class ToolFlagsTest(unittest.TestCase):
    def test_edge_gets_swiftshader_webgl(self):
        seen = []

        def runner(cmd, **kw):
            seen.append(cmd)
            import subprocess
            return subprocess.CompletedProcess(cmd, 0, "", "")

        smoke.run_edge("e.exe", ["--x"], 5, runner=runner)
        for flag in ("--use-angle=swiftshader", "--enable-unsafe-swiftshader"):
            self.assertIn(flag, seen[0])
        self.assertEqual(seen[0][1], "--headless")

    def test_shots_scene_file_for_fixtures(self):
        self.assertTrue(shots.scene_file("R", "_demo3d").replace("\\", "/").endswith("scenes/_demo/s02.js"))
        self.assertTrue(shots.scene_file("R", "_demo").replace("\\", "/").endswith("scenes/_demo/s01.js"))


FX3D_MODULES = ("util", "camera", "sky", "terrain", "water", "figures", "cutout", "photo", "bind",
                "props", "labels", "dispose", "characters")


class Fx3dKitTest(unittest.TestCase):
    """Iteration 6: js/fx3d/ is the shared three.js kit (MAINTAINERS section 10)."""

    def test_modules_have_headers_and_index_reexports_them(self):
        index = read("js/fx3d/index.js")
        for name in FX3D_MODULES + ("index",):
            src = read("js/fx3d/%s.js" % name)
            self.assertTrue(src.startswith("/**\n * js/fx3d/%s.js" % name), "%s.js header" % name)
            head = src[:src.find("*/")]
            for k in ("Role:", "Invariants:", "Failure:"):
                self.assertIn(k, head, "js/fx3d/%s.js header lacks %s" % (name, k))
            if name != "index":
                self.assertIn("export * from './%s.js';" % name, index)
        files = sorted(os.path.basename(p)[:-3] for p in glob.glob(os.path.join(ROOT, "js", "fx3d", "*.js")))
        self.assertEqual(files, sorted(FX3D_MODULES + ("index",)), "new kit module? add it to index.js and FX3D_MODULES")

    def test_kit_is_pure_and_offline(self):
        for name in FX3D_MODULES:
            src = read("js/fx3d/%s.js" % name)
            code = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
            for bad in ("Math.random", "Date.now", "new Date", "performance.now"):
                self.assertNotIn(bad, code, "js/fx3d/%s.js uses %s" % (name, bad))
            self.assertNotRegex(code, r"https?://", "js/fx3d/%s.js: no runtime network" % name)
            self.assertNotIn(".dispose()", code.replace("geo.dispose(); mt.dispose(); pm.dispose();", "").replace("p.dispose();", ""),
                             "js/fx3d/%s.js: leave disposal to the host (T.track)" % name)

    def test_kit_served_and_c09_uses_it(self):
        self.assertTrue(serve.is_allowed_path("/js/fx3d/index.js"))
        lib = read("scenes/c09/_lib.js")
        self.assertIn("../../js/fx3d/", lib)
        self.assertIn("export function wy(b, t)", lib)   # the chapter-only tide function stays here
        self.assertIn("../../js/fx3d/index.js", read("scenes/c09/s03.js"))
        self.assertIn("../../js/fx3d/index.js", read("scenes/_demo/s02.js"))
        self.assertIn("K.bindImages(S, g)", read("scenes/_demo/s02.js"))


class Archive2dTest(unittest.TestCase):
    """Iteration 6: old 2D c06/c10/c11 kept in scenes/_archive_2d/, never loaded."""

    def test_archive_complete_and_unrouted(self):
        readme = read("scenes/_archive_2d/README.md")
        self.assertIn("restore", readme.lower())
        for ch, n in (("c06", 3), ("c10", 5), ("c11", 4)):
            got = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, "scenes", "_archive_2d", ch, "*.js")))
            self.assertEqual(got, ["_lib.js"] + ["s%02d.js" % i for i in range(1, n + 1)], ch)
        for rel in ("js/core/loader.js", "js/content/chapters.js", "js/core/check.js", "tools/smoke.py", "tools/shots.py"):
            self.assertNotIn("_archive", read(rel), rel)


if __name__ == "__main__":
    unittest.main()
