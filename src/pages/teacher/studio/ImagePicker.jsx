import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Link2, Search, Upload } from "lucide-react";
import { imageService } from "../../../services/api.js";
import { Loader, Modal, Button, Input } from "../../../components/ui";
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
      <div className="studio-image-picker__layout admin-flex-row">
        <div className="studio-image-picker__block admin-flex-grow admin-relative">
          <Search className="studio-image-picker__search admin-muted-text" />
          <Input variant="plain" eventChange
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }}
            placeholder="Tìm ảnh…"
            className="studio-field"
            style={{ paddingLeft: 32 }}
          />
        </div>
        <Button type="button" disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="studio-image-picker__button admin-white-text"
          style={{ background: "#1B998B" }}>
          <Upload className="studio-image-picker__upload" /> {uploading ? "Đang tải…" : "Tải lên"}
        </Button>
        <Input variant="plain" eventChange ref={fileRef} type="file" accept="image/*" className="studio-image-picker__field"
          onChange={(e) => { handleUpload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      {error && <p className="studio-image-picker__text">{error}</p>}
      {searching && (
        <p className="studio-image-picker__text--2 admin-muted-text">
          Đang xem kết quả tìm kiếm.{" "}
          <Button type="button" onClick={clearSearch} className="studio-image-picker__button--2">
            Xem toàn bộ thư viện
          </Button>
        </p>
      )}

      <div className="studio-image-picker__block--2">
        {images === null ? (
          <div className="studio-image-picker__layout--2 admin-flex-row"><Loader label="Đang tải thư viện ảnh..." /></div>
        ) : images.length === 0 ? (
          <p className="studio-image-picker__text--3 admin-muted-text">
            {searching
              ? "Không tìm thấy ảnh nào khớp từ khoá."
              : "Chưa có ảnh nào trong thư viện của bạn. Tải ảnh lên hoặc dán URL bên dưới."}
          </p>
        ) : (
          <div className="studio-image-picker__grid">
            {images.map((img) => (
              <Button key={img.publicId} type="button" onClick={() => onPick(img.url)}
                className="studio-image-picker__button--3 admin-hover-group admin-min-width-zero"
                title={img.publicId}>
                <span className="studio-image-picker__text--4 admin-relative">
                  <img src={img.url} alt={imageDisplayName(img)} loading="lazy" className="studio-image-picker__image" />
                </span>
                <span className="studio-image-picker__text--5 admin-muted-text">
                  {imageDisplayName(img)}
                </span>
              </Button>
            ))}
          </div>
        )}
      </div>

      {!searching && total > 0 && (
        <RangePagination
          className="studio-image-picker__range-pagination"
          fromRecord={fromRecord}
          toRecord={toRecord}
          totalItems={total}
          onRangeChange={(from) => goPage(Math.floor((from - 1) / PAGE_SIZE) + 1)}
          onPrevPage={() => goPage(page - 1)}
          onNextPage={() => goPage(page + 1)}
          disabled={images === null}
        />
      )}

      <div className="studio-image-picker__layout--3 admin-flex-row">
        <div className="studio-image-picker__block admin-flex-grow admin-relative">
          <Link2 className="studio-image-picker__link2 admin-muted-text" />
          <Input variant="plain" eventChange value={url} onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="Hoặc dán URL ảnh…" className="studio-field" style={{ paddingLeft: 32 }} />
          {urlState === "checking" && (
            <p className="studio-image-picker__text--6 admin-muted-text">Đang kiểm tra link ảnh…</p>
          )}
          {urlState === "error" && (
            <p className="studio-image-picker__text--7">
              Không tải được ảnh từ link này — kiểm tra lại đường dẫn rồi thử lại.
            </p>
          )}
          {urlState === "ok" && (
            <p className="studio-image-picker__text--8">
              <Check className="studio-image-picker__check" /> Link ảnh hợp lệ.
            </p>
          )}
        </div>
        {url.trim() && (
          <img key={url.trim()} src={url.trim()} alt="" aria-hidden="true"
            onLoad={() => setUrlState("ok")}
            onError={() => setUrlState("error")}
            className="studio-image-picker__image--2"
            style={urlState === "error" ? { display: "none" } : undefined} />
        )}
        <Button type="button" disabled={urlState !== "ok"} onClick={() => onPick(url.trim())}
          className="studio-image-picker__button--4 admin-white-text"
          style={{ background: "#2F6FED" }}>
          <ImagePlus className="studio-image-picker__image-plus" /> Dùng URL
        </Button>
      </div>
    </div>
  );
}

export default function ImagePickerModal({ open, onClose, onPick }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose} wide>
      <h3 className="studio-image-picker__subsection-title">Chọn hình ảnh</h3>
      <ImageLibraryGrid onPick={(url) => { onPick(url); onClose(); }} />
    </Modal>
  );
}
