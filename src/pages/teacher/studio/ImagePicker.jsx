import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Link2, Search, Upload } from "lucide-react";
import { imageService } from "../../../services/api.js";
import { Loader, Modal } from "../../../components/ui";
import RangePagination from "../../../components/RangePagination.jsx";
import { rangeForPage } from "../../../lib/rangePagination.js";

// ImagePicker — hộp thoại chọn hình ảnh DÙNG CHUNG, ba nguồn trong một:
//   1) Thư viện ảnh hiện có (API /images — cùng nguồn với trang
//      /dashboard/images): lưới thumbnail + tên, phân trang from/to,
//      tìm kiếm. Server tự lọc theo chủ sở hữu (user chỉ thấy ảnh của
//      mình; ảnh chưa có chủ chỉ admin thấy) — component chỉ hiển thị
//      đúng những gì API trả về, không tự nới quyền.
//   2) Dán URL ảnh: có ảnh xem trước kiểm tra link — chỉ bấm "Dùng URL"
//      được khi ảnh tải thật thành công; link hỏng báo lỗi rõ ràng.
//   3) Tải ảnh mới lên: POST /images/upload (đúng endpoint trang thư
//      viện đang dùng) — ảnh vào thư viện với chủ là người tải, rồi
//      được chọn ngay.
// Người dùng hiện tại: AI Studio (phần tử hình ảnh + tab Thư viện),
// TemplateFormPage, Teacher Document Studio (panel Chèn hình ảnh của
// Word/PowerPoint và ô ảnh trong PowerPointEditor).

const PAGE_SIZE = 24;

/** Tên hiển thị của một ảnh thư viện: phần cuối publicId, bỏ đuôi file. */
function imageDisplayName(img) {
  const base = String(img?.publicId || "").split("/").pop() || "";
  return base.replace(/\.[^.]+$/, "") || "Ảnh";
}

export function ImageLibraryGrid({ onPick }) {
  const [images, setImages] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false); // đang xem kết quả tìm kiếm (API search không phân trang)
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState("");
  const [urlState, setUrlState] = useState("idle"); // idle | checking | ok | error
  const fileRef = useRef(null);

  const loadPage = useCallback(async (p) => {
    setImages(null);
    try {
      const data = await imageService.list({ folder: "edu-game", ...rangeForPage(p, PAGE_SIZE) });
      setImages(data?.images || []);
      setTotal(data?.total ?? data?.pagination?.total ?? 0);
      setError("");
    } catch (e) {
      setImages([]);
      setTotal(0);
      setError(e?.message || "Không tải được thư viện ảnh");
    }
  }, []);

  // Nạp trang đầu khi mở — pattern nạp dữ liệu chuẩn của dự án (xem ghi
  // chú tương tự ở StudioLessons.jsx).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadPage(1); }, [loadPage]);

  const goPage = useCallback((p) => {
    const next = Math.min(Math.max(1, p), Math.max(1, Math.ceil(total / PAGE_SIZE)));
    setPage(next);
    loadPage(next);
  }, [loadPage, total]);

  const clearSearch = useCallback(() => {
    setQuery("");
    setSearching(false);
    setPage(1);
    loadPage(1);
  }, [loadPage]);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) { clearSearch(); return; }
    setImages(null);
    try {
      const data = await imageService.search(q);
      setImages(data?.images || []);
      setSearching(true);
      setError("");
    } catch (e) {
      setImages([]);
      setError(e?.message || "Không tìm được ảnh");
    }
  };

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const data = await imageService.upload(file, "edu-game");
      if (data?.url) {
        // Ảnh vừa tải đã thuộc thư viện (chủ = người tải): nạp lại trang
        // hiện tại để lưới thấy ảnh mới, rồi chọn ngay ảnh đó.
        if (!searching) await loadPage(page);
        onPick(data.url);
        return;
      }
      await loadPage(1);
    } catch (e) {
      setError(e?.message || "Tải ảnh lên thất bại");
    } finally { setUploading(false); }
  };

  const handleUrlChange = (value) => {
    setUrl(value);
    setUrlState(value.trim() ? "checking" : "idle");
  };

  const fromRecord = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const toRecord = Math.min(page * PAGE_SIZE, total);

  return (
    <div>
      <div className="edu-flex edu-items-center edu-gap-2">
        <div className="edu-relative edu-flex-1">
          <Search className="edu-w-4 edu-h-4 edu-absolute edu-left-2-5 edu-top-1-2 edu-translate-y-1-2 edu-text-8a7c63" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }}
            placeholder="Tìm ảnh…"
            className="studio-field"
            style={{ paddingLeft: 32 }}
          />
        </div>
        <button type="button" disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="edu-shrink-0 edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-2 edu-rounded-10px edu-text-13px edu-font-semibold edu-text-white edu-disabled-opacity-50"
          style={{ background: "#1B998B" }}>
          <Upload className="edu-w-4 edu-h-4" /> {uploading ? "Đang tải…" : "Tải lên"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="edu-hidden"
          onChange={(e) => { handleUpload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      {error && <p className="edu-mt-2-2c9310 edu-text-13px edu-text-d64545">{error}</p>}
      {searching && (
        <p className="edu-mt-2-2c9310 edu-text-12px edu-text-8a7c63">
          Đang xem kết quả tìm kiếm.{" "}
          <button type="button" onClick={clearSearch} className="edu-font-semibold edu-underline edu-underline-offset-2">
            Xem toàn bộ thư viện
          </button>
        </p>
      )}

      <div className="edu-mt-3">
        {images === null ? (
          <div className="edu-py-8 edu-flex edu-justify-center"><Loader label="Đang tải thư viện ảnh..." /></div>
        ) : images.length === 0 ? (
          <p className="edu-py-6 edu-text-center edu-text-13px edu-text-8a7c63">
            {searching
              ? "Không tìm thấy ảnh nào khớp từ khoá."
              : "Chưa có ảnh nào trong thư viện của bạn. Tải ảnh lên hoặc dán URL bên dưới."}
          </p>
        ) : (
          <div className="edu-grid edu-grid-cols-3 edu-gap-2 edu-max-h-46vh edu-overflow-auto edu-pr-0-5">
            {images.map((img) => (
              <button key={img.publicId} type="button" onClick={() => onPick(img.url)}
                className="edu-group edu-min-w-0-179d12 edu-text-left"
                title={img.publicId}>
                <span className="edu-block edu-relative edu-aspect-square edu-rounded-lg edu-overflow-hidden edu-border edu-border-e7d9be edu-group-hover-ring-2 edu-group-hover-ring-2f6fed edu-transition">
                  <img src={img.url} alt={imageDisplayName(img)} loading="lazy" className="edu-w-full edu-h-full edu-object-cover" />
                </span>
                <span className="edu-mt-1-cc2c9a edu-block edu-truncate edu-text-11px edu-leading-tight edu-text-8a7c63">
                  {imageDisplayName(img)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {!searching && total > 0 && (
        <RangePagination
          className="edu-mt-2-2c9310"
          fromRecord={fromRecord}
          toRecord={toRecord}
          totalItems={total}
          onRangeChange={(from) => goPage(Math.floor((from - 1) / PAGE_SIZE) + 1)}
          onPrevPage={() => goPage(page - 1)}
          onNextPage={() => goPage(page + 1)}
          disabled={images === null}
        />
      )}

      <div className="edu-mt-3 edu-flex edu-items-start edu-gap-2">
        <div className="edu-relative edu-flex-1">
          <Link2 className="edu-w-4 edu-h-4 edu-absolute edu-left-2-5 edu-top-1-2 edu-translate-y-1-2 edu-text-8a7c63" />
          <input value={url} onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="Hoặc dán URL ảnh…" className="studio-field" style={{ paddingLeft: 32 }} />
          {urlState === "checking" && (
            <p className="edu-mt-1-cc2c9a edu-text-12px edu-text-8a7c63">Đang kiểm tra link ảnh…</p>
          )}
          {urlState === "error" && (
            <p className="edu-mt-1-cc2c9a edu-text-12px edu-text-d64545">
              Không tải được ảnh từ link này — kiểm tra lại đường dẫn rồi thử lại.
            </p>
          )}
          {urlState === "ok" && (
            <p className="edu-mt-1-cc2c9a edu-inline-flex edu-items-center edu-gap-1 edu-text-12px edu-font-semibold edu-text-1b998b">
              <Check className="edu-w-3-5 edu-h-3-5" /> Link ảnh hợp lệ.
            </p>
          )}
        </div>
        {url.trim() && (
          <img key={url.trim()} src={url.trim()} alt="" aria-hidden="true"
            onLoad={() => setUrlState("ok")}
            onError={() => setUrlState("error")}
            className="edu-w-11 edu-h-11 edu-rounded-lg edu-object-cover edu-border edu-border-e7d9be edu-shrink-0"
            style={urlState === "error" ? { display: "none" } : undefined} />
        )}
        <button type="button" disabled={urlState !== "ok"} onClick={() => onPick(url.trim())}
          className="edu-shrink-0 edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-2 edu-rounded-10px edu-text-13px edu-font-semibold edu-text-white edu-disabled-opacity-40"
          style={{ background: "#2F6FED" }}>
          <ImagePlus className="edu-w-4 edu-h-4" /> Dùng URL
        </button>
      </div>
    </div>
  );
}

export default function ImagePickerModal({ open, onClose, onPick }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose} wide>
      <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">Chọn hình ảnh</h3>
      <ImageLibraryGrid onPick={(url) => { onPick(url); onClose(); }} />
    </Modal>
  );
}
