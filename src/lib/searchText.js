/**
 * searchText — so khớp tìm kiếm không phân biệt hoa thường và dấu tiếng Việt,
 * dùng chung cho các ô tìm kiếm ở trang quản lý và trang chủ học sinh.
 *
 * matchesQuery("thiep cuoi", item.label, item.id) → true với "Thiệp cưới".
 *
 * Khớp theo TỪNG TỪ (mọi từ trong câu tìm đều phải xuất hiện, không bắt
 * buộc đúng thứ tự/cụm liên tục) thay vì nguyên cụm: tìm "Giải Mã Mật
 * Thư Đồng Đội" vẫn ra thẻ "Giải Mã Mật Thư" — "đồng đội"/"cùng nhau"/
 * "coop" là hậu tố chế độ chơi, bé hay gõ thêm dù tên thẻ không có.
 * Chỉ bỏ hậu tố alias khi phần còn lại vẫn khớp; tìm riêng "đồng đội"
 * thì vẫn khớp theo nghĩa đen (trang chủ gắn alias này vào haystack
 * của thẻ coop nên tìm vậy ra đúng các game chơi cùng nhau).
 */
export function foldText(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/** Chuẩn hoá về các từ [a-z0-9] đã bỏ dấu: "Co-op!" → ["co", "op"]. */
function tokensOf(s) {
  return foldText(s).split(/[^a-z0-9]+/).filter(Boolean);
}

export function matchesQuery(query, ...texts) {
  const qTokens = tokensOf(query);
  if (qTokens.length === 0) return true;
  // Gộp mọi trường đem so khớp thành một haystack: từ khoá có thể nằm
  // rải ở tên + môn + mô tả, không nhất thiết cùng một trường.
  const hayTokens = tokensOf(texts.join(" "));
  if (!hayTokens.length) return false;
  const haySet = new Set(hayTokens);
  // Khớp theo TỪ NGUYÊN VẸN, không khớp chuỗi con: trước đây
  // haystack.includes("me") đúng với mọi thẻ chứa "game"/"mẹ…" nên tìm
  // "mê cung" ra cả game không chứa cụm đó. Từ dài (>=4) cho khớp tiền tố
  // để bé gõ dở ("kham pha" / "kha") vẫn ra, từ ngắn bắt buộc nguyên vẹn.
  // Sai chính tả 1 ký tự (thêm/thiếu/thay/đảo) cho từ dài: "timm"→"tim",
  // "tron" gõ "tronn" vẫn ra Trốn Tìm. Chỉ khoảng cách sửa = 1, không
  // nới lỏng hơn để tránh khớp bừa.
  const near = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  };
  const tokenPresent = (t) =>
    haySet.has(t) ||
    (t.length >= 4 && hayTokens.some((h) => h.startsWith(t))) ||
    (t.length >= 4 && hayTokens.some((h) => near(t, h)));
  const allPresent = (tokens) => tokens.every(tokenPresent);
  if (allPresent(qTokens)) return true;
  // Bỏ hậu tố alias coop rồi khớp lại phần lõi (vd "... Đồng Đội"). Chỉ bỏ
  // CỤM alias ("đồng đội", "cùng nhau") hoặc từ alias đứng riêng
  // (coop/team) — không bỏ từng từ lẻ: "cung" trong "mê cung" là từ thật,
  // bỏ nó khiến mọi thẻ chứa "mẹ" đều khớp tìm kiếm "mê cung".
  const core = [...qTokens];
  for (const phrase of [["dong", "doi"], ["cung", "nhau"], ["co", "op"]]) {
    const i = core.findIndex((t, j) => t === phrase[0] && core[j + 1] === phrase[1]);
    if (i >= 0) core.splice(i, 2);
  }
  const core2 = core.filter((t) => t !== "coop" && t !== "team");
  return core2.length > 0 && core2.length < qTokens.length && allPresent(core2);
}
