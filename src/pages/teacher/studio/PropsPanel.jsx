import { useState } from "react";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Copy, ImagePlus, Plus, Trash2,
} from "lucide-react";
import { uid } from "../../../services/api.js";
import { clampGeo } from "../../../hooks/useLessonEditor.js";
import { thumbnailForGame } from "../../../lib/gameThumbnail.js";
import { PAGE_BACKGROUNDS } from "../../../components/studio/pageBackgrounds.jsx";
import { DECOR_EMOJIS } from "./pageTemplates.js";

// PropsPanel — panel thuộc tính bên phải (§5.5 đặc tả).
//   • Chưa chọn phần tử → thông tin bài học (tiêu đề/môn/lớp/mô tả/mục tiêu).
//   • Đã chọn → thuộc tính theo loại phần tử + khối hình học dùng chung.
// Gõ chữ dùng cơ chế transient của useLessonEditor (sửa liên tục, chốt
// một mốc history khi rời ô nhập) để undo không bị spam từng ký tự.

const TYPE_LABELS = {
  title: "Tiêu đề", text: "Đoạn văn", note: "Ghi chú",
  image: "Hình ảnh", question: "Câu hỏi", game: "Trò chơi", decor: "Trang trí",
  simulation: "Mô phỏng",
};

/** Ô nhập số: hiện text cục bộ, sửa transient, chốt khi blur/Enter.
 *  Đồng bộ giá trị ngoài vào ô bằng pattern chỉnh-state-trong-render
 *  (giống usePagedList), chỉ khi ô không có focus. */
function NumField({ label, value, onValue }) {
  const [text, setText] = useState(() => String(value ?? ""));
  const [focused, setFocused] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (!focused) setText(String(value ?? ""));
  }
  return (
    <label className="edu-block edu-min-w-0-179d12">
      <span className="studio-field-label" style={{ margin: "0 0 3px" }}>{label}</span>
      <input type="number" className="studio-field" value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); onValue(text === "" ? null : Number(text), true); }}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(n)) onValue(n, false);
        }}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
    </label>
  );
}

function GeometryFields({ ed, el }) {
  const setGeo = (key) => (v, commit) => {
    if (v !== null && Number.isFinite(v)) {
      if (key === "z") ed.patchElement(el.id, { z: Math.max(0, Math.round(v)) }, true);
      else ed.patchElement(el.id, clampGeo({ x: el.x, y: el.y, w: el.w, h: el.h, [key]: v }, el), true);
    }
    if (commit) ed.endTransient();
  };
  return (
    <div>
      <span className="studio-field-label">Vị trí & kích thước (canvas 1280×720)</span>
      <div className="edu-grid edu-grid-cols-2 edu-gap-2">
        <NumField label="X" value={el.x} onValue={setGeo("x")} />
        <NumField label="Y" value={el.y} onValue={setGeo("y")} />
        <NumField label="Rộng" value={el.w} onValue={setGeo("w")} />
        <NumField label="Cao" value={el.h} onValue={setGeo("h")} />
        <NumField label="Lớp (z)" value={el.z ?? 0} onValue={setGeo("z")} />
      </div>
    </div>
  );
}

function TextFields({ ed, el, rows = 4 }) {
  const p = el.props;
  const setProps = (patch, transient = false) => ed.patchElementProps(el.id, patch, transient);
  return (
    <div>
      <span className="studio-field-label">Nội dung</span>
      <textarea className="studio-field" rows={rows} value={p.text || ""}
        onChange={(e) => setProps({ text: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <div className="edu-grid edu-grid-cols-2 edu-gap-2">
        <NumField label="Cỡ chữ (8–120)" value={p.fontSize ?? ""}
          onValue={(v, commit) => {
            if (v !== null && Number.isFinite(v)) setProps({ fontSize: Math.min(120, Math.max(8, Math.round(v))) }, true);
            if (commit) ed.endTransient();
          }} />
        <label className="edu-block edu-min-w-0-179d12">
          <span className="studio-field-label" style={{ margin: "0 0 3px" }}>Màu chữ</span>
          <span className="edu-flex edu-items-center edu-gap-1-5">
            <input type="color" value={p.color || "#1D2E4A"} className="edu-w-9 edu-h-9 edu-shrink-0 edu-rounded-lg edu-border edu-border-e7d9be edu-cursor-pointer edu-bg-white"
              onChange={(e) => setProps({ color: e.target.value }, true)}
              onBlur={() => ed.endTransient()} />
            <input className="studio-field" value={p.color || ""} placeholder="#1D2E4A"
              onChange={(e) => setProps({ color: e.target.value }, true)}
              onBlur={() => ed.endTransient()} />
          </span>
        </label>
      </div>
      <span className="studio-field-label">Căn lề</span>
      <div className="edu-flex edu-gap-1-5">
        {[{ v: "left", Icon: AlignLeft }, { v: "center", Icon: AlignCenter }, { v: "right", Icon: AlignRight }].map(({ v, Icon }) => (
          <button key={v} type="button" onClick={() => setProps({ align: v })}
            className="edu-flex-1 edu-py-2 edu-rounded-10px edu-border edu-grid edu-place-items-center edu-transition"
            style={{
              borderColor: (p.align || "left") === v ? "#2F6FED" : "#E7D9BE",
              background: (p.align || "left") === v ? "#F4F8FF" : "#fff",
              color: "#1D2E4A",
            }}>
            <Icon className="edu-w-4 edu-h-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

function ImageFields({ ed, el, onPickImage }) {
  const p = el.props;
  const setProps = (patch, transient = false) => ed.patchElementProps(el.id, patch, transient);
  return (
    <div>
      {p.imageUrl && (
        <img src={p.imageUrl} alt={p.alt || ""} className="edu-w-full edu-h-32 edu-object-cover edu-rounded-10px edu-border edu-border-e7d9be" />
      )}
      <button type="button" onClick={() => onPickImage(el.id)}
        className="edu-mt-2-2c9310 edu-w-full edu-inline-flex edu-items-center edu-justify-center edu-gap-2 edu-px-3 edu-py-2-5 edu-rounded-10px edu-font-semibold edu-text-13-5px edu-text-white"
        style={{ background: "#1B998B" }}>
        <ImagePlus className="edu-w-4 edu-h-4" /> Chọn ảnh từ thư viện
      </button>
      <span className="studio-field-label">URL ảnh</span>
      <input className="studio-field" value={p.imageUrl || ""} placeholder="https://…"
        onChange={(e) => setProps({ imageUrl: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Chú thích ảnh (alt)</span>
      <input className="studio-field" value={p.alt || ""}
        onChange={(e) => setProps({ alt: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
    </div>
  );
}

function QuestionFields({ ed, el }) {
  const p = el.props;
  const setProps = (patch, transient = false) => ed.patchElementProps(el.id, patch, transient);
  const options = Array.isArray(p.options) ? p.options : [];

  const switchType = (qtype) => {
    if (qtype === p.qtype) return;
    if (qtype === "fill") setProps({ qtype, options: [], correctAnswer: "" });
    else setProps({
      qtype,
      options: options.length ? options : [{ id: uid("opt"), content: "" }, { id: uid("opt"), content: "" }],
      correctAnswer: "",
    });
  };

  const patchOption = (optId, content) =>
    setProps({ options: options.map((o) => (o.id === optId ? { ...o, content } : o)) }, true);
  const removeOption = (optId) =>
    setProps({
      options: options.filter((o) => o.id !== optId),
      ...(p.correctAnswer === optId ? { correctAnswer: "" } : {}),
    });

  return (
    <div>
      <span className="studio-field-label">Loại câu hỏi</span>
      <div className="edu-flex edu-gap-1-5">
        {[{ v: "single", label: "Trắc nghiệm 1 đáp án" }, { v: "fill", label: "Điền từ" }].map(({ v, label }) => (
          <button key={v} type="button" onClick={() => switchType(v)}
            className="edu-flex-1 edu-px-2 edu-py-2 edu-rounded-10px edu-border edu-text-12-5px edu-font-semibold edu-transition"
            style={{
              borderColor: p.qtype === v ? "#2F6FED" : "#E7D9BE",
              background: p.qtype === v ? "#F4F8FF" : "#fff",
              color: "#1D2E4A",
            }}>
            {label}
          </button>
        ))}
      </div>

      <span className="studio-field-label">Nội dung câu hỏi</span>
      <textarea className="studio-field" rows={3} value={p.prompt || ""} placeholder="VD: 3 × 4 = ?"
        onChange={(e) => setProps({ prompt: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />

      {p.qtype === "single" ? (
        <div>
          <span className="studio-field-label">Đáp án — chọn nút tròn ở đáp án đúng</span>
          <div className="edu-space-y-1-5">
            {options.map((opt, i) => (
              <div key={opt.id} className="edu-flex edu-items-center edu-gap-1-5">
                <input type="radio" name={`correct-${el.id}`} className="edu-w-4 edu-h-4 edu-shrink-0 edu-accent-1b998b"
                  checked={p.correctAnswer === opt.id && !!p.correctAnswer}
                  onChange={() => setProps({ correctAnswer: opt.id })} />
                <input className="studio-field" value={opt.content} placeholder={`Đáp án ${i + 1}`}
                  onChange={(e) => patchOption(opt.id, e.target.value)}
                  onBlur={() => ed.endTransient()} />
                <button type="button" title="Xoá đáp án" onClick={() => removeOption(opt.id)}
                  className="edu-shrink-0 edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-text-d64545 edu-hover-bg-fdecec">
                  <Trash2 className="edu-w-4 edu-h-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" disabled={options.length >= 10}
            onClick={() => setProps({ options: [...options, { id: uid("opt"), content: "" }] })}
            className="edu-mt-2-2c9310 edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-1-5 edu-rounded-full edu-border edu-border-e7d9be edu-bg-white edu-text-12-5px edu-font-semibold edu-text-ink edu-disabled-opacity-40">
            <Plus className="edu-w-3-5 edu-h-3-5" /> Thêm đáp án
          </button>
          {!p.correctAnswer && <p className="edu-mt-2-2c9310 edu-text-12px edu-text-b45309">Chưa chọn đáp án đúng — sẽ không xuất bản được.</p>}
        </div>
      ) : (
        <div>
          <span className="studio-field-label">Đáp án đúng (chuỗi)</span>
          <input className="studio-field" value={p.correctAnswer || ""} placeholder="VD: 12"
            onChange={(e) => setProps({ correctAnswer: e.target.value }, true)}
            onBlur={() => ed.endTransient()} />
          <p className="edu-mt-1-5 edu-text-12px edu-text-8a7c63">Chấm không phân biệt hoa thường, tự cắt khoảng trắng thừa.</p>
        </div>
      )}

      <div className="edu-grid edu-grid-cols-2 edu-gap-2">
        <NumField label="Điểm" value={p.points ?? ""}
          onValue={(v, commit) => {
            if (v !== null && Number.isFinite(v)) setProps({ points: Math.max(0, Math.round(v)) }, true);
            if (commit) ed.endTransient();
          }} />
      </div>
      <span className="studio-field-label">Giải thích đáp án (hiện sau khi trả lời)</span>
      <textarea className="studio-field" rows={2} value={p.explanation || ""}
        onChange={(e) => setProps({ explanation: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Phản hồi khi đúng / khi sai</span>
      <input className="studio-field" value={p.feedbackCorrect || ""} placeholder="Khi đúng — VD: Giỏi lắm!"
        onChange={(e) => setProps({ feedbackCorrect: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <input className="studio-field edu-mt-1-5" value={p.feedbackWrong || ""} placeholder="Khi sai — VD: Gần đúng rồi, thử lại nhé"
        onChange={(e) => setProps({ feedbackWrong: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
    </div>
  );
}

function DecorFields({ ed, el }) {
  const p = el.props;
  const setEmoji = (emoji) => ed.patchElementProps(el.id, { emoji });
  return (
    <div>
      <span className="studio-field-label">Hình trang trí (emoji)</span>
      <input className="studio-field" value={p.emoji || ""} maxLength={16}
        onChange={(e) => ed.patchElementProps(el.id, { emoji: e.target.value }, true)}
        onBlur={() => ed.endTransient()} placeholder="VD: 🚌" />
      <div className="edu-mt-2-2c9310 edu-grid edu-grid-cols-6 edu-gap-1">
        {DECOR_EMOJIS.slice(0, 18).map((d) => (
          <button key={d.emoji} type="button" title={d.label} onClick={() => setEmoji(d.emoji)}
            className="edu-aspect-square edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-e7d9be edu-bg-white edu-text-19px edu-hover-bg-fff6e7 edu-transition">
            {d.emoji}
          </button>
        ))}
      </div>
      <p className="edu-mt-2-2c9310 edu-text-12px edu-leading-relaxed edu-text-8a7c63">
        Cỡ hình = chiều nhỏ của khung. Kéo góc để phóng to/thu nhỏ.
      </p>
    </div>
  );
}

function GameFields({ ed, el, games, gameById }) {
  const p = el.props;
  const game = p.gameId ? gameById[p.gameId] : null;
  const thumb = game ? thumbnailForGame({ id: game._id, name: game.name, thumbnail: game.thumbnail }) : null;
  return (
    <div>
      {game ? (
        <div className="edu-flex edu-items-center edu-gap-2-5 edu-p-2 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white">
          <div className="edu-w-12 edu-h-12 edu-rounded-lg edu-overflow-hidden edu-shrink-0" style={{ background: "#EFE6D2" }}>
            {thumb && <img src={thumb} alt="" className="edu-w-full edu-h-full edu-object-cover" />}
          </div>
          <div className="edu-min-w-0-179d12">
            <p className="edu-text-13-5px edu-font-semibold edu-text-ink edu-truncate">{game.name}</p>
            <p className="edu-text-12px edu-text-8a7c63 edu-truncate">{game.subject || "—"}</p>
          </div>
        </div>
      ) : (
        <p className="edu-text-13px edu-text-b45309">
          {p.gameId
            ? "Game đã chọn không còn tồn tại — chọn game khác, nếu không sẽ không xuất bản được."
            : "Chưa chọn game."}
        </p>
      )}
      <span className="studio-field-label">Đổi game</span>
      <select className="studio-field" value={p.gameId || ""}
        onChange={(e) => ed.patchElementProps(el.id, { gameId: e.target.value })}>
        <option value="">— Chọn game —</option>
        {(games || []).map((g) => (
          <option key={g._id} value={g._id}>{g.name}{g.subject ? ` (${g.subject})` : ""}</option>
        ))}
      </select>
      <p className="edu-mt-2-2c9310 edu-text-12px edu-leading-relaxed edu-text-8a7c63">
        Phần tử chỉ giữ tham chiếu tới game trong thư viện. Khi học sinh bấm vào, game mở ở trang chơi riêng — điểm game chưa cộng vào bài học (sẽ làm ở đợt tích hợp runtime).
      </p>
    </div>
  );
}

function LessonMetaFields({ ed, subjects, onPickCover }) {
  const doc = ed.doc;
  const totalElements = ed.pages.reduce((n, p) => n + p.elements.length, 0);
  const currentBg = ed.currentPage?.background || "white";
  return (
    <div>
      {/* Nền của TRANG đang chọn — cùng dữ liệu với tab "Nền" bên trái. */}
      <span className="studio-field-label">Nền trang hiện tại</span>
      <div className="edu-grid edu-grid-cols-3 edu-gap-1-5">
        {PAGE_BACKGROUNDS.map((b) => {
          const active = currentBg === b.id;
          return (
            <button key={b.id} type="button" title={b.hint}
              onClick={() => ed.patchPage({ background: b.id })}
              className="edu-rounded-lg edu-border edu-p-1 edu-transition"
              style={{ borderColor: active ? "#2F6FED" : "#E7D9BE", background: active ? "#F4F8FF" : "#fff" }}>
              <span className="edu-block edu-h-7 edu-rounded edu-border edu-border-black-10" style={b.preview} />
              <span className="edu-mt-0-5-f8e47d edu-block edu-text-10-5px edu-font-semibold edu-text-ink edu-truncate">{b.label}</span>
            </button>
          );
        })}
      </div>
      <span className="studio-field-label">Tiêu đề bài học</span>
      <input className="studio-field" value={doc.title}
        onChange={(e) => ed.setMeta({ title: e.target.value }, true)}
        onBlur={() => ed.endTransient()} placeholder="VD: Bảng nhân 4 — Toán lớp 3" />
      <span className="studio-field-label">Môn học</span>
      <select className="studio-field" value={doc.subjectId || ""}
        onChange={(e) => ed.setMeta({ subjectId: e.target.value || null })}>
        <option value="">— Chưa phân môn —</option>
        {(subjects || []).map((s) => {
          const id = s._id ?? s.id;
          const label = s.name || s.label || id;
          return id ? <option key={id} value={id}>{label}</option> : null;
        })}
      </select>
      <span className="studio-field-label">Lớp</span>
      <select className="studio-field" value={doc.grade ?? ""}
        onChange={(e) => ed.setMeta({ grade: e.target.value === "" ? null : Number(e.target.value) })}>
        <option value="">Chưa phân lớp</option>
        {[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
      </select>
      <span className="studio-field-label">Mô tả</span>
      <textarea className="studio-field" rows={3} value={doc.description}
        onChange={(e) => ed.setMeta({ description: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Mục tiêu học tập</span>
      <textarea className="studio-field" rows={3} value={doc.objectives}
        onChange={(e) => ed.setMeta({ objectives: e.target.value }, true)}
        onBlur={() => ed.endTransient()} placeholder="Mỗi mục tiêu một dòng…" />
      <span className="studio-field-label">Ảnh bìa</span>
      {doc.coverImage ? (
        <img src={doc.coverImage} alt="" className="edu-w-full edu-h-28 edu-object-cover edu-rounded-10px edu-border edu-border-e7d9be" />
      ) : null}
      <div className="edu-flex edu-gap-1-5">
        <button type="button" onClick={onPickCover}
          className="edu-flex-1 edu-inline-flex edu-items-center edu-justify-center edu-gap-2 edu-px-3 edu-py-2-5 edu-rounded-10px edu-font-semibold edu-text-13-5px edu-text-white"
          style={{ background: "#1B998B" }}>
          <ImagePlus className="edu-w-4 edu-h-4" /> Chọn ảnh từ thư viện
        </button>
        {doc.coverImage ? (
          <button type="button" onClick={() => ed.setMeta({ coverImage: "" })}
            className="edu-px-3 edu-py-2-5 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white edu-font-semibold edu-text-13-5px edu-text-d64545">
            Xoá bìa
          </button>
        ) : null}
      </div>
      <input className="studio-field edu-mt-1-5" value={doc.coverImage || ""} placeholder="hoặc dán URL ảnh…"
        onChange={(e) => ed.setMeta({ coverImage: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <div className="edu-mt-4 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white edu-p-3 edu-text-12-5px edu-leading-relaxed edu-text-5b4a12">
        <p>Trạng thái: <b>{ed.status === "published" ? "Đã xuất bản" : "Bản nháp"}</b></p>
        <p>{ed.pages.length} trang · {totalElements} phần tử · Canvas 1280×720</p>
        {ed.status === "published" && (
          <p className="edu-mt-1-cc2c9a edu-text-b45309">Bài đang xuất bản: nội dung lưu mới sẽ áp dụng ngay cho học sinh.</p>
        )}
      </div>
    </div>
  );
}

export default function PropsPanel({ ed, games, gameById, subjects, onPickImage, onPickCover }) {
  const el = ed.selectedElement;
  return (
    <aside className="studio-props edu-w-292px edu-shrink-0 edu-border-l edu-border-e7d9be edu-bg-fffbf2 edu-overflow-y-auto edu-min-h-0">
      <div className="edu-p-3-5">
        {el ? (
          <>
            <div className="edu-flex edu-items-center edu-gap-1-5">
              <h3 className="edu-flex-1 edu-font-display edu-font-bold edu-text-ink edu-text-15px">{TYPE_LABELS[el.type] || el.type}</h3>
              <button type="button" title="Đưa xuống lớp dưới" onClick={() => ed.moveElementLayer(el.id, -1)}
                className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-e7d9be edu-bg-white edu-text-ink edu-hover-bg-f4f8ff">
                <ArrowDown className="edu-w-4 edu-h-4" />
              </button>
              <button type="button" title="Đưa lên lớp trên" onClick={() => ed.moveElementLayer(el.id, 1)}
                className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-e7d9be edu-bg-white edu-text-ink edu-hover-bg-f4f8ff">
                <ArrowUp className="edu-w-4 edu-h-4" />
              </button>
              <button type="button" title="Nhân bản phần tử" onClick={() => ed.duplicateElement(el.id)}
                className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-e7d9be edu-bg-white edu-text-ink edu-hover-bg-f4f8ff">
                <Copy className="edu-w-4 edu-h-4" />
              </button>
              <button type="button" title="Xoá phần tử" onClick={() => ed.removeElement(el.id)}
                className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-e7d9be edu-bg-white edu-text-d64545 edu-hover-bg-fdecec">
                <Trash2 className="edu-w-4 edu-h-4" />
              </button>
            </div>
            <div className="edu-mt-1-cc2c9a">
              {(el.type === "title" || el.type === "text" || el.type === "note") && <TextFields ed={ed} el={el} rows={el.type === "title" ? 2 : 5} />}
              {el.type === "image" && <ImageFields ed={ed} el={el} onPickImage={onPickImage} />}
              {el.type === "question" && <QuestionFields ed={ed} el={el} />}
              {el.type === "game" && <GameFields ed={ed} el={el} games={games} gameById={gameById} />}
              {el.type === "decor" && <DecorFields ed={ed} el={el} />}
            </div>
            <div className="edu-mt-2-2c9310 edu-border-t edu-border-e7d9be-80 edu-pt-1">
              <GeometryFields ed={ed} el={el} />
            </div>
          </>
        ) : (
          <>
            <h3 className="edu-font-display edu-font-bold edu-text-ink edu-text-15px">Thông tin bài học</h3>
            <p className="edu-text-12px edu-text-8a7c63 edu-mt-0-5-f8e47d edu-mb-1">Chọn một phần tử trên canvas để sửa thuộc tính của nó.</p>
            <LessonMetaFields ed={ed} subjects={subjects} onPickCover={onPickCover} />
          </>
        )}
      </div>
    </aside>
  );
}
