/**
 * Registry game coop HTML đóng gói cùng frontend.
 *
 * Template trong DB (seed ở server/src/services/coopGameSeed.js) mang
 * `fileName: "coop/<slug>.html"` và playMode "coop"; GamePlayRouter tra
 * fileName ở đây để lấy HTML nhúng sẵn thay vì tải htmlUrl — một nguồn
 * duy nhất là chính các file .html trong thư mục này, sửa game là sửa
 * đúng một chỗ, không có bản copy trôi lệch.
 */
import mathCoopHtml from "./math-coop/MathCoop.html?raw";
import memoryTeamHtml from "./memory-team/MemoryTeam.html?raw";
import noiTuCoopHtml from "./noi-tu-coop/NoiTuCoop.html?raw";
import quizCoopHtml from "./quiz-coop/QuizCoop.html?raw";
import englishCoopHtml from "./english-coop/EnglishCoop.html?raw";
import countCoopHtml from "./count-coop/CountCoop.html?raw";
import pictureCoopHtml from "./picture-coop/PictureCoop.html?raw";
import sequenceCoopHtml from "./sequence-coop/SequenceCoop.html?raw";

import drawCoopHtml from "./draw-coop/DrawCoop.html?raw";
import tangramCoopHtml from "./tangram-coop/TangramCoop.html?raw";
import treasureCoopHtml from "./treasure-coop/TreasureCoop.html?raw";
import rhythmCoopHtml from "./rhythm-coop/RhythmCoop.html?raw";
import towerCoopHtml from "./tower-coop/TowerCoop.html?raw";
import cipherCoopHtml from "./cipher-coop/CipherCoop.html?raw";

import labCoopHtml from "./lab-coop/LabCoop.html?raw";
import vietnamMapCoopHtml from "./vietnam-map-coop/VietnamMapCoop.html?raw";
import astroCoopHtml from "./astro-coop/AstroCoop.html?raw";
import plantDoctorCoopHtml from "./plant-doctor-coop/PlantDoctorCoop.html?raw";
import fractionChefCoopHtml from "./fraction-chef-coop/FractionChefCoop.html?raw";
import animalRescueCoopHtml from "./animal-rescue-coop/AnimalRescueCoop.html?raw";
import letterDetectiveCoopHtml from "./letter-detective-coop/LetterDetectiveCoop.html?raw";
import bridgeCoopHtml from "./bridge-coop/BridgeCoop.html?raw";
import duetCoopHtml from "./duet-coop/DuetCoop.html?raw";
import robotCoopHtml from "./robot-coop/RobotCoop.html?raw";
import hideAndSeekCoopHtml from "./hideandseek/HideAndSeekCoop.html?raw";
import oppositeCoopHtml from "./opposite-coop/OppositeCoop.html?raw";
import clockCoopHtml from "./clock-coop/ClockCoop.html?raw";

const COOP_HTML_BY_FILE = {
  "coop/math-coop.html": mathCoopHtml,
  "coop/memory-team.html": memoryTeamHtml,
  "coop/noi-tu-coop.html": noiTuCoopHtml,
  "coop/quiz-coop.html": quizCoopHtml,
  "coop/english-coop.html": englishCoopHtml,
  "coop/count-coop.html": countCoopHtml,
  "coop/picture-coop.html": pictureCoopHtml,
  "coop/sequence-coop.html": sequenceCoopHtml,
  "coop/draw-coop.html": drawCoopHtml,
  "coop/tangram-coop.html": tangramCoopHtml,
  "coop/treasure-coop.html": treasureCoopHtml,
  "coop/rhythm-coop.html": rhythmCoopHtml,
  "coop/tower-coop.html": towerCoopHtml,
  "coop/cipher-coop.html": cipherCoopHtml,
  "coop/lab-coop.html": labCoopHtml,
  "coop/vietnam-map-coop.html": vietnamMapCoopHtml,
  "coop/astro-coop.html": astroCoopHtml,
  "coop/plant-doctor-coop.html": plantDoctorCoopHtml,
  "coop/fraction-chef-coop.html": fractionChefCoopHtml,
  "coop/animal-rescue-coop.html": animalRescueCoopHtml,
  "coop/letter-detective-coop.html": letterDetectiveCoopHtml,
  "coop/bridge-coop.html": bridgeCoopHtml,
  "coop/duet-coop.html": duetCoopHtml,
  "coop/robot-coop.html": robotCoopHtml,
  "coop/hideandseek-coop.html": hideAndSeekCoopHtml,
  "coop/opposite-coop.html": oppositeCoopHtml,
  "coop/clock-coop.html": clockCoopHtml,
};

/** HTML của game coop theo fileName của template, hoặc null nếu không phải. */
export function coopHtmlForTemplate(tpl) {
  if (!tpl?.fileName) return null;
  return COOP_HTML_BY_FILE[tpl.fileName] || null;
}
