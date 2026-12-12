/**
 * Registry game học tập solo HTML đóng gói cùng frontend (đợt 12/12/2026).
 * Template trong DB (seed ở server/src/services/learningGameSeed.js) mang
 * `fileName: "learning/<slug>.html"` và playMode "solo"; GamePlayRouter tra
 * fileName ở đây để lấy HTML nhúng sẵn — một nguồn duy nhất là các file
 * .html trong thư mục này, giống registry coop.
 */
import riverMountainHtml from "./river-mountain/RiverMountain.html?raw";
import youngHeroesHtml from "./young-heroes/YoungHeroes.html?raw";
import bodyExplorerHtml from "./body-explorer/BodyExplorer.html?raw";
import musicNotesHtml from "./music-notes/MusicNotes.html?raw";
import colorMixerHtml from "./color-mixer/ColorMixer.html?raw";
import safetyKidsHtml from "./safety-kids/SafetyKids.html?raw";
import codingThinkingHtml from "./coding-thinking/CodingThinking.html?raw";
import idiomQuestHtml from "./idiom-quest/IdiomQuest.html?raw";
import geometryFunHtml from "./geometry-fun/GeometryFun.html?raw";
import englishSpaceHtml from "./english-space/EnglishSpace.html?raw";

const LEARNING_HTML_BY_FILE = {
  "learning/river-mountain.html": riverMountainHtml,
  "learning/young-heroes.html": youngHeroesHtml,
  "learning/body-explorer.html": bodyExplorerHtml,
  "learning/music-notes.html": musicNotesHtml,
  "learning/color-mixer.html": colorMixerHtml,
  "learning/safety-kids.html": safetyKidsHtml,
  "learning/coding-thinking.html": codingThinkingHtml,
  "learning/idiom-quest.html": idiomQuestHtml,
  "learning/geometry-fun.html": geometryFunHtml,
  "learning/english-space.html": englishSpaceHtml,
};

/** HTML của game học tập theo fileName của template, hoặc null nếu không phải. */
export function learningHtmlForTemplate(tpl) {
  if (!tpl?.fileName) return null;
  return LEARNING_HTML_BY_FILE[tpl.fileName] || null;
}
