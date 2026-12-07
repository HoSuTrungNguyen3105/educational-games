import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chat, AiServiceError } from "../services/aiApi.js";
import { apiFetch } from "../services/api.js";
import { saveCv, listCvs, getCvBlob, deleteCv } from "../lib/cvStore.js";
import { extractCvText } from "../lib/cvText.js";
import "./tuyen-dung.css";
import bulkHtml from "./tuyen-dung/bulk-apply.html?raw";

const ME_KEY = "ut_me";
const CV_KEY = "ut_cv_id";
const DRAFT_KEY = "ut_draft";

function clean(s) {
  return String(s || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu, "").trim();
}
function titleCase(s) {
  return String(s || "").toLowerCase().replace(/(^|\s|\/|\[)(\S)/g, (m, a, b) => a + b.toUpperCase());
}
function esc(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function parsePost(t) {
  const r = { emails: [], subject: "", position: "", company: "", phone: "" };
  const em = String(t || "").match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g) || [];
  em.forEach((e) => {
    e = e.toLowerCase().replace(/[.]+$/, "");
    if (r.emails.indexOf(e) < 0) r.emails.push(e);
  });
  const lines = String(t || "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const l = clean(lines[i]);
    const m = l.match(/(?:ti[êe]u\s*đ[ềe]\s*(?:email|mail)|subject|title)\s*[:：\-]\s*(.+)$/i);
    if (m) { r.subject = m[1].trim(); break; }
  }
  const first = lines.map(clean).filter(Boolean)[0] || "";
  const m2 = first.match(/^(.+?)\s+(?:TUYỂN DỤNG|TUYEN DUNG|tuyển dụng|tuyển|hiring|recruit(?:s|ing)?)\s+(.+)$/i);
  if (m2) {
    r.company = m2[1].replace(/^[^\p{L}\p{N}]+/u, "").trim();
    r.position = m2[2].trim();
  }
  if (!r.position && r.subject) {
    const b = r.subject.match(/\[([^\]]+)\]/);
    if (b) r.position = b[1].trim();
  }
  if (!r.position) {
    const p = String(t || "").match(/(?:v[ịi]\s*tr[íi]|position)\s*[:：]\s*(.+)/i);
    if (p) r.position = clean(p[1]);
  }
  if (!r.company && r.emails[0]) {
    r.company = r.emails[0].split("@")[1].split(".")[0];
  }
  const ph = String(t || "").match(/(?:\+?84|0)[\s.]?\d{2,3}[\s.]?\d{3}[\s.]?\d{3,4}/);
  if (ph) r.phone = ph[0];
  return r;
}

function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default function TuyenDungPage() {
  const [post, setPost] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [intro, setIntro] = useState("");
  const [to, setTo] = useState("");
  const [subj, setSubj] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendOk, setSendOk] = useState("");
  const [cvs, setCvs] = useState([]);
  const [selectedCv, setSelectedCv] = useState("");
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState("");
  const fileRef = useRef(null);
  const [mode, setMode] = useState("single");
  const [bulkOpened, setBulkOpened] = useState(false);
  const bulkFrameRef = useRef(null);
  const dirty = useRef({ subj: false, body: false, to: false });

  const info = useMemo(() => parsePost(post), [post]);

  // Nạp thông tin đã lưu + danh sách CV + bản nháp
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(ME_KEY) || "{}");
      setName(d.name || "");
      setPhone(d.phone || "");
      setIntro(d.intro || "");
    } catch { /* ignore */ }
    try {
      setSelectedCv(localStorage.getItem(CV_KEY) || "");
    } catch { /* ignore */ }
    // Nạp bản nháp tin nhắn (nếu có) — ưu tiên hiển thị lại đúng như lúc lưu
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.post === "string") setPost(d.post);
        if (typeof d.to === "string") setTo(d.to);
        if (typeof d.subj === "string") setSubj(d.subj);
        if (typeof d.body === "string") setBody(d.body);
        if (d.dirty && typeof d.dirty === "object") dirty.current = { ...dirty.current, ...d.dirty };
        if (typeof d.savedAt === "string") setDraftSavedAt(d.savedAt);
      }
    } catch { /* ignore */ }
    listCvs().then(setCvs).catch(() => setCvs([]));
  }, []);

  // Cầu nối AI cho chế độ hàng loạt: iframe gửi {type:"bulk-ai", id,
  // prompt}, trang này gọi AI của EduPlay rồi trả JSON đã parse về.
  useEffect(() => {
    const onMsg = async (e) => {
      const frame = bulkFrameRef.current;
      if (!frame || e.source !== frame.contentWindow) return;
      const d = e.data || {};
      if (d.type !== "bulk-ai" || typeof d.prompt !== "string") return;
      const reply = (payload) => {
        try { frame.contentWindow.postMessage({ type: "bulk-ai-result", id: d.id, ...payload }, "*"); } catch { /* iframe đã đóng */ }
      };
      try {
        const res = await chat({ message: d.prompt + "\n\nChỉ trả về DUY NHẤT một JSON hợp lệ theo đúng dạng đã yêu cầu, không thêm chữ nào khác, không dùng markdown." });
        let txt = String(res?.answer || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
        const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
        if (a >= 0 && b > a) txt = txt.slice(a, b + 1);
        reply({ ok: true, data: JSON.parse(txt) });
      } catch (err) {
        reply({ ok: false, error: err?.message || "AI không phản hồi" });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Lưu thông tin cá nhân (được nhớ cho lần sau)
  const saveMe = useCallback((patch) => {
    try {
      const d = JSON.parse(localStorage.getItem(ME_KEY) || "{}");
      localStorage.setItem(ME_KEY, JSON.stringify({ ...d, ...patch }));
    } catch { /* ignore */ }
  }, []);

  // Lưu bản nháp tin nhắn + thông tin + CV đang chọn
  const saveDraft = useCallback(() => {
    const savedAt = new Date().toISOString();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        post, to, subj, body,
        dirty: dirty.current,
        savedAt,
      }));
      // Lưu kèm thông tin & CV đang chọn để lần sau vào là gửi luôn
      saveMe({ name, phone, intro });
      try { localStorage.setItem(CV_KEY, selectedCv); } catch { /* ignore */ }
      setDraftSavedAt(savedAt);
      setMsg("Đã lưu thông tin và bản nháp lúc " + new Date(savedAt).toLocaleTimeString("vi-VN") + ". Lần sau vào là gửi luôn.");
    } catch {
      setMsg("Không lưu được bản nháp (có thể do hết dung lượng).");
    }
  }, [post, to, subj, body, name, phone, intro, selectedCv, saveMe]);

  const makeSubject = useCallback(() => {
    const n = name.trim() || "HỌ VÀ TÊN";
    let s = info.subject;
    if (!s) return info.position ? "[Ứng tuyển] " + info.position + " - " + n : "";
    s = s
      .replace(/HỌ\s*(VÀ|&|VA)?\s*TÊN(\s*(CỦA\s*)?(BẠN|ỨNG VIÊN))?/i, n)
      .replace(/\[?\s*(TÊN|NAME)\s*(CỦA BẠN|ỨNG VIÊN)?\s*\]?/i, (m) => (m.length > 3 ? n : m));
    return s;
  }, [name, info]);

  const makeBody = useCallback(() => {
    const n = name.trim() || "[Họ và tên]";
    const ph = phone.trim() || "[Số điện thoại]";
    const pos = info.position ? titleCase(info.position) : "[Vị trí ứng tuyển]";
    const co = info.company || "quý công ty";
    const introTxt = intro.trim() || "Em rất quan tâm đến vị trí này và mong muốn có cơ hội học hỏi, đóng góp cùng đội ngũ.";
    return (
      "Kính gửi Anh/Chị bộ phận Nhân sự " + co + ",\n\n" +
      "Em tên là " + n + ", em đã xem thông tin tuyển dụng và xin gửi CV ứng tuyển vị trí " + pos + " tại " + co + ".\n\n" +
      introTxt + "\n\n" +
      "Em xin gửi kèm CV trong email này. Rất mong nhận được phản hồi và có cơ hội trao đổi trực tiếp với Anh/Chị.\n\n" +
      "Em xin chân thành cảm ơn!\n\n" +
      "Trân trọng,\n" + n + "\nSĐT/Zalo: " + ph
    );
  }, [name, phone, info, intro]);

  const fill = useCallback(() => {
    if (!dirty.current.to) setTo(info.emails[0] || "");
    if (!dirty.current.subj) setSubj(makeSubject());
    if (!dirty.current.body) setBody(makeBody());
  }, [info, makeSubject, makeBody]);

  // Khi dán tin → parse lại + điền email/tiêu đề/nội dung
  useEffect(() => {
    dirty.current = { subj: false, body: false, to: false };
    fill();
    if (info.emails.length > 1) {
      setMsg("Có " + info.emails.length + " email trong bài: " + info.emails.join(", ") + ". Đang chọn email đầu tiên, bạn có thể sửa ở ô Gửi đến.");
    } else {
      setMsg("Bấm \"Gửi email kèm CV\" để server gửi thư với file CV đính kèm thật. Mở Gmail/Mail thì trình duyệt không tự đính kèm file được.");
    }
  }, [info, fill]);

  // Giữ liên kết mailto/gmail cập nhật
  const gmailHref = useMemo(() => {
    const t = encodeURIComponent(to.trim());
    const s = encodeURIComponent(subj);
    const b = encodeURIComponent(body);
    return "https://mail.google.com/mail/u/5/?view=cm&fs=1&to=" + t + "&su=" + s + "&body=" + b;
  }, [to, subj, body]);
  const mailtoHref = useMemo(() => {
    const s = encodeURIComponent(subj);
    const b = encodeURIComponent(body);
    return "mailto:" + to.trim() + "?subject=" + s + "&body=" + b;
  }, [to, subj, body]);

  // Gửi email kèm CV THẬT qua server (POST /api/recruitment/send-application).
  // Đây là đường duy nhất đính kèm được file — link Gmail/mailto ở trên chỉ
  // soạn sẵn tiêu đề + nội dung, trình duyệt không mang theo file được.
  // _retries: 0 để tránh gửi trùng hai thư khi mạng chập chờn.
  const sendViaServer = async () => {
    setSendError("");
    setSendOk("");
    if (!to.trim()) { setSendError("Chưa có email người nhận."); return; }
    if (!subj.trim()) { setSendError("Chưa có tiêu đề email."); return; }
    if (!body.trim()) { setSendError("Chưa có nội dung email."); return; }
    if (!selectedCv) { setSendError("Hãy tải lên và chọn CV để đính kèm trước khi gửi."); return; }
    const blob = await getCvBlob(selectedCv);
    if (!blob) { setSendError("Không đọc được file CV đã lưu. Hãy tải CV lên lại."); return; }
    const cvName = (cvs.find((c) => c.id === selectedCv) || {}).name || "CV.pdf";
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("to", to.trim());
      fd.append("subject", subj);
      fd.append("body", body);
      fd.append("name", name.trim());
      fd.append("cv", blob, cvName);
      await apiFetch("/recruitment/send-application", { method: "POST", body: fd, _retries: 0 });
      setSendOk("Đã gửi email tới " + to.trim() + " kèm CV \"" + cvName + "\". Kiểm tra hộp thư đã gửi của bạn để xác nhận.");
      setMsg("Đã gửi email kèm CV thành công.");
    } catch (e) {
      setSendError(e?.message || "Gửi email thất bại. Hãy thử lại.");
    } finally {
      setSending(false);
    }
  };

  const onName = (v) => { setName(v); saveMe({ name: v }); };
  const onPhone = (v) => { setPhone(v); saveMe({ phone: v }); };
  const onIntro = (v) => { setIntro(v); saveMe({ intro: v }); };

  // AI sinh đoạn giới thiệu bản thân (đọc CV đã upload nếu có)
  const genIntro = async () => {
    setAiError("");
    setAiLoading(true);
    try {
      // Đọc nội dung CV đã chọn (PDF) để AI dựa vào đó viết
      let cvText = "";
      if (selectedCv) {
        const meta = cvs.find((c) => c.id === selectedCv);
        cvText = await extractCvText(selectedCv, meta?.type, meta?.name);
      }
      const base = (intro.trim() || name.trim() || "ứng viên");
      const prompt =
        "Bạn là trợ lý viết email ứng tuyển. Hãy viết MỘT đoạn giới thiệu bản thân NGẮN GỌN " +
        "(1-2 câu, tối đa 40 từ), ngôi thứ nhất, giọng văn lịch sự, phù hợp gửi nhà tuyển dụng. " +
        (cvText
          ? "Dựa trên nội dung CV sau để tóm tắt kinh nghiệm/kỹ năng nổi bật nhất: \"" + cvText.slice(0, 1500) + "\". "
          : "Thông tin ứng viên: " + base + ". ") +
        (info.position ? "Vị trí ứng tuyển: " + info.position + ". " : "") +
        (info.company ? "Công ty: " + info.company + ". " : "") +
        "Chỉ trả về đoạn văn, không thêm tiêu đề, không giải thích.";
      const res = await chat({ message: prompt });
      const text = String(res?.answer || "").trim();
      if (!text) throw new AiServiceError("AI không trả lời được. Hãy thử lại.", { kind: "badResponse" });
      setIntro(text);
      saveMe({ intro: text });
    } catch (e) {
      const m = e instanceof AiServiceError ? e.message : "Không tạo được giới thiệu. Hãy thử lại.";
      setAiError(m);
    } finally {
      setAiLoading(false);
    }
  };

  // Upload CV
  const onPickFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setCvError("");
    if (file.size > 10 * 1024 * 1024) {
      setCvError("CV quá lớn (tối đa 10MB).");
      return;
    }
    setCvLoading(true);
    try {
      const meta = await saveCv(file);
      setCvs((prev) => [meta, ...prev]);
      setSelectedCv(meta.id);
      try { localStorage.setItem(CV_KEY, meta.id); } catch { /* ignore */ }
      setMsg("Đã lưu CV \"" + meta.name + "\". Lần sau chỉ cần chọn lại và gửi.");
    } catch (err) {
      setCvError(err?.message || "Không lưu được CV.");
    } finally {
      setCvLoading(false);
    }
  };

  const onSelectCv = (id) => {
    setSelectedCv(id);
    try { localStorage.setItem(CV_KEY, id); } catch { /* ignore */ }
  };

  const onDeleteCv = async (id) => {
    try {
      await deleteCv(id);
      setCvs((prev) => prev.filter((c) => c.id !== id));
      if (selectedCv === id) {
        setSelectedCv("");
        try { localStorage.removeItem(CV_KEY); } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  };

  const downloadCv = async (id) => {
    const blob = await getCvBlob(id);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (cvs.find((c) => c.id === id)?.name) || "CV";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const copyBody = () => {
    const txt = "Đến: " + to + "\nTiêu đề: " + subj + "\n\n" + body;
    const done = () => setMsg("Đã sao chép nội dung.");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, () => {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch { /* ignore */ }
        ta.remove();
        done();
      });
    } else {
      const ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
      done();
    }
  };

  const tags = [];
  if (info.emails.length) tags.push({ k: "Email", v: info.emails.join(", ") });
  if (info.position) tags.push({ k: "Vị trí", v: info.position });
  if (info.company) tags.push({ k: "Công ty", v: info.company });
  if (info.subject) tags.push({ k: "Tiêu đề", v: info.subject });

  const selectedCvMeta = cvs.find((c) => c.id === selectedCv) || null;

  return (
    <main className="td-main">
      <h1 className="td-h1">📩 Dán tin tuyển dụng, có ngay email ứng tuyển</h1>
      <p className="td-sub">Trang tự nhận diện email nhận CV, tiêu đề, vị trí, công ty và soạn sẵn thư cho bạn. Có AI hỗ trợ viết giới thiệu + lưu CV để lần sau gửi nhanh.</p>

      <div className="td-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "single"}
          className={"td-tab" + (mode === "single" ? " on" : "")}
          onClick={() => setMode("single")}>
          📩 Ứng tuyển đơn
        </button>
        <button type="button" role="tab" aria-selected={mode === "bulk"}
          className={"td-tab" + (mode === "bulk" ? " on" : "")}
          onClick={() => { setMode("bulk"); setBulkOpened(true); }}>
          📬 Ứng tuyển hàng loạt
        </button>
      </div>

      {mode === "single" && (<>
      <div className="td-card">
        <label className="td-label" htmlFor="td-post">1. Dán nội dung tin tuyển dụng</label>
        <textarea id="td-post" className="td-input td-ta" placeholder="Dán toàn bộ bài đăng tuyển dụng vào đây…" value={post} onChange={(e) => setPost(e.target.value)} />
        <div className="td-tags">
          {tags.length
            ? tags.map((t, i) => <span className="td-tag" key={i}>{t.k}: <b>{esc(t.v)}</b></span>)
            : <span className="td-note">Chưa nhận diện được gì. Hãy dán nội dung tin tuyển dụng.</span>}
        </div>
      </div>

      <div className="td-card">
        <label className="td-label">2. Thông tin của bạn (được nhớ cho lần sau)</label>
        <div className="td-row">
          <div>
            <label className="td-label" htmlFor="td-name">Họ và tên</label>
            <input id="td-name" className="td-input" placeholder="Nguyễn Văn A" autoComplete="name" value={name} onChange={(e) => onName(e.target.value)} />
          </div>
          <div>
            <label className="td-label" htmlFor="td-phone">Số điện thoại / Zalo</label>
            <input id="td-phone" className="td-input" placeholder="0901234567" autoComplete="tel" value={phone} onChange={(e) => onPhone(e.target.value)} />
          </div>
        </div>
        <label className="td-label" htmlFor="td-intro">Giới thiệu ngắn về bạn (tuỳ chọn)</label>
        <textarea id="td-intro" className="td-input td-ta-sm" placeholder="Ví dụ: Em vừa tốt nghiệp ngành CNTT, có kinh nghiệm với NodeJS và Java." value={intro} onChange={(e) => onIntro(e.target.value)} />
        <div className="td-btns">
          <button type="button" className="td-btn td-p" onClick={genIntro} disabled={aiLoading}>
            {aiLoading ? "AI đang viết…" : "✨ AI viết giới thiệu"}
          </button>
        </div>
        {aiError && <div className="td-err">{aiError}</div>}
      </div>

      <div className="td-card">
        <label className="td-label">3. CV của bạn (lưu lại để lần sau không phải tải lại)</label>
        {cvs.length === 0 && !cvLoading && (
          <p className="td-note">Chưa có CV nào. Tải lên CV (PDF/ảnh, tối đa 10MB) để lưu lại.</p>
        )}
        {cvs.length > 0 && (
          <div className="td-cv-list">
            {cvs.map((c) => (
              <div className={"td-cv-item" + (selectedCv === c.id ? " selected" : "")} key={c.id}>
                <label className="td-cv-radio">
                  <input type="radio" name="td-cv" checked={selectedCv === c.id} onChange={() => onSelectCv(c.id)} />
                  <span className="td-cv-name">{esc(c.name)}</span>
                  <span className="td-cv-size">{formatSize(c.size)}</span>
                </label>
                <div className="td-cv-actions">
                  <button type="button" className="td-link" onClick={() => downloadCv(c.id)}>Tải</button>
                  <button type="button" className="td-link td-danger" onClick={() => onDeleteCv(c.id)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="td-btns">
          <input ref={fileRef} type="file" accept=".pdf,image/*" className="td-hide" onChange={onPickFile} />
          <button type="button" className="td-btn" onClick={() => fileRef.current && fileRef.current.click()} disabled={cvLoading}>
            {cvLoading ? "Đang lưu…" : "⬆ Tải CV lên"}
          </button>
        </div>
        {cvError && <div className="td-err">{cvError}</div>}
      </div>

      <div className="td-card">
        <label className="td-label">4. Email sẽ gửi</label>
        <div id="td-toWrap">
          <label className="td-label" htmlFor="td-to">Gửi đến</label>
          <input id="td-to" className="td-input" placeholder="email@congty.vn" value={to} onChange={(e) => { dirty.current.to = true; setTo(e.target.value); }} />
        </div>
        <label className="td-label" htmlFor="td-subj">Tiêu đề</label>
        <input id="td-subj" className="td-input" value={subj} onChange={(e) => { dirty.current.subj = true; setSubj(e.target.value); }} />
        <label className="td-label" htmlFor="td-body">Nội dung</label>
        <textarea id="td-body" className="td-input td-ta-lg" value={body} onChange={(e) => { dirty.current.body = true; setBody(e.target.value); }} />
        <div className="td-btns">
          <button className="td-btn td-p" type="button" onClick={sendViaServer} disabled={sending}>
            {sending ? "Đang gửi…" : "📧 Gửi email kèm CV"}
          </button>
          <a className="td-btn" href={gmailHref} target="_blank" rel="noopener">Mở trong Gmail</a>
          <a className="td-btn" href={mailtoHref}>Mở ứng dụng Mail</a>
          <button className="td-btn" type="button" onClick={copyBody}>Sao chép nội dung</button>
          <button className="td-btn td-save" type="button" onClick={saveDraft}>💾 Lưu thông tin & bản nháp</button>
        </div>
        {sendOk && <div className="td-note td-ok">{sendOk}</div>}
        {sendError && <div className="td-err">{sendError}</div>}
        {selectedCvMeta && (
          <div className="td-note td-ok">CV đính kèm: {esc(selectedCvMeta.name)} — bấm "Gửi email kèm CV" là file được đính kèm tự động; nếu mở Gmail/Mail thì phải tự chọn file này.</div>
        )}
        {draftSavedAt && (
          <div className="td-note td-ok">Đã lưu bản nháp lúc {new Date(draftSavedAt).toLocaleString("vi-VN")}.</div>
        )}
        <div className="td-note">{msg}</div>
      </div>
      </>)}

      {bulkOpened && (
        <div style={{ display: mode === "bulk" ? "block" : "none" }}>
          <iframe
            ref={bulkFrameRef}
            title="Trợ lý ứng tuyển hàng loạt"
            srcDoc={bulkHtml}
            className="td-frame"
          />
        </div>
      )}
    </main>
  );
}