import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chat, AiServiceError } from "../services/aiApi.js";
import { saveCv, listCvs, getCvBlob, deleteCv } from "../lib/cvStore.js";
import { extractCvText } from "../lib/cvText.js";
import "../styles/pages/tuyen-dung.css";
import { parsePost, buildSubject, buildBody, formatSize, fetchMailConfig, sendApplication, extractPositionsWithAi } from "./tuyen-dung/recruitUtils.js";
import BulkApply from "./tuyen-dung/BulkApply.jsx";
import { userService } from "../services/api.js";
import SendPreview from "./tuyen-dung/SendPreview.jsx";
import { gmailWebHref, isIosDevice, openGmailCompose } from "../lib/gmailLink.js";

const ME_KEY = "ut_me";
const CV_KEY = "ut_cv_id";
const DRAFT_KEY = "ut_draft";

function esc(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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
  const dirty = useRef({ subj: false, body: false, to: false });
  // Cấu hình email gửi trên server (đã đặt EMAIL_USER/EMAIL_PASS chưa + gửi từ
  // Gmail nào) — nạp một lần để hộp xem trước hiện đúng địa chỉ gửi.
  const [mailCfg, setMailCfg] = useState(null);
  // Hộp xem trước trước khi gửi: { data, onDone } — dùng chung cho tab đơn
  // (onDone trống) và tab hàng loạt (onDone cập nhật trạng thái của hàng).
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [accountSyncMsg, setAccountSyncMsg] = useState("");
  const accountSyncTimer = useRef(null);

  const info = useMemo(() => parsePost(post), [post]);
  // AI nhận diện vị trí: một tin có thể đăng NHIỀU roles cùng lúc (regex chỉ
  // bắt được một). AI trả danh sách → hiện ô chọn; vị trí đang chọn ghi đè
  // vị trí regex bắt được khi dựng tiêu đề/nội dung thư.
  const [positions, setPositions] = useState([]);
  const [positionSel, setPositionSel] = useState("");
  const [posLoading, setPosLoading] = useState(false);
  const [posError, setPosError] = useState("");
  const effInfo = useMemo(
    () => (positionSel ? { ...info, position: positionSel } : info),
    [info, positionSel]
  );

  const runAiPositions = async (text) => {
    const t = String(text ?? post).trim();
    if (t.length < 40) { setPosError("Tin quá ngắn để AI nhận diện vị trí."); return; }
    setPosLoading(true);
    setPosError("");
    try {
      const list = await extractPositionsWithAi(t);
      setPositions(list);
      if (list.length) {
        setPositionSel((prev) => (prev && list.includes(prev) ? prev : list[0]));
      } else {
        setPosError("AI không tìm thấy vị trí nào trong tin — trang vẫn dùng vị trí nhận diện tự động (nếu có).");
      }
    } catch (e) {
      setPosError(e?.message || "AI không chạy được — trang vẫn dùng nhận diện tự động.");
    } finally {
      setPosLoading(false);
    }
  };

  // Lưu thông tin cá nhân (được nhớ cho lần sau)
  const saveMe = useCallback((patch) => {
    try {
      const d = JSON.parse(localStorage.getItem(ME_KEY) || "{}");
      localStorage.setItem(ME_KEY, JSON.stringify({ ...d, ...patch }));
    } catch { /* ignore */ }
  }, []);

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
    // Họ tên đầy đủ + SĐT lấy từ tài khoản đăng nhập (API /auth/me) làm
    // nguồn thật. Máy cũ đã có hai giá trị ở localStorage mà tài khoản
    // chưa có thì đẩy lên tài khoản một lần để các trang/máy khác cùng thấy.
    userService.getProfile()
      .then(async (profile) => {
        const local = (() => { try { return JSON.parse(localStorage.getItem(ME_KEY) || "{}"); } catch { return {}; } })();
        let fullName = String(profile?.fullName || profile?.name || "").trim();
        let accountPhone = String(profile?.phone || "").trim();
        const patch = {};
        if (!profile?.fullName && local.name) patch.fullName = String(local.name).trim();
        if (!accountPhone && local.phone) patch.phone = String(local.phone).trim();
        if (Object.keys(patch).length) {
          try {
            const updated = await userService.updateProfile(patch);
            fullName = String(updated?.fullName || fullName).trim();
            accountPhone = String(updated?.phone || accountPhone).trim();
          } catch { /* giữ bản local, báo ở lần sửa tiếp theo */ }
        }
        if (fullName) { setName(fullName); saveMe({ name: fullName }); }
        if (accountPhone) { setPhone(accountPhone); saveMe({ phone: accountPhone }); }
        setAccountSyncMsg("Đã nhận họ tên đầy đủ và số điện thoại từ tài khoản của bạn.");
      })
      .catch(() => setAccountSyncMsg("Chưa nhận được thông tin tài khoản — đang dùng thông tin đã lưu trên máy này."));
    listCvs().then(setCvs).catch(() => setCvs([]));
    fetchMailConfig()
      .then((cfg) => setMailCfg({ configured: Boolean(cfg?.configured), from: cfg?.from || "" }))
      .catch(() => setMailCfg(null));
  }, [saveMe]);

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

  const makeSubject = useCallback(() => buildSubject(effInfo, name), [name, effInfo]);

  const makeBody = useCallback(
    () => buildBody(effInfo, { name, phone, intro }),
    [name, phone, effInfo, intro]
  );

  const fill = useCallback(() => {
    if (!dirty.current.to) setTo(effInfo.emails[0] || "");
    if (!dirty.current.subj) setSubj(makeSubject());
    if (!dirty.current.body) setBody(makeBody());
  }, [effInfo, makeSubject, makeBody]);

  // Khi dán tin → parse lại + điền email/tiêu đề/nội dung
  useEffect(() => {
    dirty.current = { subj: false, body: false, to: false };
    fill();
    if (effInfo.emails.length > 1) {
      setMsg("Có " + effInfo.emails.length + " email trong bài: " + effInfo.emails.join(", ") + ". Đang chọn email đầu tiên, bạn có thể sửa ở ô Gửi đến.");
    } else {
      setMsg("Bấm \"Gửi email kèm CV\" để server gửi thư với file CV đính kèm thật. Mở Gmail/Mail thì trình duyệt không tự đính kèm file được.");
    }
  }, [effInfo, fill]);

  // Liên kết Gmail: desktop mở Gmail web như cũ; iPhone/iPad bấm nút sẽ
  // mở app Gmail (googlegmail://), chưa cài app thì dự phòng Gmail web.
  const gmailHref = useMemo(
    () => gmailWebHref({ to, subject: subj, body }),
    [to, subj, body]
  );
  const openGmail = (e) => {
    // Chỉ can thiệp trên iOS; desktop giữ hành vi link gốc (tab mới).
    if (!isIosDevice()) return;
    e.preventDefault();
    openGmailCompose({ to, subject: subj, body });
  };
  const mailtoHref = useMemo(() => {
    const s = encodeURIComponent(subj);
    const b = encodeURIComponent(body);
    return "mailto:" + to.trim() + "?subject=" + s + "&body=" + b;
  }, [to, subj, body]);

  // Gửi email kèm CV THẬT qua server (POST /api/recruitment/send-application)
  // — đường duy nhất đính kèm được file; link Gmail/mailto ở trên chỉ soạn
  // sẵn tiêu đề + nội dung, trình duyệt không mang theo file được.
  // Luồng: bấm Gửi → hiện hộp XEM TRƯỚC (gửi từ Gmail nào, đến đâu, file gì)
  // → bấm "OK — Gửi ngay" mới thật sự gửi. Dùng chung cho cả tab hàng loạt.
  const openPreview = ({ to: pTo, subject, body: pBody, onDone }) => {
    setSendError("");
    setPreviewError("");
    const meta = cvs.find((c) => c.id === selectedCv) || null;
    setPreview({
      onDone: onDone || null,
      data: {
        from: mailCfg?.from || "",
        to: pTo,
        subject,
        body: pBody,
        files: meta ? [{ name: meta.name, size: meta.size }] : [],
      },
    });
  };

  const openSinglePreview = () => {
    setSendOk("");
    if (!to.trim()) { setSendError("Chưa có email người nhận."); return; }
    if (!subj.trim()) { setSendError("Chưa có tiêu đề email."); return; }
    if (!body.trim()) { setSendError("Chưa có nội dung email."); return; }
    if (!selectedCv) { setSendError("Hãy tải lên và chọn CV để đính kèm trước khi gửi."); return; }
    openPreview({ to: to.trim(), subject: subj, body });
  };

  const confirmSend = async () => {
    if (!preview) return;
    const blob = await getCvBlob(selectedCv);
    if (!blob) { setPreviewError("Không đọc được file CV đã lưu. Hãy tải CV lên lại."); return; }
    const meta = cvs.find((c) => c.id === selectedCv) || {};
    setSending(true);
    setPreviewError("");
    try {
      await sendApplication({
        to: preview.data.to,
        subject: preview.data.subject,
        body: preview.data.body,
        name: name.trim(),
        cvBlob: blob,
        cvName: meta.name || "CV.pdf",
      });
      const done = preview.onDone;
      setPreview(null);
      if (done) done(true);
      else {
        setSendOk("Đã gửi email tới " + preview.data.to + " kèm CV \"" + (meta.name || "CV") + "\". Kiểm tra hộp thư đã gửi của bạn để xác nhận.");
        setMsg("Đã gửi email kèm CV thành công.");
      }
    } catch (e) {
      const message = e?.message || "Gửi email thất bại. Hãy thử lại.";
      setPreviewError(message);
      if (preview.onDone) preview.onDone(false, message);
    } finally {
      setSending(false);
    }
  };

  const cancelPreview = () => {
    if (preview?.onDone) preview.onDone(false, "", true);
    setPreview(null);
    setPreviewError("");
  };

  // Tab hàng loạt gọi hàm này khi bấm Gửi ở một hàng.
  const requestBulkSend = ({ to: bTo, subject, body: bBody, onDone }) => {
    openPreview({ to: bTo, subject, body: bBody, onDone });
  };

  const syncAccountInfo = useCallback((patch) => {
    window.clearTimeout(accountSyncTimer.current);
    accountSyncTimer.current = window.setTimeout(async () => {
      const clean = {};
      if (patch.fullName !== undefined && patch.fullName.trim()) clean.fullName = patch.fullName.trim();
      if (patch.phone !== undefined) {
        const compact = patch.phone.replace(/[\s.()-]/g, "");
        if (compact && !/^\+?\d{9,15}$/.test(compact)) {
          setAccountSyncMsg("Số điện thoại chưa đúng định dạng nên chưa đồng bộ lên tài khoản.");
          return;
        }
        clean.phone = compact;
      }
      if (!Object.keys(clean).length) return;
      try {
        const updated = await userService.updateProfile(clean);
        setAccountSyncMsg("Đã đồng bộ họ tên đầy đủ và số điện thoại lên tài khoản.");
      } catch (e) {
        setAccountSyncMsg(e?.message || "Chưa đồng bộ được thông tin lên tài khoản.");
      }
    }, 800);
  }, []);
  const onName = (v) => { setName(v); saveMe({ name: v }); syncAccountInfo({ fullName: v }); };
  const onPhone = (v) => { setPhone(v); saveMe({ phone: v }); syncAccountInfo({ phone: v }); };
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
        (effInfo.position ? "Vị trí ứng tuyển: " + effInfo.position + ". " : "") +
        (effInfo.company ? "Công ty: " + effInfo.company + ". " : "") +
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
  if (effInfo.emails.length) tags.push({ k: "Email", v: effInfo.emails.join(", ") });
  if (effInfo.position) tags.push({ k: "Vị trí", v: effInfo.position });
  if (effInfo.company) tags.push({ k: "Công ty", v: effInfo.company });
  if (effInfo.subject) tags.push({ k: "Tiêu đề", v: effInfo.subject });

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
          onClick={() => setMode("bulk")}>
          📬 Ứng tuyển hàng loạt
        </button>
        <button type="button" role="tab" aria-selected={mode === "profile"}
          className={"td-tab" + (mode === "profile" ? " on" : "")}
          onClick={() => setMode("profile")}>
          👤 Thông tin của bạn
        </button>
      </div>

      {mode === "profile" && (
      <div className="td-card">
        <label className="td-label">Thông tin của bạn (nhận từ tài khoản đăng nhập, sửa ở đây sẽ đồng bộ lại tài khoản — dùng chung cho cả tab Ứng tuyển đơn và Ứng tuyển hàng loạt)</label>
        {accountSyncMsg && <p className="td-note">{accountSyncMsg}</p>}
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
      )}

      {mode === "single" && (<>
      <div className="td-card">
        <label className="td-label" htmlFor="td-post">1. Dán nội dung tin tuyển dụng</label>
        <textarea id="td-post" className="td-input td-ta" placeholder="Dán toàn bộ bài đăng tuyển dụng vào đây…"
          value={post}
          onChange={(e) => { setPost(e.target.value); setPositions([]); setPositionSel(""); }}
          onPaste={() => { setTimeout(() => { const el = document.getElementById("td-post"); if (el && el.value.trim().length >= 40) runAiPositions(el.value); }, 60); }}
        />
        <div className="td-tags">
          {tags.length
            ? tags.map((t, i) => <span className="td-tag" key={i}>{t.k}: <b>{esc(t.v)}</b></span>)
            : <span className="td-note">Chưa nhận diện được gì. Hãy dán nội dung tin tuyển dụng.</span>}
        </div>
        <div className="td-btns">
          <button type="button" className="td-btn" onClick={() => runAiPositions()} disabled={posLoading || !post.trim()}>
            {posLoading ? "AI đang nhận diện…" : "🤖 AI tìm vị trí trong tin"}
          </button>
        </div>
        {posError && <div className="td-err">{posError}</div>}
        {positions.length > 0 && (
          <div>
            <label className="td-label" htmlFor="td-pos">Vị trí ứng tuyển — AI tìm thấy {positions.length} vị trí trong tin, chọn vị trí bạn muốn ứng tuyển</label>
            <select id="td-pos" className="td-input" value={positionSel} onChange={(e) => setPositionSel(e.target.value)}>
              {positions.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="td-card">
        <label className="td-label">2. CV của bạn (lưu lại để lần sau không phải tải lại)</label>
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
        <label className="td-label">3. Email sẽ gửi</label>
        <div id="td-toWrap">
          <label className="td-label" htmlFor="td-to">Gửi đến</label>
          <input id="td-to" className="td-input" placeholder="email@congty.vn" value={to} onChange={(e) => { dirty.current.to = true; setTo(e.target.value); }} />
        </div>
        <label className="td-label" htmlFor="td-subj">Tiêu đề</label>
        <input id="td-subj" className="td-input" value={subj} onChange={(e) => { dirty.current.subj = true; setSubj(e.target.value); }} />
        <label className="td-label" htmlFor="td-body">Nội dung</label>
        <textarea id="td-body" className="td-input td-ta-lg" value={body} onChange={(e) => { dirty.current.body = true; setBody(e.target.value); }} />
        <div className="td-btns">
          <button className="td-btn td-p" type="button" onClick={openSinglePreview} disabled={sending}>
            📧 Gửi email kèm CV
          </button>
          <a className="td-btn" href={gmailHref} target="_blank" rel="noopener" onClick={openGmail}>Mở trong Gmail</a>
          <a className="td-btn" href={mailtoHref}>Mở ứng dụng Mail</a>
          <button className="td-btn" type="button" onClick={copyBody}>Sao chép nội dung</button>
          <button className="td-btn td-save" type="button" onClick={saveDraft}>💾 Lưu thông tin & bản nháp</button>
        </div>
        {mailCfg && !mailCfg.configured && (
          <div className="td-err">Server chưa cấu hình hộp thư gửi — nút gửi sẽ báo lỗi cho tới khi cấu hình xong.</div>
        )}
        {mailCfg?.configured && (
          <div className="td-note">Thư sẽ gửi qua hộp thư hệ thống — gửi ngay tại trang này, không cần qua trang Gmail.</div>
        )}
        {sendOk && <div className="td-note td-ok">{sendOk}</div>}
        {sendError && <div className="td-err">{sendError}</div>}
        {selectedCvMeta && (
          <div className="td-note td-ok">CV đính kèm: {esc(selectedCvMeta.name)} — bấm "Gửi email kèm CV" sẽ hiện xem trước (file + nơi nhận), OK mới gửi thật; nếu mở Gmail/Mail thì phải tự chọn file này.</div>
        )}
        {draftSavedAt && (
          <div className="td-note td-ok">Đã lưu bản nháp lúc {new Date(draftSavedAt).toLocaleString("vi-VN")}.</div>
        )}
        <div className="td-note">{msg}</div>
      </div>
      </>)}

      {mode === "bulk" && (
        <BulkApply
          profile={{ name, phone, intro }}
          cv={selectedCvMeta}
          requestSend={requestBulkSend}
        />
      )}

      {preview && (
        <div className="td-card">
          <SendPreview data={preview.data} sending={sending} error={previewError} onConfirm={confirmSend} onCancel={cancelPreview} />
        </div>
      )}
    </main>
  );
}