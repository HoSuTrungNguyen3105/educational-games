import { useEffect, useState } from 'react'
import { navigate } from '../../lib/router.js'
import { templateService } from '../../services/api.js'
import { injectApiBridge, detectApiMarkers } from '../../lib/apiBridge.js'
import { processGameHtml } from '../../game-html/injectTaskBridge.js'
import { loadTemplateHtml, isHtmlUrl } from '../../lib/hooks.js'
import { PrimaryButton, GhostButton, Field, TemplateThumb, Input } from '../../components/ui'
import ImagePickerModal from './studio/ImagePicker.jsx'
import { Image as ImageIcon } from 'lucide-react'

const CATEGORY_OPTIONS = [
  { value: "quiz", label: "Trắc nghiệm" }, { value: "reflex", label: "Phản xạ" },
  { value: "science", label: "Khoa học" }, { value: "language", label: "Ngôn ngữ" },
  { value: "math", label: "Toán học" }, { value: "geography", label: "Địa lý" },
  { value: "history", label: "Lịch sử" }, { value: "puzzle", label: "Ghép hình" },
  { value: "strategy", label: "Chiến thuật" }, { value: "arcade", label: "Trò chơi điện tử" },
  { value: "group", label: "Theo nhóm" }, { value: "seasonal", label: "Lễ hội" },
  { value: "memory", label: "Trí nhớ" }, { value: "logic", label: "Tư duy" },
  { value: "adventure", label: "Phiêu lưu" },
];

const EMPTY = { name: "", description: "", type: "play-to-learn", category: "quiz", ring: "#1D2E4A", htmlUrl: "", thumbnail: "", status: "draft", playMode: "solo" };

const THUMB_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const THUMB_MAX_MB = 2;

function isHttpUrl(value) {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export default function TemplateFormPage({ showToast, route }) {
  const templateId = route?.params?.templateId;
  const isEdit = !!templateId;

  const [form, setForm] = useState({ ...EMPTY });
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("html");
  // HTML tải về lúc mở form (để so sánh khi người dùng sửa) + link gốc trong DB.
  // Không sửa HTML → gửi lại link gốc, server giữ file cũ (không tạo file thừa).
  const [originalHtml, setOriginalHtml] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  // Thumbnail qua URL / thư viện ảnh: ô dán URL tách khỏi form.thumbnail
  // (thumbnail có thể là dataURL rất dài từ file upload, không đổ vào ô URL).
  const [thumbUrlInput, setThumbUrlInput] = useState("");
  const [thumbUrlError, setThumbUrlError] = useState("");
  const [showImagePicker, setShowImagePicker] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    (async () => {
      try {
        const list = await templateService.list();
        const t = list.find(x => x._id === templateId);
        if (!t) { setError("Không tìm thấy template"); return; }
        // htmlUrl là link file trên Supabase → tải nội dung về để sửa
        const html = await loadTemplateHtml(t, templateId);
        if (!active) return;
        setOriginalHtml(html);
        // Link gốc đang lưu trong DB (echo lại server sẽ giữ file cũ, không upload lại)
        setOriginalUrl(isHtmlUrl(t.htmlUrl) ? t.htmlUrl : html);
        setForm({ name: t.name || "", description: t.description || "", type: t.type || "play-to-learn", category: t.category || "quiz", ring: t.ring || "#1D2E4A", htmlUrl: html, thumbnail: t.thumbnail || "", status: t.status || "draft", playMode: t.playMode || "solo" });
        if (t.thumbnail && /^https?:\/\//i.test(t.thumbnail)) setThumbUrlInput(t.thumbnail);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [templateId, isEdit]);

  const onChange = (name, val) => { setForm(f => ({ ...f, [name]: val })); setError(null); };

  const onThumbFile = (file) => {
    if (!file) return;
    if (!THUMB_TYPES.includes(file.type)) { setError("Ảnh thumbnail phải là PNG, JPG, WebP hoặc GIF"); return; }
    if (file.size > THUMB_MAX_MB * 1024 * 1024) { setError(`Ảnh thumbnail vượt quá ${THUMB_MAX_MB} MB`); return; }
    const reader = new FileReader();
    reader.onload = () => { onChange("thumbnail", String(reader.result || "")); setThumbUrlInput(""); setThumbUrlError(""); };
    reader.onerror = () => setError("Không đọc được file ảnh");
    reader.readAsDataURL(file);
  };

  // Dán URL ảnh: chỉ nhận http/https hợp lệ thì mới set thumbnail = URL đó
  // (cùng cơ chế lưu như ảnh upload — thumbnail vẫn là chuỗi URL/dataURL).
  const onThumbUrl = (value) => {
    setThumbUrlInput(value);
    const url = String(value || "").trim();
    if (!url) { setThumbUrlError(""); return; }
    if (isHttpUrl(url)) {
      setThumbUrlError("");
      onChange("thumbnail", url);
    } else {
      setThumbUrlError("URL chưa hợp lệ — cần bắt đầu bằng http:// hoặc https://");
    }
  };

  const onPickLibraryImage = (url) => {
    if (!url) return;
    onChange("thumbnail", url);
    setThumbUrlInput(url);
    setThumbUrlError("");
  };

  const clearThumbnail = () => {
    onChange("thumbnail", "");
    setThumbUrlInput("");
    setThumbUrlError("");
  };

  const submit = async () => {
    if (!form.name.trim()) { setError("Tên template không được để trống"); return; }
    setSaving(true); setError(null);
    try {
      const markers = detectApiMarkers(form.htmlUrl);
      // Server tự upload HTML lên Supabase (templates/) và thumbnail lên
      // thumbnails/ — MongoDB chỉ nhận URL. Không sửa HTML → gửi lại link cũ
      // để server giữ nguyên file (không tạo file thừa).
      const htmlUnchanged = isEdit && form.htmlUrl === originalHtml;
      const payload = {
        ...form,
        htmlUrl: htmlUnchanged ? originalUrl : processGameHtml(injectApiBridge(form.htmlUrl)),
      };
      const saved = isEdit
        ? await templateService.update(templateId, payload)
        : await templateService.create(payload);
      const stored = saved?.htmlUrl;
      const savedAsFile = typeof stored === "string" && (isHtmlUrl(stored) || /^\/uploads\//.test(stored));
      // Game đóng gói sẵn (coop/learning) không có file HTML trên server —
      // htmlUrl trống là đúng thiết kế, không phải lỗi lưu.
      const builtIn = !stored && String(saved?.fileName || "").includes("/");
      const noHtmlSubmitted = htmlUnchanged && !originalHtml.trim();
      showToast(
        (markers.length > 0 ? `Auto-inject: ${markers.join(", ")} · ` : "") +
        (savedAsFile ? "Đã lưu HTML + thumbnail lên Supabase"
          : (builtIn || noHtmlSubmitted) ? "Đã lưu"
          : "Đã lưu nhưng server chưa tạo được file HTML")
      );
      navigate("/dashboard/templates");
    } catch (err) {
      setError(err.message || "Không thể lưu template");
    } finally {
      setSaving(false);
    }
  };

  const processedHtml = form.htmlUrl ? processGameHtml(injectApiBridge(form.htmlUrl)) : "";

  const TABS = [
    { key: "info", label: "Thông tin" },
    { key: "html", label: "HTML" },
    { key: "preview", label: "Preview" },
  ];

  if (loading) return <div className="edu-p-8 edu-text-center edu-text-ink-40">Đang tải...</div>;

  return (
    <div className="edu-max-w-6xl edu-mx-auto">
      <div className="edu-flex edu-items-center edu-justify-between edu-mb-4">
        <h1 className="edu-font-display edu-text-xl edu-text-ink">{isEdit ? "Sửa mẫu trò chơi" : "Thêm mẫu trò chơi"}</h1>
        <GhostButton onClick={() => navigate("/dashboard/templates")}>← Quay lại</GhostButton>
      </div>

      <div className="edu-flex edu-gap-1 edu-border-b edu-border-ink-10 edu-mb-4">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`edu-px-4 edu-py-2 edu-text-sm edu-font-body edu-transition-colors edu-border-b-2 edu-mb-px ${activeTab === tab.key ? "edu-border-ticket edu-text-ticket edu-font-semibold" : "edu-border-transparent edu-text-ink-50 edu-hover-text-ink"}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "info" && (
        <div className="edu-grid edu-grid-cols-1 edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-x-4 edu-gap-y-3">
          <Field label="Tên template">
            <input value={form.name} onChange={e => onChange("name", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-text-sm" autoComplete="off" />
          </Field>
          <Field label="Loại">
            <select value={form.type} onChange={e => onChange("type", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-bg-paper2 edu-text-sm">
              <option value="play-to-learn">Play-to-Learn</option>
              <option value="play-to-win">Play-to-Win</option>
            </select>
          </Field>
          <Field label="Thể loại">
            <select value={form.category} onChange={e => onChange("category", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-bg-paper2 edu-text-sm">
              {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Trạng thái">
            <select value={form.status} onChange={e => onChange("status", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-bg-paper2 edu-text-sm">
              <option value="draft">Bản nháp</option>
              <option value="published">Xuất bản</option>
              <option value="inactive">Vô hiệu</option>
            </select>
          </Field>
          <Field label="Chế độ chơi">
            <select value={form.playMode} onChange={e => onChange("playMode", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-bg-paper2 edu-text-sm">
              <option value="solo">Cá nhân (học sinh tự chơi)</option>
              <option value="coop">Co-op (chơi cùng bạn)</option>
              <option value="classroom">Lớp học (giáo viên điều khiển)</option>
            </select>
          </Field>
          <Field label="Ảnh thumbnail" hint="PNG/JPG/WebP/GIF, tối đa 2 MB — lưu lên Supabase, MongoDB chỉ giữ URL. Cũng có thể dán URL ảnh hoặc chọn từ Thư viện ảnh.">
            <div className="edu-space-y-2 edu-mt-0-5-f8e47d">
              <div className="edu-flex edu-items-center edu-gap-3">
                <TemplateThumb thumbnail={form.thumbnail} name={form.name} ring={form.ring} size={56} className="edu-shrink-0" />
                <input type="file" accept={THUMB_TYPES.join(",")} onChange={e => onThumbFile(e.target.files?.[0])}
                  className="edu-w-full note-card edu-px-2-5 edu-py-1-5 edu-border-ink-10 edu-focus-border-ticket edu-text-sm edu-file-mr-2 edu-file-rounded edu-file-border-0 edu-file-bg-ink-10 edu-file-px-2 edu-file-py-1 edu-file-text-ink" />
                {form.thumbnail && (
                  <button type="button" onClick={clearThumbnail}
                    className="edu-text-xs edu-text-ink-50 edu-hover-text-ticket edu-shrink-0">Xóa ảnh</button>
                )}
              </div>
              <Input value={thumbUrlInput} onChange={onThumbUrl} placeholder="Hoặc dán URL ảnh https://…" autoComplete="off" />
              {thumbUrlError && <p className="edu-text-11px edu-text-ticket">{thumbUrlError}</p>}
              <button type="button" onClick={() => setShowImagePicker(true)}
                className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-text-xs edu-font-body edu-text-ink-70 edu-hover-text-teal edu-hover-border-teal-40 edu-transition">
                <ImageIcon className="edu-w-4 edu-h-4" /> Chọn từ Thư viện ảnh
              </button>
            </div>
          </Field>
          <Field label="Màu viền">
            <div className="edu-flex edu-items-center edu-gap-1-5 edu-mt-0-5-f8e47d">
              <input type="color" value={form.ring} onChange={e => onChange("ring", e.target.value)} className="edu-w-7 edu-h-7 edu-rounded edu-border edu-border-ink-10 edu-cursor-pointer edu-flex-shrink-0" />
              <input value={form.ring} onChange={e => onChange("ring", e.target.value)} className="edu-w-full note-card edu-px-2-5 edu-py-1-5 edu-border-ink-10 edu-focus-border-ticket edu-text-sm" autoComplete="off" />
            </div>
          </Field>
          <Field label="Mô tả" className="edu-sm-col-span-2 edu-lg-col-span-3">
            <textarea value={form.description} onChange={e => onChange("description", e.target.value)}
              className="edu-w-full note-card edu-px-3 edu-py-1-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-min-h-80px edu-text-sm" />
          </Field>
        </div>
      )}

      {activeTab === "html" && (
        <div className="edu-flex edu-flex-col edu-h-calc-100vh-220px">
          <textarea value={form.htmlUrl} onChange={e => onChange("htmlUrl", e.target.value)}
            placeholder="Dán HTML template vào đây..."
            className="edu-flex-1 edu-w-full note-card edu-px-4 edu-py-3 edu-text-xs edu-font-mono edu-resize-none edu-placeholder-text-ink-30 edu-border-ink-10 edu-focus-border-ticket" />
          <p className="edu-text-xs edu-text-ink-40 edu-mt-1-cc2c9a">Sử dụng markers: <code>GAME_API_INJECT</code>, <code>GAME_PROGRESS_INJECT</code>, <code>GAME_TASK_INJECT</code> để tự inject bridge.</p>
        </div>
      )}

      {activeTab === "preview" && (
        <div className="edu-border edu-border-ink-10 edu-rounded-lg edu-overflow-hidden edu-h-calc-100vh-220px">
          {processedHtml ? (
            <iframe srcDoc={processedHtml} className="edu-w-full edu-h-full edu-border-0" title="Preview" sandbox="allow-scripts allow-same-origin" />
          ) : (
            <div className="edu-flex edu-items-center edu-justify-center edu-h-full edu-text-ink-30 edu-text-sm">Chưa có HTML để preview</div>
          )}
        </div>
      )}

      {error && <p className="edu-text-ticket edu-text-sm edu-mt-3">{error}</p>}

      <div className="edu-mt-4 edu-flex edu-items-center edu-gap-2 edu-justify-end edu-border-t edu-border-ink-10 edu-pt-3">
        <GhostButton onClick={() => navigate("/dashboard/templates")}>Hủy</GhostButton>
        <PrimaryButton onClick={submit} disabled={saving}>{saving ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm mới"}</PrimaryButton>
      </div>

      <ImagePickerModal open={showImagePicker} onClose={() => setShowImagePicker(false)} onPick={onPickLibraryImage} />
    </div>
  );
}
