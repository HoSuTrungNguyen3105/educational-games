import { useMemo, useState } from "react";
import {
  CircleHelp, Gamepad2, Heading1, Image as ImageIcon, LayoutList,
  PaintBucket, PenLine, Plus, Scale, Search, Sparkles, Sticker, StickyNote, Type,
} from "lucide-react";
import { uid } from "../../../services/api.js";
import { thumbnailForGame } from "../../../lib/gameThumbnail.js";
import { matchesQuery } from "../../../lib/searchText.js";
import { ImageLibraryGrid } from "./ImagePicker.jsx";
import StudioAiPanel from "./StudioAiPanel.jsx";
import { ConfirmModal, Button, Input } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { PAGE_BACKGROUNDS } from "../../../components/studio/pageBackgrounds.jsx";
import { PAGE_TEMPLATES } from "./pageTemplates.js";
import { CUSTOM_LESSON_ICONS, sanitizeSvgMarkup } from "../../../lib/lessonV2.js";

// EditorLibrary — thanh công cụ dọc + thư viện theo tab bên trái editor
// (§5.2/§5.3 đặc tả). CHỈ có các tab có chức năng thật: Trang, Nội dung,
// Câu hỏi (các dạng có runtime chấm thật), Trò chơi (game online sẵn
// có), Thư viện ảnh (images API), và AI (đợt nâng cấp: sinh câu hỏi qua
// endpoint AI thật — khi AI chưa sẵn sàng phía server, panel hiện đúng
// trạng thái "đang được cấu hình" chứ không sinh dữ liệu giả).

const TABS = [
  { id: "pages", label: "Trang", icon: LayoutList },
  { id: "background", label: "Nền", icon: PaintBucket },
  { id: "decor", label: "Trang trí", icon: Sticker },
  { id: "content", label: "Nội dung", icon: Type },
  { id: "question", label: "Câu hỏi", icon: CircleHelp },
  { id: "games", label: "Trò chơi", icon: Gamepad2 },
  { id: "images", label: "Ảnh", icon: ImageIcon },
  { id: "ai", label: "AI", icon: Sparkles },
];

function AddTile({ icon: Icon, title, desc, onClick }) {
  return (
    <Button type="button" className="studio-add-tile" onClick={onClick}>
      <Icon />
      <span>{title}{desc && <small>{desc}</small>}</span>
    </Button>
  );
}

// Màu nền mẫu cho trang bài học (màu dịu, chữ đậm vẫn đọc rõ).
const PAGE_BG_PRESETS = ["#FFFFFF", "#FFF7E0", "#FDECEC", "#E8F5E9", "#E3F2FD", "#F3E8FF", "#FFF3E0", "#E0F2F1"];

export default function EditorLibrary({ ed, games, gamesLoading, gamesError, onAddImage, onPickImageUrl, onPickBackground, showToast }) {
  const [tab, setTab] = useState("content");
  const [gameQuery, setGameQuery] = useState(""); const [svgText,setSvgText]=useState("");
  const { askConfirm, confirmProps } = useConfirm();

  const filteredGames = useMemo(
    () => (games || []).filter((g) => matchesQuery(gameQuery, g.name, g.subject, g.description)),
    [games, gameQuery]
  );

  const currentBg = ed.currentPage?.background || "white";

  const applyTemplate = (tpl, force = false) => {
    const hasContent = (ed.currentPage?.elements || []).length > 0;
    if (hasContent && !force) {
      askConfirm({
        title: "Áp mẫu trang?",
        message: `Áp mẫu "${tpl.name}" sẽ thay toàn bộ nội dung trang hiện tại. Tiếp tục?`,
        confirmLabel: "Áp mẫu",
        onConfirm: () => applyTemplate(tpl, true),
      });
      return;
    }
    ed.applyPageTemplate(tpl.build());
    showToast?.(`Đã áp mẫu "${tpl.name}" — bấm Lưu để giữ lại`, "success");
  };

  return (
    <div className="studio-editor-library__layout admin-flex-row admin-bg-surface studio-library">
      {/* Rail dọc (§5.2) */}
      <div className="studio-editor-library__layout--2 admin-flex-row studio-library-rail">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <Button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`studio-rail-btn ${tab === t.id ? "is-active" : ""}`}>
              <Icon />
              <span>{t.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Panel theo tab (§5.3) */}
      <div className="studio-editor-library__block studio-library-panel">
        {tab === "pages" && (
          <div>
            <Button type="button" className="studio-add-tile" onClick={ed.addPage}>
              <Plus />
              <span>Thêm trang mới</span>
            </Button>
            <div className="studio-editor-library__block--2">
              {ed.pages.map((p, i) => (
                <Button key={p.id} type="button" onClick={() => ed.selectPage(p.id)}
                  className="studio-editor-library__button"
                  style={{
                    borderColor: ed.currentPage?.id === p.id ? "#2F6FED" : "#E7D9BE",
                    background: ed.currentPage?.id === p.id ? "#F4F8FF" : "#fff",
                  }}>
                  <span className="studio-editor-library__text">
                    {i + 1}. {p.title || `Trang ${i + 1}`}
                  </span>
                  <span className="studio-editor-library__text--2 admin-muted-text">{p.elements.length} phần tử</span>
                </Button>
              ))}
            </div>
            <p className="studio-editor-library__text--3 admin-muted-text">
              Thêm/nhân bản/xoá/đổi tên/sắp xếp trang ở dải trang phía dưới editor.
            </p>

            {/* Nền của TRANG đang chọn — trang mới thêm ra sẽ kế thừa nền này. */}
            {ed.currentPage && (
              <div className="studio-editor-library__panel">
                <span className="studio-field-label">Nền trang đang chọn</span>
                <div className="studio-editor-library__layout--3 admin-flex-row">
                  {PAGE_BG_PRESETS.map((c) => (
                    <Button key={c} type="button" title={`Nền ${c}`}
                      onClick={() => ed.setPageBackground(ed.currentPage.id, { type: "color", value: c })}
                      className="studio-editor-library__button--2"
                      style={{
                        background: c,
                        borderColor: ed.currentPage.background?.type === "color" && ed.currentPage.background?.value === c ? "#2F6FED" : "#E7D9BE",
                        boxShadow: ed.currentPage.background?.type === "color" && ed.currentPage.background?.value === c ? "0 0 0 2px #Bcd2fb" : undefined,
                      }} />
                  ))}
                  <Input variant="plain" eventChange type="color" title="Màu tuỳ chọn"
                    value={ed.currentPage.background?.type === "color" ? ed.currentPage.background.value : "#FFFFFF"}
                    onChange={(e) => ed.setPageBackground(ed.currentPage.id, { type: "color", value: e.target.value })}
                    className="studio-editor-library__field admin-bg-surface" />
                </div>
                {onPickBackground && (
                  <Button type="button" onClick={onPickBackground}
                    className="studio-editor-library__button--3 admin-bg-surface">
                    <ImageIcon className="studio-editor-library__image-icon" /> Chọn ảnh làm nền
                  </Button>
                )}
                {ed.currentPage.background?.type === "image" && ed.currentPage.background?.value && (
                  <img src={ed.currentPage.background.value} alt="" className="studio-editor-library__image" />
                )}
                {ed.currentPage.background ? (
                  <Button type="button"
                    onClick={() => ed.setPageBackground(ed.currentPage.id, null)}
                    className="studio-editor-library__button--4">
                    Xoá nền (về trắng mặc định)
                  </Button>
                ) : null}
                <p className="studio-editor-library__text--4 admin-muted-text">
                  Nền áp cho trang đang chọn. Bấm “Thêm trang”, trang mới sẽ dùng ngay nền này.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "background" && (
          <div>
            <span className="studio-field-label">Nền của trang đang chọn</span>
            <div className="studio-editor-library__grid">
              {PAGE_BACKGROUNDS.map((b) => {
                const active = currentBg === b.id;
                return (
                  <Button key={b.id} type="button" onClick={() => ed.patchPage({ background: b.id })}
                    className="studio-editor-library__button--5"
                    style={{
                      borderColor: active ? "#2F6FED" : "#E7D9BE",
                      background: active ? "#F4F8FF" : "#fff",
                      boxShadow: active ? "0 0 0 2px rgba(47,111,237,0.15)" : "none",
                    }}>
                    <span className="studio-editor-library__text--5"
                      style={b.preview} />
                    <span className="studio-editor-library__text--6">{b.label}</span>
                    <span className="studio-editor-library__text--7 admin-muted-text">{b.hint}</span>
                  </Button>
                );
              })}
            </div>
            <p className="studio-editor-library__text--8 admin-muted-text">
              Nền áp riêng cho trang đang chọn. Nền được lưu cùng bài học nên học sinh
              mở bài sẽ thấy đúng như bản soạn.
            </p>

            <span className="studio-field-label" style={{ marginTop: 12 }}>Mẫu trang dựng sẵn</span>
            <div className="studio-editor-library__block--3">
              {PAGE_TEMPLATES.map((tpl) => (
                <Button key={tpl.id} type="button" onClick={() => applyTemplate(tpl)}
                  className="studio-editor-library__button--6 admin-flex-row admin-bg-surface">
                  <span className="studio-editor-library__text--9"
                    style={PAGE_BACKGROUNDS.find((b) => b.id === tpl.background)?.preview} />
                  <span className="studio-editor-library__text--10 admin-min-width-zero">
                    <span className="studio-editor-library__text--11">{tpl.name}</span>
                    <span className="studio-editor-library__text--12 admin-muted-text">{tpl.desc}</span>
                  </span>
                </Button>
              ))}
            </div>
            <p className="studio-editor-library__text--8 admin-muted-text">
              Mẫu thay nội dung trang hiện tại bằng bố cục dựng sẵn — vẫn sửa/kéo từng
              phần tử được, và hoàn tác bằng nút Undo.
            </p>
          </div>
        )}

        {tab === "decor" && (
          <div><span className="studio-field-label">Icon tự tạo — bấm để thêm</span>
            <div className="lesson-asset-grid">{CUSTOM_LESSON_ICONS.map(a=><Button key={a.id} type="button" title={a.alt} className="lesson-asset-tile" onClick={()=>{ed.addAsset(a);ed.addElement("icon",{assetId:a.id,iconName:a.id,alt:a.alt});}}><span dangerouslySetInnerHTML={{__html:a.svgMarkup}} /><small>{a.alt}</small></Button>)}</div>
          </div>
        )}

        {tab === "content" && (
          <div className="studio-editor-library__block--4">
            <AddTile icon={Heading1} title="Tiêu đề" desc="Chữ lớn đầu trang" onClick={() => ed.addElement("title")} />
            <AddTile icon={Type} title="Đoạn văn" desc="Nội dung kiến thức" onClick={() => ed.addElement("text")} />
            <AddTile icon={StickyNote} title="Ghi chú" desc="Khung ghi chú nổi bật" onClick={() => ed.addElement("note")} />
            <AddTile icon={ImageIcon} title="Hình ảnh" desc="Chọn từ thư viện ảnh" onClick={onAddImage} />
            <AddTile icon={Sticker} title="Icon tự tạo" desc="SVG riêng của bài học" onClick={()=>{const a=CUSTOM_LESSON_ICONS[0];ed.addAsset(a);ed.addElement("icon",{assetId:a.id,iconName:a.id,alt:a.alt});}} />
            <AddTile icon={Sparkles} title="Mô phỏng" desc="Các bước tương tác" onClick={()=>ed.addElement("simulation")} />
            <AddTile icon={Type} title="HTML nhỏ" desc="Đoạn rich_html đã sanitize" onClick={()=>ed.addElement("rich_html")} />
          </div>
        )}

        {tab === "question" && (
          <div className="studio-editor-library__block--4">
            <AddTile icon={CircleHelp} title="Trắc nghiệm 1 đáp án" desc="Chọn 1 phương án đúng — chấm tự động"
              onClick={() => ed.addElement("question", {
                qtype: "single",
                options: [{ id: uid("opt"), content: "" }, { id: uid("opt"), content: "" }],
                correctAnswer: "",
              })} />
            <AddTile icon={PenLine} title="Điền từ" desc="Học sinh gõ đáp án — chấm theo chuỗi, không phân biệt hoa thường"
              onClick={() => ed.addElement("question", { qtype: "fill", options: [], correctAnswer: "" })} />
            <AddTile icon={Scale} title="Đúng / Sai" desc="Câu khẳng định — chọn Đúng hoặc Sai (preset của trắc nghiệm 1 đáp án)"
              onClick={() => {
                const optTrue = { id: uid("opt"), content: "Đúng" };
                const optFalse = { id: uid("opt"), content: "Sai" };
                ed.addElement("question", {
                  qtype: "single",
                  options: [optTrue, optFalse],
                  correctAnswer: optTrue.id,
                });
              }} />
            <p className="studio-editor-library__text--13 admin-muted-text">
              Chỉ gồm các dạng câu hỏi hệ thống chấm được thật. Các dạng khác (nhiều đáp án, nối cặp, kéo thả…) sẽ bổ sung khi có runtime chấm.
            </p>
          </div>
        )}

        {tab === "games" && (
          <div>
            <div className="studio-editor-library__block--5 admin-relative">
              <Search className="studio-editor-library__search admin-muted-text" />
              <Input variant="plain" eventChange value={gameQuery} onChange={(e) => setGameQuery(e.target.value)}
                placeholder="Tìm game…" className="studio-field" style={{ paddingLeft: 32 }} />
            </div>
            <div className="studio-editor-library__block--6">
              {gamesLoading && <p className="studio-editor-library__text--14 admin-muted-text">Đang tải danh sách game…</p>}
              {gamesError && <p className="studio-editor-library__text--15">{gamesError}</p>}
              {!gamesLoading && filteredGames.length === 0 && (
                <p className="studio-editor-library__text--14 admin-muted-text">Không có game nào khớp.</p>
              )}
              {filteredGames.map((g) => {
                const thumb = thumbnailForGame({ id: g._id, name: g.name, thumbnail: g.thumbnail });
                return (
                  <div key={g._id} className="studio-editor-library__layout--4 admin-flex-row admin-bg-surface">
                    <div className="studio-editor-library__grid--3" style={{ background: "#EFE6D2" }}>
                      {thumb
                        ? <img src={thumb} alt="" className="studio-editor-library__image--2" />
                        : <Gamepad2 className="studio-editor-library__gamepad2 admin-muted-text" />}
                    </div>
                    <div className="studio-editor-library__block--7 admin-flex-grow admin-min-width-zero">
                      <p className="studio-editor-library__text--16">{g.name}</p>
                      <p className="studio-editor-library__text--17 admin-muted-text">{g.subject || "—"}</p>
                    </div>
                    <Button type="button" onClick={() => ed.addElement("game", { gameId: g._id })}
                      className="studio-editor-library__button--8 admin-white-text admin-pill"
                      style={{ background: "#1B998B" }}>
                      <Plus className="studio-editor-library__plus" /> Thêm
                    </Button>
                  </div>
                );
              })}
            </div>
            <p className="studio-editor-library__text--3 admin-muted-text">
              Game được gắn bằng tham chiếu — học sinh bấm vào phần tử game để mở game ở trang chơi riêng.
            </p>
          </div>
        )}

        {tab === "images" && (
          <div className="lesson-asset-manager">
            <span className="studio-field-label">Asset riêng của bài học ({ed.doc.assets?.length||0})</span>
            <div className="lesson-asset-grid">
              {(ed.doc.assets||[]).map(a=><div key={a.id} className="lesson-asset-tile">
                {a.kind==="svg_icon" ? <span dangerouslySetInnerHTML={{__html:a.svgMarkup}} /> : <img src={a.url} alt={a.alt||""} />}
                <small>{a.alt||a.id}</small>
                <Button type="button" onClick={()=>a.kind==="svg_icon"?ed.addElement("icon",{assetId:a.id,iconName:a.id,alt:a.alt}):ed.addElement("media",{assetId:a.id,imageUrl:a.url,alt:a.alt})}>Thêm vào trang</Button>
                <Button type="button" onClick={()=>ed.removeAsset(a.id)}>Xoá asset</Button>
              </div>)}
            </div>
            <label className="studio-field-label">Upload ảnh vào bài học
              <Input variant="plain" eventChange type="file" accept="image/*" className="studio-field" onChange={(e)=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{const id=`asset-${Date.now()}`;ed.addAsset({id,kind:"image",url:String(r.result),alt:f.name});};r.readAsDataURL(f);}} />
            </label>
            <span className="studio-field-label">Thêm SVG/icon tự tạo</span>
            <Input type="textarea" variant="plain" eventChange className="studio-field" rows={5} value={svgText} onChange={e=>setSvgText(e.target.value)} placeholder="<svg ...>...</svg>" />
            <Button type="button" className="studio-add-tile" onClick={()=>{const markup=sanitizeSvgMarkup(svgText);if(!markup){showToast?.("SVG không hợp lệ","error");return;}const id=`icon-${Date.now()}`;ed.addAsset({id,kind:"svg_icon",svgMarkup:markup,alt:"Icon tự tạo"});setSvgText("");}}>Lưu SVG vào bài học</Button>
            <span className="studio-field-label">Thư viện ảnh hệ thống</span>
            <ImageLibraryGrid onPick={onPickImageUrl} />
          </div>
        )}

        {tab === "ai" && (
          <StudioAiPanel ed={ed} showToast={showToast} />
        )}
      </div>
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
