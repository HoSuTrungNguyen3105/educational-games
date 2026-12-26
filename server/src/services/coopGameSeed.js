/**
 * Seed game coop (học sinh + phụ huynh chơi cùng nhau trên 2 máy).
 *
 * Trước đây 4 file HTML trong src/games/coop/ không được nối vào hệ
 * thống: không template, không game trong DB nên không xuất hiện ở
 * trang chủ/danh mục. Hàm này chạy trong heavy-init của db.js mỗi lần
 * server khởi động, upsert idempotent:
 *   - template khớp theo fileName "coop/<slug>.html" (playMode "coop",
 *     HTML đóng gói cùng frontend — xem src/games/coop/index.js)
 *   - game khớp theo code "<slug>--coop" (playMode "classroom" để vào
 *     phòng chờ + hiện nút "Mời bố/mẹ chơi cùng", gameMode "custom"
 *     vì game tự sinh nội dung, không dùng ngân hàng câu hỏi)
 * Chỉ tạo khi chưa có; đã có thì chỉ đồng bộ metadata hiển thị, không
 * đụng số lượt chơi/trạng thái admin đã chỉnh (status giữ nguyên).
 */

import { nameKey } from "../utils/textFold.js";

const COOP_GAMES = [
  {
    slug: "quiz-coop",
    name: "Quiz Co-op — Trả Lời Cùng Nhau",
    description: "Hai người cùng trả lời câu hỏi, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Đố vui cùng nhau",
    category: "quiz",
    ring: "#6C63FF",
  },
  {
    slug: "math-coop",
    name: "Giải Toán Cùng Nhau",
    description: "Cùng nhau giải toán theo lượt, cả hai cùng đúng mới qua câu. Mời bố/mẹ chơi cùng trên máy khác.",
    subject: "Toán",
    topic: "Tính nhẩm cùng nhau",
    category: "math",
    ring: "#1B998B",
  },
  {
    slug: "memory-team",
    name: "Memory Team — Ghi Nhớ Đồng Đội",
    description: "Lật thẻ ghi nhớ theo lượt, tìm đủ các cặp cùng đồng đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Trí nhớ",
    category: "memory",
    ring: "#E4572E",
  },
  {
    slug: "noi-tu-coop",
    name: "Nối Từ Co-op — Thách Thức Từ Vựng",
    description: "Nối từ theo lượt với đồng đội, giữ mạng và tích điểm. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Việt",
    topic: "Từ vựng",
    category: "language",
    ring: "#F4B942",
  },
  {
    slug: "english-coop",
    name: "Đố Vui Tiếng Anh Cùng Nhau",
    description: "Hai người cùng trả lời câu hỏi tiếng Anh, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Anh",
    topic: "Từ vựng cùng nhau",
    category: "quiz",
    ring: "#3A86FF",
  },
  {
    slug: "count-coop",
    name: "Đếm Số Đồng Đội",
    description: "Cùng nhau đếm đồ vật thật nhanh và đúng, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Đếm số",
    category: "math",
    ring: "#06D6A0",
  },
  {
    slug: "picture-coop",
    name: "Đoán Hình Cùng Nhau",
    description: "Nhìn hình và cùng đoán đó là gì, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Đoán hình",
    category: "quiz",
    ring: "#FF70A6",
  },
  {
    slug: "sequence-coop",
    name: "Nối Dãy Đồng Đội",
    description: "Tìm số tiếp theo của dãy số cùng đồng đội, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Quy luật dãy số",
    category: "math",
    ring: "#8338EC",
  },
  {
    slug: "draw-coop",
    name: "Vẽ Đoán Đồng Đội",
    description: "Một bạn vẽ, một bạn đoán, đổi vai mỗi vòng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Vẽ và đoán",
    category: "drawing",
    ring: "#DB2777",
  },
  {
    slug: "tangram-coop",
    name: "Xếp Hình Đồng Đội",
    description: "Thay phiên xếp mảnh lấp đầy hình mẫu cùng đồng đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Hình học",
    category: "puzzle",
    ring: "#0284C7",
  },
  {
    slug: "treasure-coop",
    name: "Săn Kho Báu Đồng Đội",
    description: "Thay phiên đào tìm 3 kho báu, nghe gợi ý nóng lạnh. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Khám phá",
    category: "adventure",
    ring: "#B45309",
  },
  {
    slug: "rhythm-coop",
    name: "Nhịp Điệu Đồng Đội",
    description: "Nhớ chuỗi âm thanh và thay phiên bấm lại cùng đồng đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Âm nhạc và trí nhớ",
    category: "music",
    ring: "#7C3AED",
  },
  {
    slug: "tower-coop",
    name: "Xây Tháp Đồng Đội",
    description: "Thay phiên thả khối xây tháp 10 tầng cùng đồng đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Khéo léo",
    category: "arcade",
    ring: "#EA580C",
  },
  {
    slug: "cipher-coop",
    name: "Giải Mã Mật Thư",
    description: "Mỗi bạn giữ một nửa manh mối, ghép lại để phá mã từ tiếng Anh. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Anh",
    topic: "Giải mã từ vựng",
    category: "language",
    ring: "#334155",
  },
  {
    slug: "lab-coop",
    name: "Phòng Thí Nghiệm Chung",
    description: "Hai nhà khoa học nhí cùng đọc gợi ý và chọn đúng bộ nguyên liệu cho mỗi thí nghiệm vui. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Khoa học",
    topic: "Thí nghiệm vui",
    category: "science",
    ring: "#0E7490",
  },
  {
    slug: "vietnam-map-coop",
    name: "Thám Hiểm Bản Đồ Việt Nam",
    description: "Hai bạn cùng đọc manh mối địa danh và đoán đúng tỉnh/thành phố trên bản đồ Việt Nam. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Địa lý",
    topic: "Bản đồ Việt Nam",
    category: "geography",
    ring: "#B91C1C",
  },
  {
    slug: "astro-coop",
    name: "Nhà Thiên Văn Đồng Đội",
    description: "Hai nhà thiên văn nhí cùng trả lời câu hỏi về hành tinh, Mặt Trời và ngôi sao. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Khoa học",
    topic: "Vũ trụ và hành tinh",
    category: "science",
    ring: "#1E3A8A",
  },
  {
    slug: "plant-doctor-coop",
    name: "Bác Sĩ Cây Xanh",
    description: "Hai bác sĩ cây cùng khám triệu chứng và chọn cách chăm sóc cây đúng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Khoa học",
    topic: "Chăm sóc cây trồng",
    category: "science",
    ring: "#15803D",
  },
  {
    slug: "fraction-chef-coop",
    name: "Đầu Bếp Phân Số",
    description: "Hai đầu bếp nhí cùng tính phân số để đong đúng nguyên liệu làm bánh. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Phân số",
    category: "math",
    ring: "#C2410C",
  },
  {
    slug: "animal-rescue-coop",
    name: "Giải Cứu Động Vật",
    description: "Hai bạn cùng đưa mỗi con vật về đúng nơi sống và chọn đúng món ăn cho chúng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Khoa học",
    topic: "Động vật và môi trường sống",
    category: "science",
    ring: "#0F766E",
  },
  {
    slug: "letter-detective-coop",
    name: "Thám Tử Chữ Cái",
    description: "Mỗi thám tử giữ một nửa manh mối, ghép lại để tìm từ viết đúng chính tả và câu đúng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Việt",
    topic: "Chính tả và ngữ pháp",
    category: "language",
    ring: "#BE185D",
  },
  {
    slug: "bridge-coop",
    name: "Thợ Xây Cầu",
    description: "Hai thợ xây thay phiên chọn dầm 2, 3, 4 mét để bắc cầu vừa khít qua sông, luyện cộng và ước lượng độ dài. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Hình học và độ dài",
    category: "puzzle",
    ring: "#92400E",
  },
  {
    slug: "duet-coop",
    name: "Nhạc Sĩ Nhí Song Tấu",
    description: "Hai nhạc sĩ nhí thay phiên đọc dãy nốt Đô Rê Mi và bấm đúng phím đàn để chơi hết bài hát. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Âm nhạc",
    topic: "Nốt nhạc Đô Rê Mi",
    category: "music",
    ring: "#7C3AED",
  },
  {
    slug: "robot-coop",
    name: "Kỹ Sư Robot",
    description: "Hai kỹ sư nhí thay phiên ra lệnh lên xuống trái phải, đưa robot tránh đá tới ngôi sao. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tin học",
    topic: "Lập trình điều hướng",
    category: "coding",
    ring: "#0369A1",
  },
  {
    slug: "hideandseek-coop",
    name: "Trốn Tìm Cùng Nhau",
    description: "Một bạn trốn trong 12 chỗ, bạn kia tìm trong 3 lượt với gợi ý nóng ấm lạnh, đổi vai mỗi vòng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Trốn tìm suy luận",
    category: "puzzle",
    ring: "#0F766E",
  },
  {
    slug: "opposite-coop",
    name: "Cặp Đôi Từ Trái Nghĩa",
    description: "Hai bạn thay phiên nhau lật thẻ để ghép các cặp từ trái nghĩa, cùng mở hết 3 bàn chơi. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Việt",
    topic: "Từ trái nghĩa",
    category: "language",
    ring: "#4338CA",
  },
  {
    slug: "clock-coop",
    name: "Đồng Hồ Đồng Đội",
    description: "Hai bạn thay phiên nhau đọc kim giờ, kim phút trên đồng hồ kim và chọn giờ đúng. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Xem đồng hồ",
    category: "math",
    ring: "#0891B2",
  },
];

export async function ensureCoopGames(database) {
  const templates = database.collection("templates");
  const games = database.collection("games");
  const subjects = database.collection("subjects");
  const now = new Date().toISOString();
  let created = 0;
  // Nạp một lần ngoài vòng lặp (trước đây mỗi game quét lại toàn bộ
  // templates/games/subjects → seed tranh CPU/heap với request đầu tiên).
  const allTemplates = await templates
    .find({}, { projection: { name: 1, fileName: 1, htmlUrl: 1 } }).toArray();
  const allGames = await games.find({}, { projection: { name: 1, code: 1 } }).toArray();
  const allSubjects = await subjects.find({}, { projection: { name: 1 } }).toArray().catch(() => []);

  for (const g of COOP_GAMES) {
    const fileName = `coop/${g.slug}.html`;
    // Chống trùng khi seed (phần 11): đã có mẫu KHÁC fileName nhưng trùng
    // tên chuẩn hoá không dấu và đang có nội dung thật → cảnh báo + bỏ
    // qua mục seed này, KHÔNG tạo mẫu trùng, KHÔNG ghi đè mẫu của admin.
    // Bản ghi mất fileName/htmlUrl (sự cố 20/12) kể cả khi tên khác dấu
    // thì khôi phục đúng bản đó theo _id.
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
          type: "play-to-win",
          category: g.category,
          ring: g.ring,
          fileName,
          htmlUrl: "",
          // KHÔNG $set thumbnail: ảnh admin đã gắn phải sống qua restart.
          playMode: "coop",
          updatedAt: now,
        },
        $setOnInsert: { version: 1, status: "published", thumbnail: "", createdAt: now },
      },
      { upsert: !recover, returnDocument: "after" }
    );

    // subjectId suy từ tên môn nếu môn đã có trong DB (giống gameService).
    // Môn khớp cả khi DB khác dấu ("Toan" vs "Toán"), không tạo môn mới.
    const subjectDoc = allSubjects.find((x) => x.name === g.subject)
      || allSubjects.find((x) => nameKey(x.name) === nameKey(g.subject)) || null;
    const code = `${g.slug}--coop`;
    const existing = await games.findOne({ code });
    if (!existing) {
      // Game khác code nhưng trùng tên chuẩn hoá → không nhân bản game
      // cùng tên; cảnh báo để admin xem ở báo cáo dữ liệu trùng/mồ côi.
      const nameDup = allGames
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
        type: "play-to-win",
        gameMode: "custom",
        playMode: "classroom",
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
      allGames.push({ name: g.name, code });
    } else if (String(existing.templateId || "") !== String(tpl._id)) {
      await games.updateOne(
        { _id: existing._id },
        { $set: { templateId: tpl._id, updatedAt: now } }
      );
    }
  }
  return created;
}
