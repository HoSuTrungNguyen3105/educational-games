import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import LessonCanvas from "../../../components/studio/LessonCanvas.jsx";

// PageStrip — dải trang phía dưới editor (§5.6 đặc tả): thumbnail render
// bằng CHÍNH LessonCanvas ở chế độ tĩnh nên hình thu nhỏ không bao giờ
// lệch với trang thật. Thao tác: chọn, thêm, nhân bản, xoá, đổi tên
// (gõ vào ô tên, chốt khi Enter/blur), sắp xếp bằng nút trái/phải.

function PageTitleInput({ value, onCommit }) {
  const [text, setText] = useState(value || "");
  const [focused, setFocused] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (!focused) setText(value || "");
  }
  const commit = () => {
    setFocused(false);
    if (text.trim() !== (value || "").trim()) onCommit(text);
  };
  return (
    <input
      value={text}
      onFocus={() => setFocused(true)}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      onClick={(e) => e.stopPropagation()}
      className="edu-min-w-0-179d12 edu-flex-1 edu-bg-transparent edu-text-12px edu-font-semibold edu-text-ink edu-outline-none edu-border-b edu-border-transparent edu-focus-border-2f6fed edu-px-0-5 edu-py-0-5"
      title="Tên trang — Enter để lưu"
    />
  );
}

function MiniBtn({ title, onClick, disabled, danger, children }) {
  return (
    <button type="button" title={title} disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="edu-w-6 edu-h-6 edu-shrink-0 edu-grid edu-place-items-center edu-rounded-md edu-border edu-border-e7d9be edu-bg-white edu-disabled-opacity-35 edu-hover-bg-f4f8ff"
      style={{ color: danger ? "#D64545" : "#1D2E4A" }}>
      {children}
    </button>
  );
}

export default function PageStrip({ ed, gameById }) {
  return (
    <div className="studio-pagestrip edu-shrink-0 edu-border-t edu-border-e7d9be edu-bg-fffbf2">
      <div className="studio-strip">
        {ed.pages.map((p, i) => (
          <div key={p.id} className="edu-w-168px edu-flex-none">
            <div
              className={`studio-strip-thumb ${ed.currentPage?.id === p.id ? "is-active" : ""}`}
              onClick={() => ed.selectPage(p.id)}
              title={p.title || `Trang ${i + 1}`}
            >
              <LessonCanvas page={p} gameById={gameById} mode="static" />
            </div>
            <div className="edu-mt-1-cc2c9a edu-flex edu-items-center edu-gap-1">
              <span className="edu-text-11px edu-font-bold edu-text-8a7c63">{i + 1}</span>
              <PageTitleInput value={p.title} onCommit={(t) => ed.renamePage(p.id, t)} />
            </div>
            <div className="edu-mt-0-5-f8e47d edu-flex edu-items-center edu-gap-1">
              <MiniBtn title="Chuyển sang trái" disabled={i === 0} onClick={() => ed.movePage(p.id, -1)}>
                <ChevronLeft className="edu-w-3-5 edu-h-3-5" />
              </MiniBtn>
              <MiniBtn title="Chuyển sang phải" disabled={i === ed.pages.length - 1} onClick={() => ed.movePage(p.id, 1)}>
                <ChevronRight className="edu-w-3-5 edu-h-3-5" />
              </MiniBtn>
              <MiniBtn title="Nhân bản trang" onClick={() => ed.duplicatePage(p.id)}>
                <Copy className="edu-w-3-5 edu-h-3-5" />
              </MiniBtn>
              <MiniBtn title="Xoá trang" danger disabled={ed.pages.length <= 1} onClick={() => ed.removePage(p.id)}>
                <Trash2 className="edu-w-3-5 edu-h-3-5" />
              </MiniBtn>
            </div>
          </div>
        ))}
        <button type="button" onClick={ed.addPage}
          className="edu-flex-none edu-w-104px edu-rounded-10px edu-border-2 edu-border-dashed edu-border-c9bba0 edu-text-8a7c63 edu-hover-border-2f6fed edu-hover-text-2f6fed edu-transition edu-flex edu-flex-col edu-items-center edu-justify-center edu-gap-1 edu-self-start"
          style={{ height: 94 }}>
          <Plus className="edu-w-6 edu-h-6" />
          <span className="edu-text-12px edu-font-semibold">Thêm trang</span>
        </button>
      </div>
    </div>
  );
}
