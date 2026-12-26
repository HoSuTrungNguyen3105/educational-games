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
import { ConfirmModal } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { PAGE_BACKGROUNDS } from "../../../components/studio/pageBackgrounds.jsx";
import { DECOR_EMOJIS, PAGE_TEMPLATES } from "./pageTemplates.js";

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
    <button type="button" className="studio-add-tile" onClick={onClick}>
      <Icon />
      <span>{title}{desc && <small>{desc}</small>}</span>
    </button>
  );
}

// Màu nền mẫu cho trang bài học (màu dịu, chữ đậm vẫn đọc rõ).
const PAGE_BG_PRESETS = ["#FFFFFF", "#FFF7E0", "#FDECEC", "#E8F5E9", "#E3F2FD", "#F3E8FF", "#FFF3E0", "#E0F2F1"];

export default function EditorLibrary({ ed, games, gamesLoading, gamesError, onAddImage, onPickImageUrl, onPickBackground, showToast }) {
  const [tab, setTab] = useState("content");
  const [gameQuery, setGameQuery] = useState("");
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
    <div className="studio-library edu-flex edu-shrink-0 edu-border-r edu-border-e7d9be edu-bg-fffbf2 edu-min-h-0">
      {/* Rail dọc (§5.2) */}
      <div className="studio-library-rail edu-w-62px edu-shrink-0 edu-flex edu-flex-col edu-items-stretch edu-gap-1 edu-p-1-5 edu-border-r edu-border-e7d9be-70 edu-overflow-y-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`studio-rail-btn ${tab === t.id ? "is-active" : ""}`}>
              <Icon />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel theo tab (§5.3) */}
      <div className="studio-library-panel edu-w-248px edu-shrink-0 edu-overflow-y-auto edu-p-3 edu-min-h-0">
        {tab === "pages" && (
          <div>
            <button type="button" className="studio-add-tile" onClick={ed.addPage}>
              <Plus />
              <span>Thêm trang mới</span>
            </button>
            <div className="edu-mt-3 edu-space-y-1-5">
              {ed.pages.map((p, i) => (
                <button key={p.id} type="button" onClick={() => ed.selectPage(p.id)}
                  className="edu-w-full edu-text-left edu-px-3 edu-py-2-5 edu-rounded-10px edu-border edu-transition"
                  style={{
                    borderColor: ed.currentPage?.id === p.id ? "#2F6FED" : "#E7D9BE",
                    background: ed.currentPage?.id === p.id ? "#F4F8FF" : "#fff",
                  }}>
                  <span className="edu-block edu-text-13-5px edu-font-semibold edu-text-ink edu-truncate">
                    {i + 1}. {p.title || `Trang ${i + 1}`}
                  </span>
                  <span className="edu-block edu-text-12px edu-text-8a7c63">{p.elements.length} phần tử</span>
                </button>
              ))}
            </div>
            <p className="edu-mt-3 edu-text-12px edu-leading-relaxed edu-text-8a7c63">
              Thêm/nhân bản/xoá/đổi tên/sắp xếp trang ở dải trang phía dưới editor.
            </p>

            {/* Nền của TRANG đang chọn — trang mới thêm ra sẽ kế thừa nền này. */}
            {ed.currentPage && (
              <div className="edu-mt-4 edu-border-t edu-border-e7d9be-80 edu-pt-3">
                <span className="studio-field-label">Nền trang đang chọn</span>
                <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-1-5">
                  {PAGE_BG_PRESETS.map((c) => (
                    <button key={c} type="button" title={`Nền ${c}`}
                      onClick={() => ed.setPageBackground(ed.currentPage.id, { type: "color", value: c })}
                      className="edu-w-7 edu-h-7 edu-rounded-lg edu-border edu-transition"
                      style={{
                        background: c,
                        borderColor: ed.currentPage.background?.type === "color" && ed.currentPage.background?.value === c ? "#2F6FED" : "#E7D9BE",
                        boxShadow: ed.currentPage.background?.type === "color" && ed.currentPage.background?.value === c ? "0 0 0 2px #Bcd2fb" : undefined,
                      }} />
                  ))}
                  <input type="color" title="Màu tuỳ chọn"
                    value={ed.currentPage.background?.type === "color" ? ed.currentPage.background.value : "#FFFFFF"}
                    onChange={(e) => ed.setPageBackground(ed.currentPage.id, { type: "color", value: e.target.value })}
                    className="edu-w-9 edu-h-9 edu-shrink-0 edu-rounded-lg edu-border edu-border-e7d9be edu-cursor-pointer edu-bg-white" />
                </div>
                {onPickBackground && (
                  <button type="button" onClick={onPickBackground}
                    className="edu-mt-2-2c9310 edu-w-full edu-inline-flex edu-items-center edu-justify-center edu-gap-2 edu-px-3 edu-py-2 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white edu-text-12-5px edu-font-semibold edu-text-ink edu-hover-bg-f4f8ff">
                    <ImageIcon className="edu-w-4 edu-h-4" /> Chọn ảnh làm nền
                  </button>
                )}
                {ed.currentPage.background?.type === "image" && ed.currentPage.background?.value && (
                  <img src={ed.currentPage.background.value} alt="" className="edu-mt-2-2c9310 edu-w-full edu-h-16 edu-object-cover edu-rounded-10px edu-border edu-border-e7d9be" />
                )}
                {ed.currentPage.background ? (
                  <button type="button"
                    onClick={() => ed.setPageBackground(ed.currentPage.id, null)}
                    className="edu-mt-2-2c9310 edu-text-12-5px edu-font-semibold edu-text-d64545">
                    Xoá nền (về trắng mặc định)
                  </button>
                ) : null}
                <p className="edu-mt-2-2c9310 edu-text-12px edu-leading-relaxed edu-text-8a7c63">
                  Nền áp cho trang đang chọn. Bấm “Thêm trang”, trang mới sẽ dùng ngay nền này.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "background" && (
          <div>
            <span className="studio-field-label">Nền của trang đang chọn</span>
            <div className="edu-grid edu-grid-cols-2 edu-gap-2">
              {PAGE_BACKGROUNDS.map((b) => {
                const active = currentBg === b.id;
                return (
                  <button key={b.id} type="button" onClick={() => ed.patchPage({ background: b.id })}
                    className="edu-text-left edu-rounded-10px edu-border edu-p-1-5 edu-transition"
                    style={{
                      borderColor: active ? "#2F6FED" : "#E7D9BE",
                      background: active ? "#F4F8FF" : "#fff",
                      boxShadow: active ? "0 0 0 2px rgba(47,111,237,0.15)" : "none",
                    }}>
                    <span className="edu-block edu-h-12 edu-rounded-md edu-border edu-border-black-10"
                      style={b.preview} />
                    <span className="edu-mt-1-cc2c9a edu-block edu-text-12px edu-font-semibold edu-text-ink">{b.label}</span>
                    <span className="edu-block edu-text-10-5px edu-text-8a7c63 edu-leading-tight">{b.hint}</span>
                  </button>
                );
              })}
            </div>
            <p className="edu-mt-2-2c9310 edu-text-11-5px edu-leading-relaxed edu-text-8a7c63">
              Nền áp riêng cho trang đang chọn. Nền được lưu cùng bài học nên học sinh
              mở bài sẽ thấy đúng như bản soạn.
            </p>

            <span className="studio-field-label" style={{ marginTop: 12 }}>Mẫu trang dựng sẵn</span>
            <div className="edu-space-y-1-5">
              {PAGE_TEMPLATES.map((tpl) => (
                <button key={tpl.id} type="button" onClick={() => applyTemplate(tpl)}
                  className="edu-w-full edu-flex edu-items-center edu-gap-2-5 edu-p-2 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white edu-text-left edu-hover-bg-fff6e7 edu-transition">
                  <span className="edu-w-11 edu-h-11 edu-shrink-0 edu-rounded-lg edu-border edu-border-black-10"
                    style={PAGE_BACKGROUNDS.find((b) => b.id === tpl.background)?.preview} />
                  <span className="edu-min-w-0-179d12">
                    <span className="edu-block edu-text-12-5px edu-font-semibold edu-text-ink edu-truncate">{tpl.name}</span>
                    <span className="edu-block edu-text-11px edu-text-8a7c63 edu-truncate">{tpl.desc}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="edu-mt-2-2c9310 edu-text-11-5px edu-leading-relaxed edu-text-8a7c63">
              Mẫu thay nội dung trang hiện tại bằng bố cục dựng sẵn — vẫn sửa/kéo từng
              phần tử được, và hoàn tác bằng nút Undo.
            </p>
          </div>
        )}

        {tab === "decor" && (
          <div>
            <span className="studio-field-label">Bấm để thêm hình trang trí</span>
            <div className="edu-grid edu-grid-cols-4 edu-gap-1-5">
              {DECOR_EMOJIS.map((d) => (
                <button key={d.emoji} type="button" title={d.label}
                  onClick={() => ed.addElement("decor", { emoji: d.emoji })}
                  className="edu-aspect-square edu-grid edu-place-items-center edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white edu-text-24px edu-hover-bg-fff6e7 edu-hover-border-d9c79e edu-transition">
                  {d.emoji}
                </button>
              ))}
            </div>
            <p className="edu-mt-2-2c9310 edu-text-11-5px edu-leading-relaxed edu-text-8a7c63">
              Hình trang trí đứng riêng trên trang: kéo để đổi chỗ, kéo góc để phóng to.
              Đổi emoji khác ở panel thuộc tính bên phải.
            </p>
          </div>
        )}

        {tab === "content" && (
          <div className="edu-space-y-2">
            <AddTile icon={Heading1} title="Tiêu đề" desc="Chữ lớn đầu trang" onClick={() => ed.addElement("title")} />
            <AddTile icon={Type} title="Đoạn văn" desc="Nội dung kiến thức" onClick={() => ed.addElement("text")} />
            <AddTile icon={StickyNote} title="Ghi chú" desc="Khung ghi chú nổi bật" onClick={() => ed.addElement("note")} />
            <AddTile icon={ImageIcon} title="Hình ảnh" desc="Chọn từ thư viện ảnh" onClick={onAddImage} />
          </div>
        )}

        {tab === "question" && (
          <div className="edu-space-y-2">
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
            <p className="edu-text-12px edu-leading-relaxed edu-text-8a7c63 edu-pt-1">
              Chỉ gồm các dạng câu hỏi hệ thống chấm được thật. Các dạng khác (nhiều đáp án, nối cặp, kéo thả…) sẽ bổ sung khi có runtime chấm.
            </p>
          </div>
        )}

        {tab === "games" && (
          <div>
            <div className="edu-relative">
              <Search className="edu-w-4 edu-h-4 edu-absolute edu-left-2-5 edu-top-1-2 edu-translate-y-1-2 edu-text-8a7c63" />
              <input value={gameQuery} onChange={(e) => setGameQuery(e.target.value)}
                placeholder="Tìm game…" className="studio-field" style={{ paddingLeft: 32 }} />
            </div>
            <div className="edu-mt-2-5 edu-space-y-1-5">
              {gamesLoading && <p className="edu-text-13px edu-text-8a7c63 edu-py-4 edu-text-center">Đang tải danh sách game…</p>}
              {gamesError && <p className="edu-text-13px edu-text-d64545 edu-py-2">{gamesError}</p>}
              {!gamesLoading && filteredGames.length === 0 && (
                <p className="edu-text-13px edu-text-8a7c63 edu-py-4 edu-text-center">Không có game nào khớp.</p>
              )}
              {filteredGames.map((g) => {
                const thumb = thumbnailForGame({ id: g._id, name: g.name, thumbnail: g.thumbnail });
                return (
                  <div key={g._id} className="edu-flex edu-items-center edu-gap-2-5 edu-p-2 edu-rounded-10px edu-border edu-border-e7d9be edu-bg-white">
                    <div className="edu-w-11 edu-h-11 edu-rounded-lg edu-overflow-hidden edu-shrink-0 edu-grid edu-place-items-center" style={{ background: "#EFE6D2" }}>
                      {thumb
                        ? <img src={thumb} alt="" className="edu-w-full edu-h-full edu-object-cover" />
                        : <Gamepad2 className="edu-w-5 edu-h-5 edu-text-8a7c63" />}
                    </div>
                    <div className="edu-min-w-0-179d12 edu-flex-1">
                      <p className="edu-text-13px edu-font-semibold edu-text-ink edu-truncate">{g.name}</p>
                      <p className="edu-text-11-5px edu-text-8a7c63 edu-truncate">{g.subject || "—"}</p>
                    </div>
                    <button type="button" onClick={() => ed.addElement("game", { gameId: g._id })}
                      className="edu-shrink-0 edu-inline-flex edu-items-center edu-gap-1 edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-12px edu-font-semibold edu-text-white"
                      style={{ background: "#1B998B" }}>
                      <Plus className="edu-w-3-5 edu-h-3-5" /> Thêm
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="edu-mt-3 edu-text-12px edu-leading-relaxed edu-text-8a7c63">
              Game được gắn bằng tham chiếu — học sinh bấm vào phần tử game để mở game ở trang chơi riêng.
            </p>
          </div>
        )}

        {tab === "images" && (
          <ImageLibraryGrid onPick={onPickImageUrl} />
        )}

        {tab === "ai" && (
          <StudioAiPanel ed={ed} showToast={showToast} />
        )}
      </div>
      <ConfirmModal {...confirmProps} />
    </div>
  );
}
