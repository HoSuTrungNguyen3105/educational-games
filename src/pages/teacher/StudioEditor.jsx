import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, CircleAlert, CircleCheck, Eye, Globe, LayoutList, Plus, Redo2, Save,
  SlidersHorizontal, Sparkles, Undo2, Undo, X,
} from "lucide-react";
import { navigate } from "../../lib/router.js";
import { gameService } from "../../services/api.js";
import { setupService } from "../../services/setupService.js";
import { useLessonEditor } from "../../hooks/useLessonEditor.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import { ConfirmModal, ErrorState, Loader, Modal, Button, Input } from "../../components/ui";
import LessonCanvas from "../../components/studio/LessonCanvas.jsx";
import LessonPlayer from "../../components/studio/LessonPlayer.jsx";
import { isLessonAnswerCorrect } from "../../components/studio/lessonAnswer.js";
import EditorLibrary from "./studio/EditorLibrary.jsx";
import PropsPanel from "./studio/PropsPanel.jsx";
import PageStrip from "./studio/PageStrip.jsx";
import LessonFlowEditor from "./studio/LessonFlowEditor.jsx";
import { DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import ImagePickerModal from "./studio/ImagePicker.jsx";
import "../../styles/pages/teacher/studio/studio.css";

// StudioEditor — trang soạn bài học của trang Tạo bài học AI
// (/dashboard/ai-lesson-creator/:lessonId, render toàn màn hình không
// sidebar — xem STANDALONE_EDITORS ở TeacherApp).
// Bố cục bám Phần B đặc tả: header (§5.1) · rail + thư viện trái
// (§5.2/5.3) · canvas giữa (§5.4) · panel thuộc tính phải (§5.5) ·
// dải trang dưới (§5.6) · thanh trạng thái (§5.7).
// TeacherLayout chưa render <Toast> nên MỌI phản hồi (lưu/xuất bản)
// đều hiển thị ngay trong header/thanh trạng thái của trang này,
// không phụ thuộc toast toàn cục.

const TYPE_LABELS = {
  title: "Tiêu đề", text: "Đoạn văn", note: "Ghi chú",
  media:"Hình ảnh", image: "Hình ảnh", icon:"Biểu tượng", rich_html:"HTML nhỏ", simulation:"Mô phỏng", question: "Câu hỏi", game: "Trò chơi",
};

export default function StudioEditor({ lessonId, showToast }) {
  const ed = useLessonEditor(lessonId);
  const { askConfirm, confirmProps } = useConfirm();

  const [games, setGames] = useState([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [gamesError, setGamesError] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [picker, setPicker] = useState({ open: false, targetId: null });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState(null); // "pages" | "add" | "props"
  const [publishing, setPublishing] = useState(false);
  const [publishErrors, setPublishErrors] = useState(null);
  const [notice, setNotice] = useState(null); // { tone: "success"|"error", text }
  const [hideRestored, setHideRestored] = useState(false);

  const edRef = useRef(null);
  useEffect(() => { edRef.current = ed; });
  const bypassRef = useRef(false);

  useEffect(() => {
    let alive = true;
    gameService.list({})
      .then((list) => { if (alive) { setGames(Array.isArray(list) ? list : []); setGamesLoading(false); } })
      .catch((e) => { if (alive) { setGamesError(e?.message || "Không tải được danh sách game"); setGamesLoading(false); } });
    setupService.listSubjects()
      .then((list) => { if (alive) setSubjects(Array.isArray(list) ? list : []); })
      .catch(() => { /* môn học chỉ là gợi ý — lỗi thì bỏ qua */ });
    return () => { alive = false; };
  }, []);

  const gameById = useMemo(() => {
    const map = {};
    for (const g of games) map[g._id] = g;
    return map;
  }, [games]);

  const sensors = useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}));
  const handleDragEnd = ({active,over}) => {
    if(!over || active.id===over.id) return;
    const [aKind,aId]=String(active.id).split(/:(.+)/); const [oKind,oId]=String(over.id).split(/:(.+)/);
    if(aKind==="page" && oKind==="page") ed.reorderPages(aId,oId);
    else if(aKind==="element" && oKind==="element") {
      const from=ed.pages.find(p=>p.elements.some(e=>e.id===aId));
      const to=ed.pages.find(p=>p.elements.some(e=>e.id===oId));
      if(from&&to&&from.id!==to.id) ed.moveElementToPage(aId,to.id,to.elements.findIndex(e=>e.id===oId));
      else ed.reorderElements(aId,oId);
    } else if(aKind==="element" && oKind==="page-drop") ed.moveElementToPage(aId,oId);
    else if(aKind==="element" && oKind==="page") ed.moveElementToPage(aId,oId);
  };
  useEffect(() => {
    if (!notice || notice.tone !== "success") return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // ── Rời trang khi chưa lưu (§5.1): chặn ở cả 3 đường — đóng/refresh
  // tab (beforeunload), đổi hash trong app (hashchange, kèm khôi phục
  // vị trí + hộp xác nhận), và nút Quay lại của editor. Bản nháp chưa
  // lưu còn được hook giữ ở sessionStorage nên kể cả khi trình duyệt
  // đã kịp tháo trang, quay lại editor là khôi phục được.
  useEffect(() => {
    if (!ed.dirty) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [ed.dirty]);

  const leaveGuard = useCallback((targetHash) => {
    askConfirm({
      title: "Bài học chưa lưu xong",
      message: "Bấm “Lưu & rời đi” để lưu bản mới nhất trước. Nếu lưu thất bại, bản nháp vẫn được giữ trong trình duyệt này và tự khôi phục khi bạn quay lại.",
      confirmLabel: "Lưu & rời đi",
      danger: false,
      onConfirm: async () => {
        await edRef.current?.save();
        bypassRef.current = true;
        window.location.hash = targetHash;
      },
    });
  }, [askConfirm]);

  useEffect(() => {
    const onHash = () => {
      if (bypassRef.current) { bypassRef.current = false; return; }
      if (!edRef.current?.dirty) return;
      const h = window.location.hash;
      if (!h.startsWith(`#/dashboard/ai-lesson-creator/${lessonId}`)) {
        window.location.hash = `#/dashboard/ai-lesson-creator/${lessonId}`;
        leaveGuard(h);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [lessonId, leaveGuard]);

  const goBack = () => {
    if (!ed.dirty) { navigate("/dashboard/ai-lesson-creator"); return; }
    leaveGuard("#/dashboard/ai-lesson-creator");
  };

  // Undo/redo bằng phím (bỏ qua khi đang gõ trong ô nhập).
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) { e.preventDefault(); edRef.current?.undo(); }
      else if ((key === "z" && e.shiftKey) || key === "y") { e.preventDefault(); edRef.current?.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── Thao tác ─────────────────────────────────────────────────────────
  const addImageWithPicker = useCallback(() => {
    const id = ed.addElement("media");
    if (id) setPicker({ open: true, targetId: id });
  }, [ed]);

  const handlePublish = async () => {
    const errors=[];
    if(!ed.doc.subjectId) errors.push({field:"subjectId",message:"Chưa chọn môn học"});
    if(!ed.doc.grade) errors.push({field:"grade",message:"Chưa chọn lớp"});
    ed.pages.forEach((page,pageIndex)=>page.elements.forEach((el,elementIndex)=>{if(el.type==="question"&&!(Number(el.props?.points)>0))errors.push({pageId:page.id,pageIndex,elementId:el.id,elementIndex,field:"points",message:"Câu hỏi phải có points lớn hơn 0"});}));
    if(errors.length){setPublishErrors(errors);return;}
    setPublishing(true);
    setNotice(null);
    const res = await ed.publish();
    setPublishing(false);
    if (res.ok) {
      setNotice({ tone: "success", text: "Đã xuất bản — học sinh đã xem được bài học này." });
      showToast?.("Đã xuất bản bài học", "success");
    } else if (res.errors?.length) {
      setPublishErrors(res.errors);
    } else {
      setNotice({ tone: "error", text: res.message || "Xuất bản thất bại" });
    }
  };

  const handleUnpublish = async () => {
    setPublishing(true);
    const res = await ed.unpublish();
    setPublishing(false);
    if (res.ok) setNotice({ tone: "success", text: "Đã gỡ xuất bản — học sinh không còn thấy bài học." });
    else setNotice({ tone: "error", text: res.message || "Gỡ xuất bản thất bại" });
  };

  const gotoPublishError = (err) => {
    if (err.pageId) ed.selectPage(err.pageId);
    if (err.elementId) ed.selectElement(err.elementId);
    else ed.selectElement(null);
    setPublishErrors(null);
  };

  if (ed.loading) {
    return <div className="studio-editor__layout admin-flex-row"><Loader label="Đang tải bài học..." /></div>;
  }
  if (ed.loadError || !ed.doc) {
    return <ErrorState subtitle={ed.loadError || "Không tải được bài học"} onRetry={() => window.location.reload()} />;
  }

  const saveLabel = ed.saveState === "saving" ? "Đang lưu…"
    : ed.saveState === "error" ? "Chưa lưu được"
    : ed.saveState === "dirty" ? "Chưa lưu"
    : `Đã lưu${ed.lastSavedAt ? ` lúc ${ed.lastSavedAt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : ""}`;
  const pageElements = ed.currentPage?.elements.length || 0;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
    <div className="studio-editor">
      {/* ── Header (§5.1) ─────────────────────────────────────────── */}
      <header className="studio-editor__header admin-flex-row admin-bg-surface studio-header">
        <Button type="button" onClick={goBack}
          className="studio-editor__button">
          <ArrowLeft className="studio-editor__arrow-left" /> Danh sách
        </Button>
        <span className="studio-editor__text studio-header-brand">
          <Sparkles className="studio-editor__sparkles" style={{ color: "#8B5CF6" }} /> Tạo bài học
        </span>
        <Input variant="plain" eventChange
          value={ed.doc.title}
          onChange={(e) => ed.setMeta({ title: e.target.value }, true)}
          onBlur={() => ed.endTransient()}
          placeholder="Tên bài học…"
          className="studio-editor__field admin-flex-grow admin-bg-surface"
        />
        <span className={`studio-editor__text--2 admin-white-text admin-pill ${ed.status === "published" ? "" : ""}`}
          style={{ background: ed.status === "published" ? "#1B998B" : "#8A7C63" }}>
          {ed.status === "published" ? "Đã xuất bản" : "Nháp"}
        </span>
        <span className="studio-editor__text--3"
          style={{ color: ed.saveState === "error" ? "#D64545" : ed.saveState === "dirty" || ed.saveState === "saving" ? "#B45309" : "#1B998B" }}>
          {saveLabel}
        </span>
        <div className="studio-editor__layout--2 admin-flex-row">
          <Button type="button" title="Hoàn tác (Ctrl+Z)" disabled={!ed.canUndo} onClick={ed.undo}
            className="studio-editor__button--2 admin-bg-surface studio-header-undo">
            <Undo2 className="studio-editor__undo2" />
          </Button>
          <Button type="button" title="Làm lại (Ctrl+Shift+Z)" disabled={!ed.canRedo} onClick={ed.redo}
            className="studio-editor__button--2 admin-bg-surface studio-header-redo">
            <Redo2 className="studio-editor__redo2" />
          </Button>
          <Button type="button" onClick={() => ed.save()} disabled={!ed.dirty || ed.saving}
            className="studio-editor__button--3 admin-bg-surface studio-header-save">
            <Save className="studio-editor__save" /> Lưu nháp
          </Button>
          <Button type="button" onClick={() => setPreviewOpen(true)}
            className="studio-editor__button--4 admin-white-text studio-header-preview"
            style={{ background: "#8B5CF6" }}>
            <Eye className="studio-editor__eye" /> Xem trước
          </Button>
          {ed.status === "published" ? (
            <Button type="button" onClick={handleUnpublish} disabled={publishing}
              className="studio-editor__button--5 admin-bg-surface studio-header-publish">
              <Undo className="studio-editor__undo" /> Gỡ xuất bản
            </Button>
          ) : (
            <Button type="button" onClick={handlePublish} disabled={publishing}
              className="studio-editor__button--6 admin-white-text studio-header-publish"
              style={{ background: "#1B998B" }}>
              <Globe className="studio-editor__globe" /> {publishing ? "Đang xử lý…" : "Xuất bản"}
            </Button>
          )}
        </div>
      </header>

      {/* ── Thông báo trong trang (thay toast toàn cục) ───────────── */}
      {(notice || (ed.restoredDraft && !hideRestored) || ed.saveError) && (
        <div className="studio-editor__block">
          {notice && (
            <div className="studio-editor__layout--3 admin-flex-row"
              style={{
                background: notice.tone === "success" ? "#DBF1EE" : "#FDECEC",
                color: notice.tone === "success" ? "#0C5B52" : "#7A1F1F",
              }}>
              {notice.tone === "success" ? <CircleCheck className="studio-editor__circle-check" /> : <CircleAlert className="studio-editor__circle-alert" />}
              <span className="studio-editor__text--4 admin-flex-grow">{notice.text}</span>
              <Button type="button" onClick={() => setNotice(null)} className="studio-editor__button--7">×</Button>
            </div>
          )}
          {ed.saveError && (
            <div className="studio-editor__layout--3 admin-flex-row" style={{ background: "#FDECEC", color: "#7A1F1F" }}>
              <CircleAlert className="studio-editor__circle-alert" />
              <span className="studio-editor__text--4 admin-flex-grow">Lưu thất bại: {ed.saveError}</span>
              <Button type="button" onClick={() => ed.save()} className="studio-editor__button--8">Thử lưu lại</Button>
            </div>
          )}
          {ed.restoredDraft && !hideRestored && (
            <div className="studio-editor__layout--3 admin-flex-row" style={{ background: "#FFF3C4", color: "#5B4A12" }}>
              <CircleAlert className="studio-editor__circle-alert" />
              <span className="studio-editor__text--4 admin-flex-grow">Đã khôi phục bản chưa lưu từ lần soạn trước trong trình duyệt này.</span>
              <Button type="button" onClick={() => setHideRestored(true)} className="studio-editor__button--7">×</Button>
            </div>
          )}
        </div>
      )}

      {/* ── Thân editor: thư viện | canvas | thuộc tính ───────────── */}
      <div className="studio-editor__layout--4 admin-flex-row admin-flex-grow studio-body">
        <EditorLibrary
          ed={ed}
          games={games} gamesLoading={gamesLoading} gamesError={gamesError}
          onAddImage={addImageWithPicker}
          onPickImageUrl={(url) => { const assetId=`asset-${Date.now()}`; ed.addAsset({id:assetId,kind:"image",url,alt:"Ảnh bài học"}); ed.addElement("media", { assetId, imageUrl: url }); }}
          onPickBackground={() => setPicker({ open: true, targetId: "__background__" })}
          showToast={showToast}
        />
        <div className="studio-editor__layout--5 admin-flex-row admin-flex-grow admin-min-width-zero">
          <div className="studio-canvas-scroll">
            <div className="lesson-editor-modebar">
              <Button type="button" className={ed.currentPage?.layoutMode!=="free"?"is-active":""} onClick={()=>ed.patchPage({layoutMode:"flow"})}>Flow</Button>
              <Button type="button" className={ed.currentPage?.layoutMode==="free"?"is-active":""} onClick={()=>ed.patchPage({layoutMode:"free"})}>Free 1280×720</Button>
              <Button type="button" onClick={ed.resetDefault}>Đặt lại mặc định</Button>
              {ed.currentPage?.layoutMode==="free" && ["left","center","right","top","middle","bottom"].map(a=><Button key={a} type="button" disabled={!ed.selectedElement} onClick={()=>ed.alignSelected(a)}>{a}</Button>)}
              <span>{ed.currentPage?.layoutMode==="free"?"Snap lưới 20px":"Kéo tay cầm để sắp xếp, không đè chữ"}</span>
            </div>
            <div className="studio-canvas-frame" style={{ maxWidth: 1120, margin: "0 auto" }}>
              {ed.currentPage?.layoutMode==="free" ? <LessonCanvas
                page={ed.currentPage}
                gameById={gameById}
                showAnswer
                mode="edit"
                selectedId={ed.selectedId}
                onSelect={ed.selectElement}
                onGeoStart={ed.beginTransient}
                onGeoChange={(id, geo) => ed.patchElement(id, geo, true)}
                onGeoEnd={ed.endTransient}
              /> : <LessonFlowEditor ed={ed} gameById={gameById} />}
            </div>
          </div>
          {/* Thanh trạng thái (§5.7) */}
          <div className="studio-editor__layout--6 admin-muted-text admin-flex-row admin-bg-surface studio-statusbar">
            <span>{ed.currentPage?.layoutMode==="free"?"Canvas 1280 × 720":"Flow · tự giãn chiều cao"}</span>
            <span>Trang {(ed.pages.findIndex((p) => p.id === ed.currentPage?.id) + 1) || 1}/{ed.pages.length}</span>
            <span>{pageElements} phần tử ở trang này</span>
            <span className="studio-editor__text--5">
              {ed.selectedElement ? `Đang chọn: ${TYPE_LABELS[ed.selectedElement.type] || ed.selectedElement.type}` : "Chưa chọn phần tử"}
            </span>
            <span className="studio-editor__text--6">{saveLabel}</span>
          </div>
        </div>
        <PropsPanel
          ed={ed}
          games={games} gameById={gameById} subjects={subjects}
          onPickImage={(elId) => setPicker({ open: true, targetId: elId })}
          onPickCover={() => setPicker({ open: true, targetId: "__cover__" })}
        />
      </div>

      {/* ── Dải trang (§5.6) ──────────────────────────────────────── */}
      <PageStrip ed={ed} gameById={gameById} />

      {/* ── Điều hướng mobile: Trang / Thêm / Sửa / Xem / Lưu ─────── */}
      <nav className="studio-mobile-nav" aria-label="Thao tác soạn bài">
        <Button type="button" className={mobileSheet === "pages" ? "is-active" : ""}
          onClick={() => setMobileSheet("pages")}>
          <LayoutList /> <span>Trang</span>
        </Button>
        <Button type="button" className={mobileSheet === "add" ? "is-active" : ""}
          onClick={() => setMobileSheet("add")}>
          <Plus /> <span>Thêm</span>
        </Button>
        <Button type="button" className={mobileSheet === "props" ? "is-active" : ""}
          onClick={() => setMobileSheet("props")}>
          <SlidersHorizontal /> <span>Sửa</span>
        </Button>
        <Button type="button" onClick={() => setPreviewOpen(true)}>
          <Eye /> <span>Xem</span>
        </Button>
        <Button type="button" onClick={() => ed.save()} disabled={!ed.dirty || ed.saving}>
          <Save /> <span>{ed.saving ? "Đang lưu" : "Lưu"}</span>
        </Button>
      </nav>

      {mobileSheet && (
        <div className="studio-mobile-sheet-wrap">
          <Button type="button" className="studio-mobile-sheet-backdrop"
            onClick={() => setMobileSheet(null)} aria-label="Đóng bảng" />
          <section className="studio-mobile-sheet" role="dialog" aria-modal="true"
            aria-label={mobileSheet === "pages" ? "Danh sách trang" : mobileSheet === "add" ? "Thêm nội dung" : "Thuộc tính"}>
            <header className="studio-mobile-sheet-head">
              <strong>
                {mobileSheet === "pages" ? "Trang học" : mobileSheet === "add" ? "Thêm nội dung" : "Thuộc tính & thông tin"}
              </strong>
              <Button type="button" onClick={() => setMobileSheet(null)} aria-label="Đóng">
                <X />
              </Button>
            </header>
            <div className="studio-mobile-sheet-body">
              {mobileSheet === "pages" && <PageStrip ed={ed} gameById={gameById} />}
              {mobileSheet === "add" && (
                <EditorLibrary
                  ed={ed}
                  games={games} gamesLoading={gamesLoading} gamesError={gamesError}
                  onAddImage={addImageWithPicker}
                  onPickImageUrl={(url) => { const assetId=`asset-${Date.now()}`; ed.addAsset({id:assetId,kind:"image",url,alt:"Ảnh bài học"}); ed.addElement("media", { assetId, imageUrl: url }); }}
                  onPickBackground={() => setPicker({ open: true, targetId: "__background__" })}
                  showToast={showToast}
                />
              )}
              {mobileSheet === "props" && (
                <PropsPanel
                  ed={ed}
                  games={games} gameById={gameById} subjects={subjects}
                  onPickImage={(elId) => setPicker({ open: true, targetId: elId })}
                  onPickCover={() => setPicker({ open: true, targetId: "__cover__" })}
                />
              )}
            </div>
          </section>
        </div>
      )}

      {/* ── Chọn ảnh ──────────────────────────────────────────────── */}
      <ImagePickerModal
        open={picker.open}
        onClose={() => setPicker({ open: false, targetId: null })}
        onPick={(url) => {
          // targetId "__cover__" = ảnh bìa của bài (meta); "__background__"
          // = ảnh nền của trang đang chọn — cùng một modal thư viện ảnh
          // dùng chung cho phần tử image, ảnh bìa lẫn nền trang.
          if (picker.targetId === "__cover__") ed.setMeta({ coverImage: url });
          else if (picker.targetId === "__background__") {
            if (ed.currentPage) ed.setPageBackground(ed.currentPage.id, { type: "image", value: url });
          }
          else if (picker.targetId) { const assetId=`asset-${Date.now()}`; ed.addAsset({id:assetId,kind:"image",url,alt:"Ảnh bài học"}); ed.patchElementProps(picker.targetId, { assetId, imageUrl: url }); }
        }}
      />

      {/* ── Lỗi xuất bản (§15): bấm vào lỗi → nhảy tới phần tử ────── */}
      {publishErrors && (
        <Modal onClose={() => setPublishErrors(null)} wide>
          <h3 className="studio-editor__subsection-title">Chưa thể xuất bản</h3>
          <p className="studio-editor__text--7 admin-muted-text">
            Còn {publishErrors.length} vấn đề cần sửa. Bấm vào từng dòng để nhảy tới đúng trang và phần tử.
          </p>
          <div className="studio-editor__block--2">
            {publishErrors.map((err, i) => (
              <Button key={i} type="button" onClick={() => gotoPublishError(err)}
                className="studio-editor__button--9 admin-bg-surface">
                <span className="studio-editor__text--8">
                  {typeof err.pageIndex === "number" ? `Trang ${err.pageIndex + 1}` : "Thông tin bài học"}
                  {err.field ? ` · ${err.field}` : ""}
                </span>
                <span className="studio-editor__text--9">{err.message}</span>
              </Button>
            ))}
          </div>
          <div className="studio-editor__layout--7 admin-flex-row">
            <Button type="button" onClick={() => setPublishErrors(null)}
              className="studio-editor__button--10 admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Đã hiểu</Button>
          </div>
        </Modal>
      )}

      {/* ── Xem trước như học sinh (§14) ──────────────────────────── */}
      {previewOpen && (
        <LessonPlayer
          lesson={{ ...ed.doc, status: ed.status }}
          gameById={gameById}
          preview
          checkAnswer={(el, value) => isLessonAnswerCorrect(el, value)}
          onPlayGame={(gameId) => window.open(`#/play/${gameId}`, "_blank")}
          onExit={() => setPreviewOpen(false)}
        />
      )}

      <ConfirmModal {...confirmProps} />
    </div>
    </DndContext>
  );
}
