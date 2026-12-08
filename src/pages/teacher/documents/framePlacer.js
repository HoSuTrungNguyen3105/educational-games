// framePlacer.js — Chế độ "đặt phần tử" trong khung Xem trước A4 của
// Document Studio: phần tử thư viện đang chọn hiện dạng bóng mờ (ghost)
// chạy theo chuột giữa các phần tử cấp 1 của trang, giáo viên di chuột
// tới vị trí muốn chèn rồi bấm để chốt — thay cho cách chèn tại con trỏ
// trong khung mã (con trỏ chưa đặt thì phần tử rơi lên đầu tài liệu).
//
// iframe preview không chạy script (sandbox) nhưng trang cha truy cập
// được contentDocument (allow-same-origin) — cùng cơ chế frameReveal
// dùng để bôi xanh phần tử. Vị trí chốt được báo ra ngoài bằng CHỈ SỐ
// phần tử cấp 1 (0 = trước phần tử đầu, n = sau phần tử cuối); phía
// editor tự ánh xạ chỉ số đó sang vị trí trong mã nguồn/khối JSON.
import { useEffect, useRef } from "react";

const PLACE_STYLE_ID = "ds-place-style";
const PLACE_CSS = `
  .ds-place-ghost {
    outline: 2px dashed rgba(37, 99, 235, 0.85);
    outline-offset: 3px;
    background: rgba(37, 99, 235, 0.06);
    opacity: 0.75;
    pointer-events: none;
    border-radius: 4px;
  }
  .ds-place-clickable, .ds-place-clickable * { cursor: copy !important; }
`;

function ensureStyle(doc) {
  if (!doc || doc.getElementById(PLACE_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = PLACE_STYLE_ID;
  style.textContent = PLACE_CSS;
  (doc.head || doc.documentElement).appendChild(style);
}

export function useFramePlacer(frameRef, { active, snippetHtml, onPlace }) {
  const placeRef = useRef(onPlace);
  placeRef.current = onPlace;
  const snippetRef = useRef(snippetHtml);
  snippetRef.current = snippetHtml;

  useEffect(() => {
    if (!active) return undefined;
    let doc = null;
    let ghost = null;
    let currentIndex = -1;
    let timer = null;
    let disposed = false;

    const pageEl = () => (doc ? doc.querySelector(".doc-page") || doc.body : null);
    const kidsOf = (page) => Array.from(page.children).filter((k) => k !== ghost);

    const boundaryIndex = (e) => {
      const page = pageEl();
      if (!page) return 0;
      const kids = kidsOf(page);
      if (!kids.length) return 0;
      const hit = doc.elementFromPoint(e.clientX, e.clientY);
      const child = kids.find((k) => k === hit || k.contains(hit));
      if (!child) {
        const first = kids[0].getBoundingClientRect();
        return e.clientY < first.top + first.height / 2 ? 0 : kids.length;
      }
      const rect = child.getBoundingClientRect();
      const idx = kids.indexOf(child);
      return e.clientY <= rect.top + rect.height / 2 ? idx : idx + 1;
    };

    const moveGhost = (idx) => {
      const page = pageEl();
      if (!page) return;
      if (!ghost) {
        ghost = doc.createElement("div");
        ghost.className = "ds-place-ghost";
        ghost.innerHTML = snippetRef.current || "";
      }
      const kids = kidsOf(page);
      if (idx >= kids.length) page.appendChild(ghost);
      else page.insertBefore(ghost, kids[idx]);
      currentIndex = idx;
    };

    const onMove = (e) => {
      const idx = boundaryIndex(e);
      if (idx !== currentIndex) moveGhost(idx);
    };
    const onClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      placeRef.current?.(boundaryIndex(e));
    };
    const detach = () => {
      if (!doc) return;
      doc.removeEventListener("mousemove", onMove);
      doc.removeEventListener("click", onClick, true);
      doc.documentElement?.classList.remove("ds-place-clickable");
      ghost?.remove();
      ghost = null;
      currentIndex = -1;
    };
    const attach = () => {
      const nextDoc = frameRef.current?.contentDocument;
      if (!nextDoc || !nextDoc.body) return false;
      if (doc === nextDoc) return true;
      detach();
      doc = nextDoc;
      ensureStyle(doc);
      doc.addEventListener("mousemove", onMove);
      doc.addEventListener("click", onClick, true);
      doc.documentElement?.classList.add("ds-place-clickable");
      return true;
    };

    let tries = 0;
    const tick = () => {
      if (disposed) return;
      if (!attach() && tries < 12) {
        tries += 1;
        timer = setTimeout(tick, 120);
      }
    };
    tick();
    const frame = frameRef.current;
    frame?.addEventListener?.("load", tick);
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      frame?.removeEventListener?.("load", tick);
      detach();
    };
  }, [active, frameRef]);
}
