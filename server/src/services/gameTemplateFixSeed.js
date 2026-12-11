/**
 * Sửa 2 game production bị gắn nhầm template (báo cáo học sinh 2026-12-11):
 *   - "Khám Phá Vũ Trụ" mở ra game "TÌM SỐ" (find-the-number)
 *   - "Rung Chuông Vàng" mở ra game "Bé Chọn Đúng" (bechon/ChooseRight)
 *
 * Trong repo KHÔNG có file nội dung "vũ trụ"/"rung chuông vàng" nào —
 * hai tên này chỉ tồn tại ở bản ghi `games` trên production (game quiz
 * do giáo viên tạo, vd code VUTRU22), còn template gắn kèm lại là HTML
 * của game khác nên nội dung thật (câu hỏi của game) không bao giờ hiện.
 *
 * Chạy trong heavy-init của db.js mỗi lần server khởi động, idempotent,
 * chỉ đụng đúng 2 game trên và chỉ khi template hiện tại khớp dấu hiệu
 * của game bị gắn nhầm:
 *   - Game CÓ câu hỏi trong collection `questions` → gỡ template sai
 *     ($unset templateId — validator games không cho null), đặt
 *     gameMode "quiz": GamePlayRouter không còn HTML template nên rơi
 *     về PlayGameScreen và nạp đúng câu hỏi của game.
 *   - Game KHÔNG có câu hỏi nào → không có nội dung đúng để nạp, nên
 *     đổi tên thẻ cho khớp nội dung thật đang mở ("Tìm Số Bí Ẩn" /
 *     "Bé Chọn Đúng") và đặt gameMode "custom" (HTML tự sinh nội dung)
 *     để màn chơi không bị chặn vì 0 câu hỏi. Sau khi đổi tên, lần
 *     khởi động sau không còn khớp điều kiện nên không chạy lại.
 * Giáo viên gắn lại đúng template sau này thì hàm này không can thiệp
 * (template không khớp dấu hiệu gắn nhầm).
 */

const TARGETS = [
  {
    // Tên game trên thẻ (so khớp sau khi bỏ dấu/hoa thường) + code đã biết.
    names: ["kham pha vu tru"],
    codes: ["VUTRU22"],
    // Dấu hiệu template của game bị gắn nhầm (tên/fileName/htmlUrl/config).
    wrongMarkers: ["tim so", "find the number", "find-the-number", "findnumber"],
    // Tên đúng của nội dung đang mở, dùng khi game không có câu hỏi.
    contentName: "Tìm Số Bí Ẩn",
  },
  {
    names: ["rung chuong vang"],
    codes: [],
    wrongMarkers: ["be chon dung", "be-chon-dung", "bechandung", "chooseright", "bechon"],
    contentName: "Bé Chọn Đúng",
  },
];

/** Bỏ dấu tiếng Việt + hoa thường + gộp khoảng trắng để so khớp tên. */
export function foldName(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

function isTargetGame(game, target) {
  if (target.names.includes(foldName(game?.name))) return true;
  const code = String(game?.code || "").trim().toUpperCase();
  return code !== "" && target.codes.includes(code);
}

/** Template/config hiện tại có phải của game bị gắn nhầm không? */
export function isMismatchedTemplate(game, template, target) {
  const haystacks = [
    foldName(template?.name),
    String(template?.fileName || "").toLowerCase(),
    String(template?.htmlUrl || "").toLowerCase(),
    String(game?.config?.key || "").toLowerCase(),
  ];
  return target.wrongMarkers.some((marker) =>
    haystacks.some((h) => h === marker || h.includes(marker))
  );
}

export async function fixMismatchedGameTemplates(database) {
  const games = database.collection("games");
  const templates = database.collection("templates");
  const questions = database.collection("questions");
  const now = new Date().toISOString();
  let fixed = 0;

  // Lọc ở client theo tên đã bỏ dấu: số game nhỏ, tránh regex dấu tiếng Việt.
  const all = await games.find({}).toArray();
  for (const target of TARGETS) {
    for (const game of all.filter((g) => isTargetGame(g, target))) {
      if (!game.templateId) continue; // đã gỡ template sai ở lần chạy trước
      let template = null;
      try {
        template = await templates.findOne({ _id: game.templateId });
      } catch {
        template = null; // templateId dạng chuỗi lạ — tra tiếp theo chuỗi bên dưới
      }
      if (!template) {
        template = await templates
          .findOne({ _id: String(game.templateId) })
          .catch(() => null);
      }
      if (!isMismatchedTemplate(game, template, target)) continue;

      const questionCount = await questions
        .countDocuments({ gameId: { $in: [String(game._id), game._id] } })
        .catch(() => 0);

      if (questionCount > 0) {
        await games.updateOne(
          { _id: game._id },
          {
            $set: {
              gameMode: "quiz",
              questionsCount: questionCount,
              updatedAt: now,
            },
            $unset: { templateId: "", template: "", config: "" },
          }
        );
      } else {
        await games.updateOne(
          { _id: game._id },
          {
            $set: {
              name: target.contentName,
              gameMode: "custom",
              questionsCount: 0,
              updatedAt: now,
            },
            $unset: { template: "" },
          }
        );
      }
      fixed++;
    }
  }
  return fixed;
}
