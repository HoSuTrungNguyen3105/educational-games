import { useState } from "react";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Copy, ImagePlus, Plus, Trash2,
} from "lucide-react";
import { uid } from "../../../services/api.js";
import { clampGeo } from "../../../hooks/useLessonEditor.js";
import { thumbnailForGame } from "../../../lib/gameThumbnail.js";
import { PAGE_BACKGROUNDS } from "../../../components/studio/pageBackgrounds.jsx";
import { DECOR_EMOJIS } from "./pageTemplates.js";

import { Button, Input, Select } from "../../../components/ui";
// PropsPanel — panel thuộc tính bên phải (§5.5 đặc tả).
//   • Chưa chọn phần tử → thông tin bài học (tiêu đề/môn/lớp/mô tả/mục tiêu).
//   • Đã chọn → thuộc tính theo loại phần tử + khối hình học dùng chung.
// Gõ chữ dùng cơ chế transient của useLessonEditor (sửa liên tục, chốt
// một mốc history khi rời ô nhập) để undo không bị spam từng ký tự.

const TYPE_LABELS = {
  title: "Tiêu đề", text: "Đoạn văn", note: "Ghi chú",
  media:"Hình ảnh", image: "Hình ảnh", icon:"Biểu tượng tự tạo", rich_html:"HTML nhỏ", question: "Câu hỏi", game: "Trò chơi", decor: "Biểu tượng",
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
    <label className="studio-props-panel__label admin-min-width-zero">
      <span className="studio-field-label" style={{ margin: "0 0 3px" }}>{label}</span>
      <Input variant="plain" eventChange type="number" className="studio-field" value={text}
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
      else ed.patchElement(el.id, clampGeo({ x: el.layout?.x??80, y: el.layout?.y??80, w: el.layout?.w??600, h: el.layout?.h??180, [key]: v }, el.layout || {}), true);
    }
    if (commit) ed.endTransient();
  };
  return (
    <div>
      <span className="studio-field-label">Vị trí & kích thước (canvas 1280×720)</span>
      <div className="studio-props-panel__grid">
        <NumField label="X" value={el.layout?.x??80} onValue={setGeo("x")} />
        <NumField label="Y" value={el.layout?.y??80} onValue={setGeo("y")} />
        <NumField label="Rộng" value={el.layout?.w??600} onValue={setGeo("w")} />
        <NumField label="Cao" value={el.layout?.h??180} onValue={setGeo("h")} />
        <NumField label="Lớp (z)" value={el.layout?.z ?? 0} onValue={setGeo("z")} />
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
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={rows} value={p.text || ""}
        onChange={(e) => setProps({ text: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <div className="studio-props-panel__grid">
        <NumField label="Cỡ chữ (8–120)" value={p.fontSize ?? ""}
          onValue={(v, commit) => {
            if (v !== null && Number.isFinite(v)) setProps({ fontSize: Math.min(120, Math.max(8, Math.round(v))) }, true);
            if (commit) ed.endTransient();
          }} />
        <label className="studio-props-panel__label admin-min-width-zero">
          <span className="studio-field-label" style={{ margin: "0 0 3px" }}>Màu chữ</span>
          <span className="studio-props-panel__text admin-flex-row">
            <Input variant="plain" eventChange type="color" value={p.color || "#1D2E4A"} className="studio-props-panel__field admin-bg-surface"
              onChange={(e) => setProps({ color: e.target.value }, true)}
              onBlur={() => ed.endTransient()} />
            <Input variant="plain" eventChange className="studio-field" value={p.color || ""} placeholder="#1D2E4A"
              onChange={(e) => setProps({ color: e.target.value }, true)}
              onBlur={() => ed.endTransient()} />
          </span>
        </label>
      </div>
      <span className="studio-field-label">Căn lề</span>
      <div className="studio-props-panel__layout admin-flex-row">
        {[{ v: "left", Icon: AlignLeft }, { v: "center", Icon: AlignCenter }, { v: "right", Icon: AlignRight }].map(({ v, Icon }) => (
          <Button key={v} type="button" onClick={() => setProps({ align: v })}
            className="studio-props-panel__button admin-flex-grow"
            style={{
              borderColor: (p.align || "left") === v ? "#2F6FED" : "#E7D9BE",
              background: (p.align || "left") === v ? "#F4F8FF" : "#fff",
              color: "#1D2E4A",
            }}>
            <Icon className="studio-props-panel__icon" />
          </Button>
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
        <img src={p.imageUrl} alt={p.alt || ""} className="studio-props-panel__image" />
      )}
      <Button type="button" onClick={() => onPickImage(el.id)}
        className="studio-props-panel__button--2 admin-white-text"
        style={{ background: "#1B998B" }}>
        <ImagePlus className="studio-props-panel__image-plus" /> Chọn ảnh từ thư viện
      </Button>
      <span className="studio-field-label">URL ảnh</span>
      <Input variant="plain" eventChange className="studio-field" value={p.imageUrl || ""} placeholder="https://…"
        onChange={(e) => setProps({ imageUrl: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Chú thích ảnh (alt)</span>
      <Input variant="plain" eventChange className="studio-field" value={p.alt || ""}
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
      <div className="studio-props-panel__layout admin-flex-row">
        {[{ v: "single", label: "Trắc nghiệm 1 đáp án" }, { v: "fill", label: "Điền từ" }].map(({ v, label }) => (
          <Button key={v} type="button" onClick={() => switchType(v)}
            className="studio-props-panel__button--3 admin-flex-grow"
            style={{
              borderColor: p.qtype === v ? "#2F6FED" : "#E7D9BE",
              background: p.qtype === v ? "#F4F8FF" : "#fff",
              color: "#1D2E4A",
            }}>
            {label}
          </Button>
        ))}
      </div>

      <span className="studio-field-label">Nội dung câu hỏi</span>
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={3} value={p.prompt || ""} placeholder="VD: 3 × 4 = ?"
        onChange={(e) => setProps({ prompt: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />

      {p.qtype === "single" ? (
        <div>
          <span className="studio-field-label">Đáp án — chọn nút tròn ở đáp án đúng</span>
          <div className="studio-props-panel__block">
            {options.map((opt, i) => (
              <div key={opt.id} className="studio-props-panel__layout--2 admin-flex-row">
                <Input variant="plain" eventChange type="radio" name={`correct-${el.id}`} className="studio-props-panel__field--2"
                  checked={p.correctAnswer === opt.id && !!p.correctAnswer}
                  onChange={() => setProps({ correctAnswer: opt.id })} />
                <Input variant="plain" eventChange className="studio-field" value={opt.content} placeholder={`Đáp án ${i + 1}`}
                  onChange={(e) => patchOption(opt.id, e.target.value)}
                  onBlur={() => ed.endTransient()} />
                <Button type="button" title="Xoá đáp án" onClick={() => removeOption(opt.id)}
                  className="studio-props-panel__button--4">
                  <Trash2 className="studio-props-panel__trash2" />
                </Button>
              </div>
            ))}
          </div>
          <Button type="button" disabled={options.length >= 10}
            onClick={() => setProps({ options: [...options, { id: uid("opt"), content: "" }] })}
            className="studio-props-panel__button--5 admin-bg-surface admin-pill">
            <Plus className="studio-props-panel__plus" /> Thêm đáp án
          </Button>
          {!p.correctAnswer && <p className="studio-props-panel__text--2">Chưa chọn đáp án đúng — sẽ không xuất bản được.</p>}
        </div>
      ) : (
        <div>
          <span className="studio-field-label">Đáp án đúng (chuỗi)</span>
          <Input variant="plain" eventChange className="studio-field" value={p.correctAnswer || ""} placeholder="VD: 12"
            onChange={(e) => setProps({ correctAnswer: e.target.value }, true)}
            onBlur={() => ed.endTransient()} />
          <p className="studio-props-panel__text--3 admin-muted-text">Chấm không phân biệt hoa thường, tự cắt khoảng trắng thừa.</p>
        </div>
      )}

      <div className="studio-props-panel__grid">
        <NumField label="Điểm" value={p.points ?? ""}
          onValue={(v, commit) => {
            if (v !== null && Number.isFinite(v)) setProps({ points: Math.max(0, Math.round(v)) }, true);
            if (commit) ed.endTransient();
          }} />
      </div>
      <span className="studio-field-label">Giải thích đáp án (hiện sau khi trả lời)</span>
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={2} value={p.explanation || ""}
        onChange={(e) => setProps({ explanation: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Phản hồi khi đúng / khi sai</span>
      <Input variant="plain" eventChange className="studio-field" value={p.feedbackCorrect || ""} placeholder="Khi đúng — VD: Giỏi lắm!"
        onChange={(e) => setProps({ feedbackCorrect: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <Input variant="plain" eventChange className="studio-props-panel__field--3 studio-field" value={p.feedbackWrong || ""} placeholder="Khi sai — VD: Gần đúng rồi, thử lại nhé"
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
      <Input variant="plain" eventChange className="studio-field" value={p.emoji || ""} maxLength={16}
        onChange={(e) => ed.patchElementProps(el.id, { emoji: e.target.value }, true)}
        onBlur={() => ed.endTransient()} placeholder="VD: 🚌" />
      <div className="studio-props-panel__grid--2">
        {DECOR_EMOJIS.slice(0, 18).map((d) => (
          <Button key={d.emoji} type="button" title={d.label} onClick={() => setEmoji(d.emoji)}
            className="studio-props-panel__button--6 admin-bg-surface">
            {d.emoji}
          </Button>
        ))}
      </div>
      <p className="studio-props-panel__text--4 admin-muted-text">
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
        <div className="studio-props-panel__layout--3 admin-flex-row admin-bg-surface">
          <div className="studio-props-panel__panel" style={{ background: "#EFE6D2" }}>
            {thumb && <img src={thumb} alt="" className="studio-props-panel__image--2" />}
          </div>
          <div className="studio-props-panel__block--2 admin-min-width-zero">
            <p className="studio-props-panel__text--5">{game.name}</p>
            <p className="studio-props-panel__text--6 admin-muted-text">{game.subject || "—"}</p>
          </div>
        </div>
      ) : (
        <p className="studio-props-panel__text--7">
          {p.gameId
            ? "Game đã chọn không còn tồn tại — chọn game khác, nếu không sẽ không xuất bản được."
            : "Chưa chọn game."}
        </p>
      )}
      <span className="studio-field-label">Đổi game</span>
      <Select variant="plain" eventChange className="studio-field" value={p.gameId || ""}
        onChange={(e) => ed.patchElementProps(el.id, { gameId: e.target.value })}>
        <option value="">— Chọn game —</option>
        {(games || []).map((g) => (
          <option key={g._id} value={g._id}>{g.name}{g.subject ? ` (${g.subject})` : ""}</option>
        ))}
      </Select>
      <p className="studio-props-panel__text--4 admin-muted-text">
        Phần tử chỉ giữ tham chiếu tới game trong thư viện. Khi học sinh bấm vào, game mở ở trang chơi riêng — điểm game chưa cộng vào bài học (sẽ làm ở đợt tích hợp runtime).
      </p>
    </div>
  );
}

function IconFields({ed,el}) {
  return <div><span className="studio-field-label">Icon tự tạo của bài học</span>
    <div className="lesson-asset-grid">{(ed.customIcons||[]).map(a=><Button key={a.id} type="button" title={a.alt} onClick={()=>{ed.addAsset(a);ed.patchElementProps(el.id,{assetId:a.id,iconName:a.id,alt:a.alt});}} className="lesson-asset-tile"><span dangerouslySetInnerHTML={{__html:a.svgMarkup}} /><small>{a.alt}</small></Button>)}</div>
  </div>;
}
function RichHtmlFields({ed,el}) {
  return <div><span className="studio-field-label">HTML nhỏ (đã sanitize khi lưu)</span>
    <Input type="textarea" variant="plain" eventChange className="studio-field" rows={6} value={el.props.html||""}
      onChange={(e)=>ed.patchElementProps(el.id,{html:e.target.value},true)} onBlur={()=>ed.endTransient()} />
  </div>;
}
function SimulationFields({ed,el}) {
  const p=el.props; const set=(patch,t=false)=>ed.patchElementProps(el.id,patch,t);
  return <div>
    <span className="studio-field-label">Tiêu đề mô phỏng</span><Input variant="plain" eventChange className="studio-field" value={p.title||""} onChange={e=>set({title:e.target.value},true)} onBlur={()=>ed.endTransient()} />
    <span className="studio-field-label">Giới thiệu</span><Input type="textarea" variant="plain" eventChange className="studio-field" rows={2} value={p.intro||""} onChange={e=>set({intro:e.target.value},true)} onBlur={()=>ed.endTransient()} />
    <span className="studio-field-label">Các bước (mỗi dòng một bước)</span><Input type="textarea" variant="plain" eventChange className="studio-field" rows={5} value={(p.steps||[]).join("\n")} onChange={e=>set({steps:e.target.value.split("\n")},true)} onBlur={()=>ed.endTransient()} />
  </div>;
}
function LessonMetaFields({ ed, subjects, onPickCover }) {
  const doc = ed.doc;
  const totalElements = ed.pages.reduce((n, p) => n + p.elements.length, 0);
  const currentBg = ed.currentPage?.background || "white";
  return (
    <div>
      {/* Nền của TRANG đang chọn — cùng dữ liệu với tab "Nền" bên trái. */}
      <span className="studio-field-label">Nền trang hiện tại</span>
      <div className="studio-props-panel__grid--3">
        {PAGE_BACKGROUNDS.map((b) => {
          const active = currentBg === b.id;
          return (
            <Button key={b.id} type="button" title={b.hint}
              onClick={() => ed.patchPage({ background: b.id })}
              className="studio-props-panel__button--7"
              style={{ borderColor: active ? "#2F6FED" : "#E7D9BE", background: active ? "#F4F8FF" : "#fff" }}>
              <span className="studio-props-panel__text--8" style={b.preview} />
              <span className="studio-props-panel__text--9">{b.label}</span>
            </Button>
          );
        })}
      </div>
      <span className="studio-field-label">Mẫu trang / bố cục</span>
      <div className="studio-props-panel__grid">
        <Select variant="plain" eventChange className="studio-field" value={ed.currentPage?.template||"split_visual"} onChange={(e)=>ed.patchPage({template:e.target.value})}>
          <option value="hero_card">Hero card</option><option value="split_visual">Split visual</option><option value="step_lab">Step lab</option><option value="quiz_focus">Quiz focus</option>
        </Select>
        <Select variant="plain" eventChange className="studio-field" value={ed.currentPage?.layoutMode||"flow"} onChange={(e)=>ed.patchPage({layoutMode:e.target.value})}>
          <option value="flow">Flow</option><option value="free">Free 1280×720</option>
        </Select>
      </div>
      <span className="studio-field-label">Lời đọc cả trang (narration)</span>
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={3} value={ed.currentPage?.narration||""}
        onChange={(e)=>ed.patchPage({narration:e.target.value})} placeholder="Để trống sẽ tự đọc nội dung trang" />
      <span className="studio-field-label">Tiêu đề bài học</span>
      <Input variant="plain" eventChange className="studio-field" value={doc.title}
        onChange={(e) => ed.setMeta({ title: e.target.value }, true)}
        onBlur={() => ed.endTransient()} placeholder="VD: Bảng nhân 4 — Toán lớp 3" />
      <span className="studio-field-label">Môn học</span>
      <Select variant="plain" eventChange className="studio-field" value={doc.subjectId || ""}
        onChange={(e) => ed.setMeta({ subjectId: e.target.value || null })}>
        <option value="">— Chưa phân môn —</option>
        {(subjects || []).map((s) => {
          const id = s._id ?? s.id;
          const label = s.name || s.label || id;
          return id ? <option key={id} value={id}>{label}</option> : null;
        })}
      </Select>
      <span className="studio-field-label">Lớp</span>
      <Select variant="plain" eventChange className="studio-field" value={doc.grade ?? ""}
        onChange={(e) => ed.setMeta({ grade: e.target.value === "" ? null : Number(e.target.value) })}>
        <option value="">Chưa phân lớp</option>
        {[1, 2, 3, 4, 5].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
      </Select>
      <span className="studio-field-label">Mô tả</span>
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={3} value={doc.description}
        onChange={(e) => ed.setMeta({ description: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <span className="studio-field-label">Mục tiêu học tập</span>
      <Input type="textarea" variant="plain" eventChange className="studio-field" rows={3} value={(doc.objectives||[]).join("\n")}
        onChange={(e) => ed.setMeta({ objectives: e.target.value.split("\n").map(x=>x.trim()).filter(Boolean) }, true)}
        onBlur={() => ed.endTransient()} placeholder="Mỗi mục tiêu một dòng…" />
      <span className="studio-field-label">Ảnh bìa</span>
      {doc.coverImage ? (
        <img src={doc.coverImage} alt="" className="studio-props-panel__image--3" />
      ) : null}
      <div className="studio-props-panel__layout admin-flex-row">
        <Button type="button" onClick={onPickCover}
          className="studio-props-panel__button--8 admin-flex-grow admin-white-text"
          style={{ background: "#1B998B" }}>
          <ImagePlus className="studio-props-panel__image-plus" /> Chọn ảnh từ thư viện
        </Button>
        {doc.coverImage ? (
          <Button type="button" onClick={() => ed.setMeta({ coverImage: "" })}
            className="studio-props-panel__button--9 admin-bg-surface">
            Xoá bìa
          </Button>
        ) : null}
      </div>
      <Input variant="plain" eventChange className="studio-props-panel__field--3 studio-field" value={doc.coverImage || ""} placeholder="hoặc dán URL ảnh…"
        onChange={(e) => ed.setMeta({ coverImage: e.target.value }, true)}
        onBlur={() => ed.endTransient()} />
      <div className="studio-props-panel__panel--2 admin-bg-surface">
        <p>Trạng thái: <b>{ed.status === "published" ? "Đã xuất bản" : "Bản nháp"}</b></p>
        <p>{ed.pages.length} trang · {totalElements} phần tử · Canvas 1280×720</p>
        {ed.status === "published" && (
          <p className="studio-props-panel__text--10">Bài đang xuất bản: nội dung lưu mới sẽ áp dụng ngay cho học sinh.</p>
        )}
      </div>
    </div>
  );
}

export default function PropsPanel({ ed, games, gameById, subjects, onPickImage, onPickCover }) {
  const el = ed.selectedElement;
  const [tab,setTab]=useState("lesson");
  const activeTab = el && tab==="element" ? "element" : "lesson";
  return (
    <aside className="studio-props-panel__sidebar admin-bg-surface studio-props">
      <div className="lesson-inspector-tabs" role="tablist">
        <Button type="button" className={activeTab==="lesson"?"is-active":""} onClick={()=>setTab("lesson")}>Bài học</Button>
        <Button type="button" disabled={!el} className={activeTab==="element"?"is-active":""} onClick={()=>setTab("element")}>Phần tử</Button>
      </div>
      <div className="studio-props-panel__block--3">
        {activeTab==="element" && el ? (
          <>
            <div className="studio-props-panel__layout--2 admin-flex-row">
              <h3 className="studio-props-panel__subsection-title admin-flex-grow">{TYPE_LABELS[el.type] || el.type}</h3>
              <Button type="button" title="Đưa xuống lớp dưới" onClick={() => ed.moveElementLayer(el.id, -1)}
                className="studio-props-panel__button--10 admin-bg-surface">
                <ArrowDown className="studio-props-panel__arrow-down" />
              </Button>
              <Button type="button" title="Đưa lên lớp trên" onClick={() => ed.moveElementLayer(el.id, 1)}
                className="studio-props-panel__button--10 admin-bg-surface">
                <ArrowUp className="studio-props-panel__arrow-up" />
              </Button>
              <Button type="button" title="Nhân bản phần tử" onClick={() => ed.duplicateElement(el.id)}
                className="studio-props-panel__button--10 admin-bg-surface">
                <Copy className="studio-props-panel__copy" />
              </Button>
              <Button type="button" title="Xoá phần tử" onClick={() => ed.removeElement(el.id)}
                className="studio-props-panel__button--11 admin-bg-surface">
                <Trash2 className="studio-props-panel__trash2" />
              </Button>
            </div>
            <div className="studio-props-panel__block--4">
              {(el.type === "title" || el.type === "text" || el.type === "note") && <TextFields ed={ed} el={el} rows={el.type === "title" ? 2 : 5} />}
              {el.type === "image" && <ImageFields ed={ed} el={el} onPickImage={onPickImage} />}
              {el.type === "question" && <QuestionFields ed={ed} el={el} />}
              {el.type === "game" && <GameFields ed={ed} el={el} games={games} gameById={gameById} />}
              {el.type === "decor" && <DecorFields ed={ed} el={el} />}
            </div>
            <div className="studio-props-panel__grid">
              <label><span className="studio-field-label">Độ rộng Flow</span><Select variant="plain" eventChange className="studio-field" value={el.span||"full"} onChange={e=>ed.patchElement(el.id,{span:e.target.value})}><option value="full">Toàn hàng</option><option value="half">Nửa hàng</option></Select></label>
              <label><span className="studio-field-label">Variant</span><Input variant="plain" eventChange className="studio-field" value={el.props.variant||"default"} onChange={e=>ed.patchElementProps(el.id,{variant:e.target.value},true)} onBlur={()=>ed.endTransient()} /></label>
            </div>
            {ed.currentPage?.layoutMode==="free" && <div className="studio-props-panel__panel--3"><GeometryFields ed={ed} el={el} /></div>}
          </>
        ) : (
          <>
            <h3 className="studio-props-panel__subsection-title--2">Thông tin bài học</h3>
            <p className="studio-props-panel__text--11 admin-muted-text">Chọn một phần tử trên canvas để sửa thuộc tính của nó.</p>
            <LessonMetaFields ed={ed} subjects={subjects} onPickCover={onPickCover} />
          </>
        )}
      </div>
    </aside>
  );
}
