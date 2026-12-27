import { useEffect, useState } from 'react'
import { Button, Input, Select, Field, TemplateThumb } from "../../components/ui";
import { navigate } from '../../lib/router.js'
import { templateService } from '../../services/api.js'
import { injectApiBridge, detectApiMarkers } from '../../lib/apiBridge.js'
import { processGameHtml } from '../../game-html/injectTaskBridge.js'
import { loadTemplateHtml, isHtmlUrl } from '../../lib/hooks.js'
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

  if (loading) return <div className="template-form__text admin-muted-text">Đang tải...</div>;

  return (
    <div className="template-form__block">
      <div className="template-form__layout admin-flex-row">
        <h1 className="template-form__title">{isEdit ? "Sửa mẫu trò chơi" : "Thêm mẫu trò chơi"}</h1>
        <Button variant="ghost" onClick={() => navigate("/dashboard/templates")}>← Quay lại</Button>
      </div>

      <div className="template-form__layout--2 admin-flex-row">
        {TABS.map(tab => (
          <Button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`template-form__button ${activeTab === tab.key ? "template-form__button--2 admin-border-ticket" : "template-form__button--3 admin-muted-text"}`}>
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === "info" && (
        <div className="template-form__grid">
          <Field label="Tên template">
            <Input variant="plain" eventChange value={form.name} onChange={e => onChange("name", e.target.value)}
              className="template-form__field note-card" autoComplete="off" />
          </Field>
          <Field label="Loại">
            <Select variant="plain" eventChange value={form.type} onChange={e => onChange("type", e.target.value)}
              className="template-form__select admin-panel-surface admin-bg-surface note-card">
              <option value="play-to-learn">Play-to-Learn</option>
              <option value="play-to-win">Play-to-Win</option>
            </Select>
          </Field>
          <Field label="Thể loại">
            <Select variant="plain" eventChange value={form.category} onChange={e => onChange("category", e.target.value)}
              className="template-form__select admin-panel-surface admin-bg-surface note-card">
              {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Trạng thái">
            <Select variant="plain" eventChange value={form.status} onChange={e => onChange("status", e.target.value)}
              className="template-form__select admin-panel-surface admin-bg-surface note-card">
              <option value="draft">Bản nháp</option>
              <option value="published">Xuất bản</option>
              <option value="inactive">Vô hiệu</option>
            </Select>
          </Field>
          <Field label="Chế độ chơi">
            <Select variant="plain" eventChange value={form.playMode} onChange={e => onChange("playMode", e.target.value)}
              className="template-form__select admin-panel-surface admin-bg-surface note-card">
              <option value="solo">Cá nhân (học sinh tự chơi)</option>
              <option value="coop">Co-op (chơi cùng bạn)</option>
              <option value="classroom">Lớp học (giáo viên điều khiển)</option>
            </Select>
          </Field>
          <Field label="Ảnh thumbnail" hint="PNG/JPG/WebP/GIF, tối đa 2 MB — lưu lên Supabase, MongoDB chỉ giữ URL. Cũng có thể dán URL ảnh hoặc chọn từ Thư viện ảnh.">
            <div className="template-form__block--2">
              <div className="template-form__layout--3 admin-flex-row">
                <TemplateThumb thumbnail={form.thumbnail} name={form.name} ring={form.ring} size={56} className="template-form__template-thumb" />
                <Input variant="plain" eventChange type="file" accept={THUMB_TYPES.join(",")} onChange={e => onThumbFile(e.target.files?.[0])}
                  className="template-form__field--2 note-card" />
                {form.thumbnail && (
                  <Button type="button" onClick={clearThumbnail}
                    className="template-form__button--4 admin-muted-text">Xóa ảnh</Button>
                )}
              </div>
              <Input value={thumbUrlInput} onChange={onThumbUrl} placeholder="Hoặc dán URL ảnh https://…" autoComplete="off" />
              {thumbUrlError && <p className="template-form__text--2">{thumbUrlError}</p>}
              <Button type="button" onClick={() => setShowImagePicker(true)}
                className="template-form__button--5 admin-muted-text admin-paper-surface admin-bg-surface">
                <ImageIcon className="template-form__image-icon" /> Chọn từ Thư viện ảnh
              </Button>
            </div>
          </Field>
          <Field label="Màu viền">
            <div className="template-form__layout--4 admin-flex-row">
              <Input variant="plain" eventChange type="color" value={form.ring} onChange={e => onChange("ring", e.target.value)} className="template-form__field--3" />
              <Input variant="plain" eventChange value={form.ring} onChange={e => onChange("ring", e.target.value)} className="template-form__field--4 note-card" autoComplete="off" />
            </div>
          </Field>
          <Field label="Mô tả" className="template-form__field--5">
            <Input type="textarea" variant="plain" eventChange value={form.description} onChange={e => onChange("description", e.target.value)}
              className="template-form__textarea note-card" />
          </Field>
        </div>
      )}

      {activeTab === "html" && (
        <div className="template-form__layout--5 admin-flex-row">
          <Input type="textarea" variant="plain" eventChange value={form.htmlUrl} onChange={e => onChange("htmlUrl", e.target.value)}
            placeholder="Dán HTML template vào đây..."
            className="template-form__textarea--2 admin-flex-grow note-card" />
          <p className="template-form__text--3 admin-muted-text">Sử dụng markers: <code>GAME_API_INJECT</code>, <code>GAME_PROGRESS_INJECT</code>, <code>GAME_TASK_INJECT</code> để tự inject bridge.</p>
        </div>
      )}

      {activeTab === "preview" && (
        <div className="template-form__panel">
          {processedHtml ? (
            <iframe srcDoc={processedHtml} className="template-form__panel--2" title="Preview" sandbox="allow-scripts allow-same-origin" />
          ) : (
            <div className="template-form__layout--6 admin-muted-text admin-flex-row">Chưa có HTML để preview</div>
          )}
        </div>
      )}

      {error && <p className="template-form__text--4">{error}</p>}

      <div className="template-form__layout--7 admin-flex-row">
        <Button variant="ghost" onClick={() => navigate("/dashboard/templates")}>Hủy</Button>
        <Button variant="primary" onClick={submit} disabled={saving}>{saving ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm mới"}</Button>
      </div>

      <ImagePickerModal open={showImagePicker} onClose={() => setShowImagePicker(false)} onPick={onPickLibraryImage} />
    </div>
  );
}
