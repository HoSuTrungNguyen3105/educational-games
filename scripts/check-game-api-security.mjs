// API game: chặn tuổi theo game đã resolve (ObjectId không lách minAge 13)
// + clamp tiến độ/XP client gửi lên.
import { readFileSync } from "node:fs";
import { ageRestrictedBlockedForGame } from "../server/src/lib/contentAgePolicy.js";
import { sanitizeExperienceAmount, sanitizeGameProgressInput, sanitizeInventoryQuantity } from "../server/src/lib/gameProgressInput.js";

const fail = [];
const horror = { _id: "507f1f77bcf86cd799439011", code: "mua-pho-co", slug: "mua-pho-co" };
if (!ageRestrictedBlockedForGame("student", horror)) fail.push("student chưa bị chặn game minAge theo code");
if (!ageRestrictedBlockedForGame(undefined, horror)) fail.push("khách chưa bị chặn game minAge theo code");
if (!ageRestrictedBlockedForGame("parent", { gameCode: "night-strike" })) fail.push("phụ huynh chưa bị chặn theo gameCode");
if (ageRestrictedBlockedForGame("admin", horror)) fail.push("admin bị chặn oan");
if (ageRestrictedBlockedForGame("student", { code: "toan-vui" })) fail.push("game thường bị chặn oan");

const clamped = sanitizeGameProgressInput({ level: 99999, experience: 10 ** 12, progress: 55, gamesPlayed: -3, questsCompleted: 2.9 });
if (clamped.data?.level !== 1000 || clamped.data?.experience !== 1_000_000 || clamped.data?.progress !== 1
  || clamped.data?.gamesPlayed !== 0 || clamped.data?.questsCompleted !== 2) fail.push(`clamp sai ${JSON.stringify(clamped)}`);
if (!sanitizeGameProgressInput({ experience: "999999" }).error) fail.push("experience chuỗi chưa bị từ chối");
if (!sanitizeGameProgressInput({ progress: NaN }).error) fail.push("progress NaN chưa bị từ chối");
if (sanitizeExperienceAmount(999999) !== 1000 || sanitizeExperienceAmount("5") !== null) fail.push("trần amount XP sai");
if (sanitizeInventoryQuantity(9999) !== 100) fail.push("trần quantity sai");

const games = readFileSync(new URL("../server/src/routes/games.js", import.meta.url), "utf8");
for (const route of ['"/:id/version"', '"/:id/data"', '"/:id/config"']) {
  const idx = games.indexOf(`router.get(${route}`);
  if (idx < 0 || !games.slice(idx, idx + 400).includes("ageBlockedByResolvedGame")) fail.push(`${route} chưa chặn theo game resolve`);
}
if (!games.includes("ageBlockedByResolvedGame(req, id)")) fail.push("versions/bulk chưa chặn theo game resolve");
const progress = readFileSync(new URL("../server/src/routes/gameProgress.js", import.meta.url), "utf8");
if ((progress.match(/sanitizeGameProgressInput/g) || []).length < 3) fail.push("PUT progress (user+admin) chưa sanitize đủ");
if (progress.includes("data.experience = experience")) fail.push("còn nhận thẳng experience từ client");

if (fail.length) { console.error(fail.join("\n")); process.exit(1); }
console.log("check-game-api-security OK");
