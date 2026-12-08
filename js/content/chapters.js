/**
 * js/content/chapters.js — chapter registry (spec §3.8, verbatim).
 *
 * Role:      the list of 11 big chapters and the scene ids of each enabled chapter.
 *            Scene titles/eras come from content/narration/cXX.json, not from here.
 * Outputs:   CHAPTERS (array), chapterById(id), nextSceneId(sceneId) -> id|null,
 *            enabledSceneIds() -> all scene ids of enabled chapters, in order.
 * Invariants: ids 'cNN'; scene ids 'cNNsMM' map to scenes/cNN/sMM.js. Disabled chapters
 *            show as "Sắp ra mắt" on the home timeline. `explores: true` marks a chapter that has a
 *            content/explore/cNN.json (so the loader does not request a missing file = no 404 noise);
 *            the explore SCENES are still discovered from that JSON, never listed here.
 *            tests/test_explore_cards.py pins flag <-> file.
 * Failure:   lookups of unknown ids return null.
 */

export const CHAPTERS = [
  { id: 'c01', no: 1, title: 'Vũ trụ ra đời', era: '13,8 tỷ năm trước', enabled: true, explores: true,
    scenes: ['c01s01','c01s02','c01s03','c01s04','c01s05'] },
  { id: 'c02', no: 2, title: 'Mặt Trời & Trái Đất', era: '4,6 tỷ năm trước', enabled: true,
    scenes: ['c02s01', 'c02s02', 'c02s03', 'c02s04', 'c02s05'] },
  { id: 'c03', no: 3, title: 'Sự sống đầu tiên', era: '4 tỷ năm trước', enabled: true,
    scenes: ['c03s01', 'c03s02', 'c03s03', 'c03s04', 'c03s05'] },
  { id: 'c04', no: 4, title: 'Lên đất liền', era: '500 triệu năm trước', enabled: true,
    scenes: ['c04s01', 'c04s02', 'c04s03', 'c04s04'] },
  { id: 'c05', no: 5, title: 'Thời khủng long', era: '252–66 triệu năm trước', enabled: true, explores: true,
    scenes: ['c05s01','c05s02','c05s03','c05s04','c05s05','c05s06'] },
  { id: 'c06', no: 6, title: 'Thú có vú lên ngôi', era: '66 triệu năm trước', enabled: true,
    scenes: ['c06s01', 'c06s02', 'c06s03'] },
  { id: 'c07', no: 7, title: 'Tổ tiên loài người', era: '7 triệu năm trước', enabled: true,
    scenes: ['c07s01', 'c07s02', 'c07s03', 'c07s04', 'c07s05'] },
  { id: 'c08', no: 8, title: 'Văn minh cổ đại', era: '12.000 năm trước', enabled: true,
    scenes: ['c08s01', 'c08s02', 'c08s03', 'c08s04', 'c08s05'] },
  { id: 'c09', no: 9, title: 'Việt Nam dựng nước & giữ nước', era: '2.700 năm trước', enabled: true,
    scenes: ['c09s01', 'c09s02', 'c09s03', 'c09s04', 'c09s05', 'c09s06'] },
  { id: 'c10', no: 10, title: 'Thế giới trung – cận đại', era: '1.500 năm trước', enabled: true,
    scenes: ['c10s01', 'c10s02', 'c10s03', 'c10s04', 'c10s05'] },
  { id: 'c11', no: 11, title: 'Thế giới hiện đại', era: '120 năm trước', enabled: true,
    scenes: ['c11s01', 'c11s02', 'c11s03', 'c11s04'] },
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;

export function nextSceneId(sceneId) {
  const ch = chapterById(sceneId.slice(0, 3));
  if (!ch) return null;
  const i = ch.scenes.indexOf(sceneId);
  return i >= 0 && i + 1 < ch.scenes.length ? ch.scenes[i + 1] : null;
}

export const enabledSceneIds = () => CHAPTERS.filter((c) => c.enabled).flatMap((c) => c.scenes);
