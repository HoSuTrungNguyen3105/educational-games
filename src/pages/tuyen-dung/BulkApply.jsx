// BulkApply.jsx — tab Ứng tuyển hàng loạt, làm lại dạng BẢNG ngay trong
// trang (thay iframe HTML cũ). Mỗi hàng là một nơi sẽ gửi thư: công ty, vị
// trí, email nhận, tiêu đề, file đính kèm và trạng thái. Nút Gửi ở từng hàng
// mở hộp xem trước (dùng chung với tab đơn) — xác nhận mới gửi thật qua
// server kèm CV. Toàn bộ hàng + trạng thái được LƯU ở localStorage
// (ut_bulk_rows_v1) nên tắt trang mở lại vẫn còn; dữ liệu của công cụ cũ
// (ut3) được tự nhập sang lần đầu.
import { Fragment, useEffect, useMemo, useState } from "react";
import { parsePost, buildSubject, buildBody, extractPositionsWithAi } from "./recruitUtils.js";

const ROWS_KEY = "ut_bulk_rows_v1";
const LEGACY_KEY = "ut3";

function loadRows() {
  try {
    const raw = localStorage.getItem(ROWS_KEY);
    if (raw) return JSON.parse(raw) || [];
  } catch { /* ignore */ }
  // Nhập dữ liệu từ công cụ hàng loạt cũ (iframe, key ut3) nếu có.
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "{}");
    if (Array.isArray(legacy.items) && legacy.items.length) {
      return legacy.items.map((it) => ({
        id: String(it.id || Math.random().toString(36).slice(2, 9)),
        company: it.company || "",
        position: it.position || "",
        to: it.to || "",
        subject: it.subj || "",
        body: it.body || "",
        status: it.status === "sent" ? "sent" : "new",
        sentAt: "",
        error: "",
      }));
    }
  } catch { /* ignore */ }
  return [];
}

const STATUS_LABEL = { new: "Chưa gửi", sending: "Đang gửi…", sent: "Đã gửi", error: "Lỗi" };

export default function BulkApply({ profile, cv, requestSend }) {
  const [paste, setPaste] = useState("");
  const [rows, setRows] = useState(loadRows);
  const [openId, setOpenId] = useState("");
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(ROWS_KEY, JSON.stringify(rows)); } catch { /* ignore */ }
  }, [rows]);

  const stats = useMemo(() => ({
    total: rows.length,
    sent: rows.filter((r) => r.status === "sent").length,
    pending: rows.filter((r) => r.status === "new" || r.status === "error").length,
  }), [rows]);

  const addPosts = async () => {
    const t = paste.trim();
    if (!t || adding) return;
    setAdding(true);
    setNote("");
    try {
      const parts = t.split(/\n\s*-{3,}\s*\n/).filter((x) => x.trim().length > 20);
      const chunks = parts.length ? parts : [t];
      const now = Date.now();
      const added = [];
      for (let i = 0; i < chunks.length; i++) {
        const raw = chunks[i];
        const info = parsePost(raw);
        // AI tách các vị trí trong tin: một tin đăng nhiều roles thì mỗi
        // role thành MỘT hàng riêng (cùng email nhận). AI lỗi/không thấy
        // thì lùi về vị trí regex bắt được.
        let positions = [];
        try { positions = await extractPositionsWithAi(raw); } catch { positions = []; }
        const list = positions.length ? positions : [info.position || ""];
        list.forEach((p, j) => {
          const eff = { ...info, position: p };
          added.push({
            id: "r" + now.toString(36) + i + "-" + j,
            company: info.company || "",
            position: p || "",
            to: info.emails[0] || "",
            subject: buildSubject(eff, profile.name),
            body: buildBody(eff, profile),
            status: "new",
            sentAt: "",
            error: "",
          });
        });
      }
      setRows((prev) => [...prev, ...added]);
      setPaste("");
      setNote("Đã thêm " + added.length + " hàng vào bảng. Kiểm tra email nhận rồi bấm Gửi ở từng hàng.");
    } finally {
      setAdding(false);
    }
  };

  const patchRow = (id, patch) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const removeRow = (id) => setRows((prev) => prev.filter((r) => r.id !== id));

  const clearSent = () => setRows((prev) => prev.filter((r) => r.status !== "sent"));

  const onSendRow = (row) => {
    if (!row.to.trim()) { patchRow(row.id, { status: "error", error: "Thiếu email nhận — sửa ở cột Email trước." }); return; }
    if (!cv) { patchRow(row.id, { status: "error", error: "Chưa chọn CV — sang tab Ứng tuyển đơn, mục 2, chọn CV trước." }); return; }
    patchRow(row.id, { status: "sending", error: "" });
    requestSend({
      to: row.to.trim(),
      subject: row.subject,
      body: row.body,
      onDone: (ok, message, cancelled) => {
        if (ok) {
          patchRow(row.id, { status: "sent", sentAt: new Date().toISOString(), error: "" });
        } else if (cancelled) {
          patchRow(row.id, { status: "new", error: "" });
        } else {
          patchRow(row.id, { status: "error", error: message || "Gửi thất bại" });
        }
      },
    });
  };

  return (
    <>
      <div className="td-card">
        <label className="td-label" htmlFor="td-bulk-paste">Dán tin tuyển dụng (nhiều tin cùng lúc thì ngăn cách bằng một dòng chỉ có ---)</label>
        <textarea id="td-bulk-paste" className="td-input td-ta" placeholder="Dán một hoặc nhiều tin tuyển dụng vào đây…" value={paste} onChange={(e) => setPaste(e.target.value)} />
        <div className="td-btns">
          <button type="button" className="td-btn td-p" onClick={addPosts} disabled={adding}>
            {adding ? "AI đang nhận diện vị trí…" : "Thêm vào bảng"}
          </button>
        </div>
        {note && <div className="td-note td-ok">{note}</div>}
        <div className="td-note">
          Thư của mỗi hàng được soạn sẵn từ thông tin ở tab 👤 Thông tin của bạn (tên, SĐT, giới thiệu). Một tin đăng nhiều vị trí thì AI tách mỗi vị trí thành một hàng riêng.
          File đính kèm: {cv ? <b>{cv.name}</b> : <b>chưa chọn CV — sang tab Ứng tuyển đơn, mục 2, chọn CV trước khi gửi.</b>}
        </div>
      </div>

      <div className="td-card">
        <div className="td-bulk-head">
          <span>Tổng <b>{stats.total}</b> · Đã gửi <b>{stats.sent}</b> · Chưa gửi <b>{stats.pending}</b></span>
          {stats.sent > 0 && (
            <button type="button" className="td-link" onClick={clearSent}>Xoá các hàng đã gửi</button>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="td-note">Chưa có hàng nào. Dán tin tuyển dụng ở trên rồi bấm "Thêm vào bảng".</p>
        ) : (
          <div className="td-table-wrap">
            <table className="td-table">
              <thead>
                <tr>
                  <th>Công ty</th>
                  <th>Vị trí</th>
                  <th>Email nhận</th>
                  <th>File đính kèm</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <Fragment key={r.id}>
                    <tr>
                      <td>{r.company || "—"}</td>
                      <td>{r.position || "—"}</td>
                      <td>
                        <input
                          className="td-cell-input"
                          value={r.to}
                          onChange={(e) => patchRow(r.id, { to: e.target.value })}
                          placeholder="email@congty.vn"
                          aria-label="Email nhận"
                        />
                      </td>
                      <td className="td-cell-file">{cv ? "📎 " + cv.name : "—"}</td>
                      <td>
                        <span className={"td-chip td-chip-" + r.status}>{STATUS_LABEL[r.status] || r.status}</span>
                        {r.status === "sent" && r.sentAt && (
                          <div className="td-cell-sub">{new Date(r.sentAt).toLocaleString("vi-VN")}</div>
                        )}
                        {r.status === "error" && r.error && (
                          <div className="td-cell-sub td-err">{r.error}</div>
                        )}
                      </td>
                      <td>
                        <div className="td-cell-actions">
                          <button type="button" className="td-btn td-btn-sm td-p" onClick={() => onSendRow(r)} disabled={r.status === "sending"}>
                            {r.status === "sent" ? "Gửi lại" : "📧 Gửi"}
                          </button>
                          <button type="button" className="td-btn td-btn-sm" onClick={() => setOpenId(openId === r.id ? "" : r.id)}>
                            {openId === r.id ? "Đóng thư" : "Xem thư"}
                          </button>
                          <button type="button" className="td-btn td-btn-sm" onClick={() => removeRow(r.id)}>Xoá</button>
                        </div>
                      </td>
                    </tr>
                    {openId === r.id && (
                      <tr>
                        <td colSpan={6}>
                          <label className="td-label" htmlFor={"td-bulk-subj-" + r.id}>Tiêu đề</label>
                          <input id={"td-bulk-subj-" + r.id} className="td-input" value={r.subject} onChange={(e) => patchRow(r.id, { subject: e.target.value })} />
                          <label className="td-label" htmlFor={"td-bulk-body-" + r.id}>Nội dung</label>
                          <textarea id={"td-bulk-body-" + r.id} className="td-input td-ta-sm" style={{ minHeight: 180 }} value={r.body} onChange={(e) => patchRow(r.id, { body: e.target.value })} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="td-note">Bảng này tự lưu trên trình duyệt — tắt trang mở lại vẫn còn nguyên, kể cả trạng thái đã gửi.</div>
      </div>
    </>
  );
}
