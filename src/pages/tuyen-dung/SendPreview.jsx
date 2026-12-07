// SendPreview.jsx — hộp XEM TRƯỚC trước khi gửi email ứng tuyển, dùng chung
// cho tab đơn và tab hàng loạt. Liệt kê rõ: gửi từ Gmail nào, gửi đến đâu,
// tiêu đề, nội dung và CÁC FILE SẼ ĐÍNH KÈM — người dùng bấm "Gửi ngay" mới
// thật sự gửi, tránh gửi nhầm người / nhầm file.
import { formatSize } from "./recruitUtils.js";

export default function SendPreview({ data, sending, error, onConfirm, onCancel }) {
  if (!data) return null;
  return (
    <div className="td-preview" role="dialog" aria-label="Xem trước email trước khi gửi">
      <div className="td-preview-h">📨 Xem trước — kiểm tra kỹ rồi mới gửi</div>
      <dl className="td-preview-grid">
        <dt>Gửi từ</dt>
        <dd>{data.from || "(Gmail đã cấu hình trên server)"}</dd>
        <dt>Gửi đến</dt>
        <dd><b>{data.to}</b></dd>
        <dt>Tiêu đề</dt>
        <dd>{data.subject}</dd>
        <dt>File đính kèm</dt>
        <dd>
          {data.files && data.files.length
            ? data.files.map((f, i) => (
                <span className="td-file" key={i}>📎 {f.name}{f.size ? " (" + formatSize(f.size) + ")" : ""}</span>
              ))
            : <span className="td-err">Chưa có file nào — hãy chọn CV trước khi gửi.</span>}
        </dd>
      </dl>
      <div className="td-label">Nội dung thư</div>
      <pre className="td-preview-body">{data.body}</pre>
      {error && <div className="td-err">{error}</div>}
      <div className="td-btns">
        <button type="button" className="td-btn td-p" onClick={onConfirm} disabled={sending || !data.files?.length}>
          {sending ? "Đang gửi…" : "✔ OK — Gửi ngay"}
        </button>
        <button type="button" className="td-btn" onClick={onCancel} disabled={sending}>
          Quay lại sửa
        </button>
      </div>
    </div>
  );
}
