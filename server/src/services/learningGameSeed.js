/**
 * Seed game học tập solo (đợt 12/12/2026) — cùng cơ chế coopGameSeed:
 * chạy trong heavy-init của db.js, upsert idempotent template
 * fileName "learning/<slug>.html" (playMode "solo", HTML đóng gói cùng
 * frontend — xem src/games/learning/index.js) + game code
 * "<slug>--learn" (playMode "solo", gameMode "custom" vì game tự sinh
 * nội dung). Đã có thì chỉ đồng bộ metadata, không đụng lượt chơi/status.
 */

import { nameKey } from "../utils/textFold.js";

const LEARNING_GAMES = [
  {
    slug: "river-mountain",
    name: "Sông Núi Việt Nam",
    description: "Ghép sông và núi nổi tiếng của Việt Nam với đúng miền Bắc – Trung – Nam trên bản đồ.",
    subject: "Địa lý",
    topic: "Sông núi ba miền",
    category: "geography",
    ring: "#0284c7",
  },
  {
    slug: "young-heroes",
    name: "Anh Hùng Nhí Lịch Sử",
    description: "Sắp xếp các anh hùng và sự kiện lịch sử Việt Nam theo đúng thứ tự thời gian.",
    subject: "Lịch sử",
    topic: "Anh hùng dân tộc qua các thời kỳ",
    category: "history",
    ring: "#b45309",
  },
  {
    slug: "body-explorer",
    name: "Khám Phá Cơ Thể Người",
    description: "Chạm đúng bộ phận trên hình cơ thể người và học chức năng của từng cơ quan.",
    subject: "Khoa học",
    topic: "Các bộ phận cơ thể người",
    category: "science",
    ring: "#db2777",
  },
  {
    slug: "music-notes",
    name: "Nốt Nhạc Vui",
    description: "Nhìn nốt trên khuông nhạc, nghe âm thanh và chạm đúng phím đàn Đồ Rê Mi Fa Sol La Si.",
    subject: "Âm nhạc",
    topic: "Nốt nhạc Đồ Rê Mi Fa Sol La Si",
    category: "music",
    ring: "#7c3aed",
  },
  {
    slug: "color-mixer",
    name: "Pha Màu Họa Sĩ Nhí",
    description: "Chạm giọt màu để pha màu thật: đỏ + vàng = cam, vàng + xanh dương = xanh lá…",
    subject: "Mỹ thuật",
    topic: "Pha màu cơ bản",
    category: "art",
    ring: "#ea580c",
  },
  {
    slug: "safety-kids",
    name: "Kỹ Năng An Toàn",
    description: "Xử lý tình huống an toàn: người lạ, giao thông, cháy, điện, nước và mạng internet.",
    subject: "Kỹ năng sống",
    topic: "An toàn cho trẻ em",
    category: "life-skills",
    ring: "#16a34a",
  },
  {
    slug: "coding-thinking",
    name: "Tư Duy Lập Trình Nhí",
    description: "Xếp chuỗi lệnh mũi tên để điều khiển robot đi tới ngôi sao, tránh chướng ngại vật.",
    subject: "Tin học",
    topic: "Lập trình kéo thả lệnh cho robot",
    category: "coding",
    ring: "#0891b2",
  },
  {
    slug: "idiom-quest",
    name: "Thành Ngữ Việt Nam",
    description: "Điền từ còn thiếu vào thành ngữ, tục ngữ quen thuộc và học ý nghĩa của chúng.",
    subject: "Tiếng Việt",
    topic: "Thành ngữ, tục ngữ",
    category: "language",
    ring: "#b91c1c",
  },
  {
    slug: "geometry-fun",
    name: "Hình Học Vui",
    description: "Đếm cạnh, đếm góc vuông và gọi tên các hình học qua hình vẽ SVG sinh động.",
    subject: "Toán",
    topic: "Hình học: cạnh, góc, tên hình",
    category: "math",
    ring: "#2563eb",
  },
  {
    slug: "english-space",
    name: "Tiếng Anh Vũ Trụ & Thời Tiết",
    description: "Nghe phát âm, nhìn hình và chọn từ tiếng Anh về vũ trụ, thời tiết.",
    subject: "Tiếng Anh",
    topic: "Từ vựng vũ trụ và thời tiết",
    category: "english",
    ring: "#4338ca",
  },
];

export async function ensureLearningGames(database) {
  const templates = database.collection("templates");
  const games = database.collection("games");
  const subjects = database.collection("subjects");
  const now = new Date().toISOString();
  let created = 0;

  for (const g of LEARNING_GAMES) {
    const fileName = `learning/${g.slug}.html`;
    // Chống trùng khi seed (phần 11): đã có mẫu KHÁC fileName nhưng trùng
    // tên chuẩn hoá không dấu và đang có nội dung thật → cảnh báo + bỏ
    // qua mục seed này, KHÔNG tạo mẫu trùng, KHÔNG ghi đè mẫu của admin.
    // Bản ghi mất fileName/htmlUrl (sự cố 20/12) kể cả khi tên khác dấu
    // thì khôi phục đúng bản đó theo _id.
    const allTemplates = await templates
      .find({}, { projection: { name: 1, fileName: 1, htmlUrl: 1 } }).toArray();
    const hasOwn = allTemplates.some((t) => t.fileName === fileName);
    const sameName = allTemplates
      .filter((t) => nameKey(t.name) === nameKey(g.name) && t.fileName !== fileName);
    const conflict = sameName.find((t) => String(t.htmlUrl || "").trim() || String(t.fileName || "").trim());
    if (conflict && hasOwn) {
      // Mẫu seed đã có: vẫn đồng bộ như cũ, chỉ cảnh báo bản trùng để
      // admin xử lý ở báo cáo — không chặn seed, không đụng bản trùng.
      console.warn(`[seed] "${g.name}": có mẫu trùng tên (không dấu) "${conflict.name}" ngoài mẫu seed — để admin xử lý, seed không tự gộp/xoá.`);
    } else if (conflict) {
      console.warn(`[seed] Bỏ qua "${g.name}": đã có mẫu trùng tên (không dấu) "${conflict.name}" ` +
        `(fileName=${conflict.fileName || "—"}). Kiểm tra ở báo cáo dữ liệu trùng/mồ côi, seed không tự gộp/xoá.`);
      continue;
    }
    const recover = hasOwn ? null : (sameName[0] || null);
    if (sameName.length > 1) {
      console.warn(`[seed] "${g.name}": có ${sameName.length} mẫu trống trùng tên, chỉ khôi phục một bản — phần còn lại để admin xử lý.`);
    }
    const tpl = await templates.findOneAndUpdate(
      recover ? { _id: recover._id } : { $or: [{ fileName }, { name: g.name, htmlUrl: "", fileName: "" }] },
      {
        $set: {
          name: g.name,
          description: g.description,
          type: "play-to-learn",
          category: g.category,
          ring: g.ring,
          fileName,
          htmlUrl: "",
          // KHÔNG $set thumbnail: ảnh admin đã gắn phải sống qua restart.
          playMode: "solo",
          updatedAt: now,
        },
        $setOnInsert: { version: 1, status: "published", thumbnail: "", createdAt: now },
      },
      { upsert: !recover, returnDocument: "after" }
    );

    // Môn khớp cả khi DB khác dấu ("Toan" vs "Toán"), không tạo môn mới.
    const subjectDoc = await subjects.findOne({ name: g.subject }).catch(() => null)
      || (await subjects.find({}, { projection: { name: 1 } }).toArray().catch(() => []))
        .find((x) => nameKey(x.name) === nameKey(g.subject)) || null;
    const code = `${g.slug}--learn`;
    const existing = await games.findOne({ code });
    if (!existing) {
      // Game khác code nhưng trùng tên chuẩn hoá → không nhân bản game
      // cùng tên; cảnh báo để admin xem ở báo cáo dữ liệu trùng/mồ côi.
      const nameDup = (await games.find({}, { projection: { name: 1, code: 1 } }).toArray())
        .find((x) => x.code !== code && nameKey(x.name) === nameKey(g.name));
      if (nameDup) {
        console.warn(`[seed] Bỏ qua tạo game "${g.name}": đã có game trùng tên (không dấu) code=${nameDup.code || "—"}. Seed không tự gộp/xoá.`);
        continue;
      }
    }
    if (!existing) {
      await games.insertOne({
        name: g.name,
        description: g.description,
        subject: g.subject,
        subjectId: subjectDoc ? String(subjectDoc._id) : null,
        topic: g.topic,
        language: "vi",
        templateId: tpl._id,
        type: "play-to-learn",
        gameMode: "custom",
        playMode: "solo",
        deliveryMode: "online",
        status: "published",
        questionsCount: 0,
        playersCount: 0,
        code,
        config: null,
        createdAt: now,
        updatedAt: now,
      });
      created++;
    } else if (String(existing.templateId || "") !== String(tpl._id)) {
      await games.updateOne(
        { _id: existing._id },
        { $set: { templateId: tpl._id, updatedAt: now } }
      );
    }
  }
  return created;
}
