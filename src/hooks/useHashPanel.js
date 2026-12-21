// useHashPanel.js — đồng bộ panel đang mở với ĐOẠN ĐƯỜNG DẪN trong hash:
//
//   #/profile/sec-outfit        panel thường
//   #/profile/sec-outfit/pet    đuôi /pet = modal Tùy chỉnh Thú cưng
//                               (useProfileVm quản — hook này giữ nguyên)
//   #/kid-dashboard/x-tasks     khám phá nhanh nhúng trong trang Bé
//
// Nguyên chốt 2026-12-10: URL theo dạng /#/profile/{tên panel}, KHÔNG
// truyền query param nữa (bỏ hẳn ?panel=). Link cũ ?panel=<id> (&pet=1)
// vẫn đọc được và tự viết lại thành dạng đường dẫn ngay khi mở trang.
//
// - Khởi tạo + hashchange (back/forward, dán link): đọc đoạn sau base;
//   giá trị lạ/không hợp lệ → rơi về `fallback`.
// - setValue: viết lại URL bằng history.replaceState — KHÔNG phát
//   hashchange (tránh useRoute cuộn lên đầu trang), KHÔNG thêm mục
//   history cho mỗi lần đổi panel, giữ nguyên base đang đứng (/profile
//   hay /kid-dashboard) và đuôi /pet khi panel là sec-outfit.
import { useCallback, useEffect, useState } from "react";

function parseHash() {
  const raw = (window.location.hash || "").replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  const segs = path.split("/").filter(Boolean);
  return {
    base: segs[0] ? `/${segs[0]}` : "/profile",
    panel: segs[1] || null,
    sub: segs[2] || null,
    query: new URLSearchParams(query),
  };
}

export function useHashPanel(validValues, fallback, aliases = {}) {
  // Nối danh sách hợp lệ thành một khoá ổn định để callback đọc URL không
  // phải tạo lại mỗi render dù caller truyền mảng mới.
  const validKey = validValues.join("|");
  const isValid = useCallback(
    (v) => !!v && validKey.split("|").includes(v),
    [validKey],
  );
  // Panel cũ đã gỡ (vd x-leaderboard) → panel thay thế, link cũ không vỡ.
  const aliasKey = JSON.stringify(aliases);

  const read = useCallback(() => {
    const { panel, query } = parseHash();
    const aliasMap = JSON.parse(aliasKey);
    if (isValid(panel)) return panel;
    if (isValid(aliasMap[panel])) return aliasMap[panel];
    const legacy = query.get("panel"); // link cũ ?panel=<id>
    if (isValid(legacy)) return legacy;
    if (isValid(aliasMap[legacy])) return aliasMap[legacy];
    return fallback;
  }, [isValid, fallback, aliasKey]);

  const [value, setValueState] = useState(read);

  // Viết URL chuẩn dạng đường dẫn cho panel `next`. Đuôi /pet chỉ giữ khi
  // panel là sec-overview (modal thú cưng đang mở; link cũ sec-outfit cũng giữ đuôi) — kể cả link cũ ?pet=1
  // được chuyển thành đuôi /pet; param panel/pet cũ bị gỡ khỏi query.
  const writeUrl = useCallback((next) => {
    const { base, sub, query } = parseHash();
    const keepPet =
      (next === "sec-overview" || next === "sec-outfit") && (sub === "pet" || query.get("pet") === "1");
    query.delete("panel");
    query.delete("pet");
    const qs = query.toString();
    const target =
      `#${base}/${next}${keepPet ? "/pet" : ""}${qs ? `?${qs}` : ""}`;
    if (window.location.hash !== target) {
      window.history.replaceState(null, "", target);
    }
  }, []);

  // Chuẩn hoá URL ngay khi mở trang: link cũ ?panel=…, /profile trơn hay
  // panel lạ đều thành /#/profile/{panel} đúng panel đang hiện.
  useEffect(() => {
    writeUrl(read());
    // Chỉ chạy một lần lúc mount — đổi panel sau đó đi qua setValue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const sync = () => setValueState(read());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [read]);

  const setValue = useCallback(
    (next) => {
      setValueState(next);
      writeUrl(next);
    },
    [writeUrl],
  );

  return [value, setValue];
}

export default useHashPanel;
