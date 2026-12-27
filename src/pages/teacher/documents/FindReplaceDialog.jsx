import { useState } from "react";
import { Modal, Button, Input } from "../../../components/ui";

// FindReplaceDialog — hộp Tìm & thay thế NỘI DUNG ở chế độ Normal
// (Giai đoạn 1 §4). Chỉ tìm trong phần chữ của tài liệu (đoạn văn, tiêu
// đề, mục danh sách, ô bảng) qua wordFindReplace.js — không đụng cú
// pháp JSON. `onCount(query)` đếm số chỗ khớp trong bản nháp hiện tại;
// `onReplace(query, replacement, all)` thực thi và trả số chỗ đã thay.
// Ở chế độ Beautiful, nút Tìm & thay thế mở panel có sẵn của
// CodeMirror nên hộp này không được dùng.

export default function FindReplaceDialog({ open, onClose, onCount, onReplace }) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [result, setResult] = useState("");
  if (!open) return null;

  const count = query ? onCount(query) : 0;

  const runReplace = (all) => {
    const n = onReplace(query, replacement, all);
    setResult(n > 0
      ? `Đã thay ${n} chỗ.`
      : "Không tìm thấy chỗ nào khớp để thay.");
  };

  return (
    <Modal onClose={onClose}>
      <h3 className="documents-find-replace-dialog__subsection-title">Tìm và thay thế</h3>
      <p className="documents-find-replace-dialog__text admin-muted-text">
        Tìm trong nội dung bài (đoạn văn, tiêu đề, danh sách, bảng) — không tìm trong mã JSON.
        Phân biệt chữ hoa/thường.
      </p>
      <label className="docstudio-label" htmlFor="ds-find-query">Tìm</label>
      <Input variant="plain" eventChange id="ds-find-query" className="docstudio-input" value={query} autoFocus
        onChange={(e) => { setQuery(e.target.value); setResult(""); }}
        placeholder="Nhập chữ cần tìm…" />
      <label className="docstudio-label" htmlFor="ds-find-replacement">Thay bằng</label>
      <Input variant="plain" eventChange id="ds-find-replacement" className="docstudio-input" value={replacement}
        onChange={(e) => setReplacement(e.target.value)}
        placeholder="Nhập chữ thay thế…" />
      <p className="documents-find-replace-dialog__text--2 admin-muted-text" role="status">
        {query
          ? (count ? `Tìm thấy ${count} chỗ khớp.` : "Không tìm thấy chỗ nào khớp.")
          : "Nhập chữ cần tìm để xem số chỗ khớp."}
        {result && <> {result}</>}
      </p>
      <div className="documents-find-replace-dialog__layout admin-flex-row">
        <Button type="button" onClick={onClose}
          className="documents-find-replace-dialog__button admin-bg-surface admin-pill">
          Đóng
        </Button>
        <Button type="button" disabled={!count} onClick={() => runReplace(false)}
          className="documents-find-replace-dialog__button--2 admin-bg-surface admin-pill">
          Thay thế một chỗ
        </Button>
        <Button type="button" disabled={!count} onClick={() => runReplace(true)}
          className="documents-find-replace-dialog__button--3 admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">
          Thay thế tất cả
        </Button>
      </div>
    </Modal>
  );
}
