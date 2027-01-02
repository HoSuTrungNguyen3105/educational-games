import { useCallback, useEffect, useRef, useState } from "react";
import { imageService } from "../../services/api.js";
import { Button, Input, ConfirmModal, EmptyState, IconTrash, IconUpload, Loader, ManagementHeader, Modal, ViewToggle, useViewMode } from "../../components/ui";
import { Image, Copy, X, FolderOpen, RefreshCw } from "lucide-react";
import { useConfirm } from "../../hooks/useConfirm.js";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage, rangeTotal } from "../../lib/rangePagination.js";
import { formatDateVN } from "../../lib/formatVi.js";
import { SYSTEM_GAME_THUMBNAILS } from "../../lib/gameThumbnail.js";
import { SPIN_WHEEL_SEGMENTS, spinSegmentImage, handleSpinImageError } from "../../lib/spinWheel.js";

// Số ảnh mỗi trang — bằng perPage mặc định của chính endpoint GET /images
// (đường page/perPage cũ) và khớp lưới 5 cột × 4 hàng.
const PER_PAGE = 20;

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
}

function formatDate(d) {
  return formatDateVN(d, d ? String(d) : "—");
}

// Hàng URL hiện ngay ngoài lưới/danh sách (Nguyên yêu cầu 2026-12-20):
// nhìn thấy URL ảnh để copy dán vào thumbnail game, không phải mở chi tiết.
// Hiển thị rút gọn bằng truncate, copy luôn nguyên URL đầy đủ.
function UrlRow({ url, onCopy, dark = false }) {
  if (!url) return null;
  return (
    <div className={`image-library__layout admin-flex-row admin-min-width-zero ${dark ? "image-library__text" : "image-library__text--2 admin-muted-text"}`}
      onClick={e => e.stopPropagation()}>
      <span className="image-library__text--3 admin-flex-grow admin-min-width-zero" title={url}>{url}</span>
      <Button onClick={() => onCopy(url)} title="Copy URL ảnh" aria-label="Copy URL ảnh"
        className={`image-library__button ${dark ? "image-library__button--2 admin-white-text admin-bg-surface" : "image-library__button--3 admin-muted-text admin-bg-surface admin-accent-surface"}`}>
        <Copy className="image-library__copy" />
      </Button>
    </div>
  );
}

export default function ImageLibrary({ user, showToast }) {
  const isAdmin = user?.role === "admin";
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState([]);
  const [preview, setPreview] = useState(null);
  const [viewMode, setViewMode] = useViewMode("image-library", "grid");
  const { askConfirm, confirmProps } = useConfirm();
  const [folder, setFolder] = useState("edu-game");
  // Phân trang from/to dùng chung (như các trang quản trị khác): `total` là
  // tổng số ảnh user ĐƯỢC XEM trong folder (server lọc theo chủ sở hữu
  // trước khi cắt đoạn nên tổng này đã lọc đúng quyền).
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  // Đang xem kết quả của endpoint tìm kiếm riêng (không phân trang, tối đa
  // 50 kết quả như cũ) — thanh phân trang ẩn, xoá tìm kiếm để quay lại.
  const [searchMode, setSearchMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  // Kết quả đồng bộ hiện INLINE ngay trên trang (không qua Toast vì
  // TeacherLayout không render Toast — toast ở dashboard không hiện).
  const [syncMsg, setSyncMsg] = useState(null);
  const fileInput = useRef(null);
  const multiInput = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await imageService.list({ folder, ...rangeForPage(page, PER_PAGE) });
      setImages(data.images || []);
      setTotal(rangeTotal(data));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [folder, page]);

  // Tải danh sách khi vào trang/đổi folder/đổi trang; load() tự bật loading
  // rồi setState sau await — cùng ngoại lệ với ImagePicker/StudioLessons.
  // Đang ở chế độ tìm kiếm thì KHÔNG nạp lại danh sách thường (kết quả tìm
  // đang hiển thị), thoát tìm kiếm mới nạp.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!searchMode) load(); }, [load, searchMode]);

  // Điều khiển phân trang — cùng mẫu PermissionManagement: RangePagination
  // gọi onRangeChange(from) khi người dùng nhập khoảng bản ghi.
  const totalPages = Math.ceil(total / PER_PAGE) || 1;
  const pageRange = rangeForPage(page, PER_PAGE);
  const fromRecord = total === 0 ? 1 : pageRange.from;
  const toRecord = Math.min(pageRange.to, total);
  const changeRange = (from) => setPage(Math.max(1, Math.min(totalPages, Math.ceil((Number(from) || 1) / PER_PAGE))));
  const prevPage = () => setPage((p) => Math.max(1, p - 1));
  const nextPage = () => setPage((p) => Math.min(totalPages, p + 1));

  // Đổi folder: về trang 1 + thoát chế độ tìm kiếm (ba setState trong cùng
  // một handler được React gộp → effect chỉ nạp lại đúng một lần).
  const handleFolderChange = (value) => {
    setFolder(value);
    setPage(1);
    setSearchMode(false);
  };

  // Sau khi xoá (tối ưu tại chỗ như cũ): trừ tổng cho khớp; nếu trang hiện
  // tại vơi hết mà vẫn còn trang trước thì lùi một trang (effect nạp lại).
  const afterLocalRemove = (nextImages) => {
    setImages(nextImages);
    setTotal((t) => Math.max(0, t - (images.length - nextImages.length)));
    if (!searchMode && nextImages.length === 0 && page > 1) setPage(page - 1);
  };

  const handleUpload = async (files) => {
    if (!files.length) return;
    setUploading(true);
    try {
      if (files.length === 1) await imageService.upload(files[0], folder);
      else await imageService.uploadMultiple(Array.from(files), folder);
      showToast(`Đã upload ${files.length} ảnh`, "success");
      load();
    } catch (e) { showToast(e.message || "Lỗi upload", "error"); }
    finally { setUploading(false); }
  };

  // Đồng bộ (chỉ admin): gán toàn bộ ảnh chưa có chủ trong folder hiện tại
  // cho chính mình — sau đó chỉ mình thấy các ảnh đó. Không xoá ảnh nào.
  const handleSync = () => {
    askConfirm({
      title: "Đồng bộ ảnh chưa có chủ",
      message: `Toàn bộ ảnh trong thư mục "${folder}" chưa thuộc về ai sẽ được gán cho tài khoản của bạn, và từ đó chỉ bạn nhìn thấy chúng. Ảnh đã có chủ của người khác không bị ảnh hưởng. Tiếp tục?`,
      confirmLabel: "Đồng bộ",
      danger: false,
      onConfirm: async () => {
        setSyncing(true);
        setSyncMsg(null);
        try {
          const data = await imageService.claimUnowned(folder);
          setSyncMsg({
            type: "success",
            text: `Đã đồng bộ xong: bạn đã nhận ${data.claimed} ảnh chưa có chủ (quét ${data.totalScanned} ảnh trong thư mục "${data.folder || folder}").`,
          });
          load();
        } catch (e) {
          setSyncMsg({ type: "error", text: e.message || "Đồng bộ thất bại, thử lại sau." });
        } finally { setSyncing(false); }
      },
    });
  };

  const handleSearch = async () => {
    // Ô tìm trống → thoát chế độ tìm kiếm, về trang 1; effect tự nạp lại
    // danh sách thường (không gọi load() trực tiếp ở đây để tránh nạp trang
    // cũ đang lưu trong closure trước khi setPage(1) có hiệu lực).
    if (!searchQuery.trim()) { setSearchMode(false); setPage(1); return; }
    setSearching(true);
    try {
      const data = await imageService.search(searchQuery.trim());
      setImages(data.images || []);
      setSearchMode(true);
    } catch (e) { showToast(e.message || "Lỗi tìm kiếm", "error"); }
    finally { setSearching(false); }
  };

  const handleDelete = (img) => {
    askConfirm({
      title: "Xóa ảnh",
      message: `Xóa ảnh "${img.publicId}"?`,
      onConfirm: async () => {
        try {
          await imageService.remove(img.publicId);
          afterLocalRemove(images.filter(i => i.publicId !== img.publicId));
          setSelected(prev => prev.filter(id => id !== img.publicId));
          showToast("Đã xóa", "success");
        } catch (e) { showToast(e.message || "Lỗi xóa", "error"); }
      },
    });
  };

  const handleDeleteSelected = () => {
    if (!selected.length) return;
    askConfirm({
      title: "Xóa nhiều ảnh",
      message: `Xóa ${selected.length} ảnh đã chọn? Hành động này không thể hoàn tác.`,
      confirmLabel: "Xóa tất cả",
      onConfirm: async () => {
        try {
          await imageService.removeMany(selected);
          afterLocalRemove(images.filter(i => !selected.includes(i.publicId)));
          setSelected([]);
          showToast(`Đã xóa ${selected.length} ảnh`, "success");
        } catch (e) { showToast(e.message || "Lỗi xóa", "error"); }
      },
    });
  };

  const toggleSelect = (publicId) => {
    setSelected(prev => prev.includes(publicId) ? prev.filter(id => id !== publicId) : [...prev, publicId]);
  };

  // "Chọn tất cả" áp cho các ảnh ĐANG HIỂN THỊ (trang hiện tại khi duyệt
  // thường, toàn bộ kết quả khi đang tìm kiếm). Lựa chọn giữ theo publicId
  // nên chọn ở nhiều trang rồi xoá một lần vẫn được như trước.
  const toggleSelectAll = () => {
    if (selected.length === images.length) { setSelected([]); }
    else { setSelected(images.map(i => i.publicId)); }
  };

  const copyUrl = (url) => {
    navigator.clipboard.writeText(url).then(() => showToast("Đã copy URL", "success")).catch(() => {});
  };

  // Loader/error toàn trang chỉ ở lần nạp ĐẦU (chưa có ảnh nào để hiện);
  // các lần nạp sau (đổi trang/folder) giữ nguyên danh sách đang xem, thanh
  // phân trang tạm khoá — tránh cả trang chớp tắt mỗi lần chuyển trang.
  if (loading && images.length === 0) return <Loader label="Đang tải thư viện ảnh..." />;
  if (error && images.length === 0) return <div className="image-library__text--4">{error}</div>;

  return (
    <div className="image-library__block">
      <ManagementHeader title="Thư viện ảnh" subtitle="Tải lên và quản lý ảnh dùng trong trò chơi">
        <ViewToggle mode={viewMode} onChange={setViewMode} className="image-library__view-toggle" />
        <Button onClick={() => fileInput.current?.click()} disabled={uploading}
          className="image-library__button--4 admin-ink-surface admin-flex-row admin-bg-surface admin-accent-surface">
          <IconUpload className="image-library__icon-upload" />
          {uploading ? "Đang tải lên..." : "Tải ảnh lên"}
        </Button>
        <Input variant="plain" eventChange ref={fileInput} type="file" accept="image/*" className="image-library__field" onChange={e => handleUpload(e.target.files)} />
        <Input variant="plain" eventChange ref={multiInput} type="file" accept="image/*" multiple className="image-library__field" onChange={e => handleUpload(e.target.files)} />
        {isAdmin && (
          <Button onClick={handleSync} disabled={syncing}
            className="image-library__button--5 admin-flex-row admin-white-text admin-bg-surface admin-accent-surface">
            <RefreshCw className={`image-library__refresh-cw ${syncing ? "image-library__refresh-cw--2" : ""}`} />
            {syncing ? "Đang đồng bộ..." : "Đồng bộ"}
          </Button>
        )}
      </ManagementHeader>

      {syncMsg && (
        <div className={`image-library__layout--2 admin-flex-row ${syncMsg.type === "success" ? "image-library__panel admin-bg-surface admin-accent-surface" : "image-library__panel--2 admin-border-danger admin-bg-surface admin-accent-surface"}`}>
          <span className="image-library__text--5 admin-flex-grow">{syncMsg.text}</span>
          <Button onClick={() => setSyncMsg(null)} className="image-library__button--6">
            <X className="image-library__x" />
          </Button>
        </div>
      )}

      <section aria-label="Thumbnail game hệ thống">
        <h3>Thumbnail game hệ thống ({SYSTEM_GAME_THUMBNAILS.length} ảnh)</h3>
        <p>Ảnh tạo riêng cho game học tập/coop, thẻ game tự nhận theo tên. Bấm copy để lấy URL dán nơi khác.</p>
        <div className="image-library__grid">
          {SYSTEM_GAME_THUMBNAILS.map((img) => (
            <div key={img.name} className="image-library__panel--3 admin-outline-button admin-relative">
              <div className="image-library__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
                <img src={img.url} alt={img.name} className="image-library__image" loading="lazy" />
              </div>
              <div className="image-library__panel--6 admin-bg-surface admin-accent-surface">
                <span className="image-library__text--7 admin-muted-text">{img.name}</span>
                <UrlRow url={img.url} onCopy={copyUrl} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Ảnh vòng quay may mắn">
        <h3>Ảnh vòng quay may mắn ({SPIN_WHEEL_SEGMENTS.length} ảnh)</h3>
        <p>Ảnh ô thưởng tạo riêng; ảnh admin tải lên ở trang Vòng quay may mắn khi bấm Lưu sẽ vào Thư viện ảnh (folder spin-wheel).</p>
        <div className="image-library__grid">
          {SPIN_WHEEL_SEGMENTS.map((seg) => (
            <div key={seg.id} className="image-library__panel--3 admin-outline-button admin-relative">
              <div className="image-library__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
                <img src={spinSegmentImage(seg)} alt={seg.label} className="image-library__image" loading="lazy" onError={handleSpinImageError(seg)} />
              </div>
              <div className="image-library__panel--6 admin-bg-surface admin-accent-surface">
                <span className="image-library__text--7 admin-muted-text">{seg.label}</span>
                <UrlRow url={spinSegmentImage(seg)} onCopy={copyUrl} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="image-library__layout--3 admin-flex-row">
        <Input variant="search" value={searchQuery} onChange={setSearchQuery}
          onKeyDown={e => e.key === "Enter" && handleSearch()}
          placeholder="Tìm ảnh theo tag, folder..."
          className="image-library__search-input admin-flex-grow" />
        <Button onClick={handleSearch} disabled={searching}
          className="image-library__button--7 admin-bg-surface admin-accent-surface">
          {searching ? "Đang tìm..." : "Tìm kiếm"}
        </Button>
        <div className="image-library__layout--4 admin-flex-row">
          <FolderOpen className="image-library__folder-open admin-muted-text" />
          <Input variant="plain" eventChange value={folder} onChange={e => handleFolderChange(e.target.value)}
            className="image-library__field--2" placeholder="edu-game" />
        </div>
      </div>

      {selected.length > 0 && (
        <div className="image-library__layout--5 admin-flex-row admin-bg-surface admin-accent-surface">
          <span className="image-library__text--6">Đã chọn {selected.length} ảnh</span>
          <Button onClick={handleDeleteSelected}
            className="image-library__button--8 admin-flex-row admin-white-text admin-bg-surface admin-accent-surface">
            <IconTrash className="image-library__icon-trash" /> Xóa
          </Button>
          <Button onClick={() => setSelected([])} className="image-library__button--9">Bỏ chọn</Button>
        </div>
      )}

      {images.length === 0 ? (
        <EmptyState icon={<Image />} title="Chưa có ảnh nào" subtitle="Tải ảnh lên để bắt đầu sử dụng thư viện" />
      ) : viewMode === "grid" ? (
        <div className="image-library__grid">
          {images.map(img => (
            <div key={img.publicId}
              className={`image-library__panel--3 admin-hover-group admin-outline-button admin-relative ${selected.includes(img.publicId) ? "image-library__panel--4" : "image-library__panel--5"}`}
              onClick={() => setPreview(img)}>
              <div className="image-library__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
                <img src={img.url} alt={img.publicId} className="image-library__image" loading="lazy" />
              </div>
              <div className="image-library__block--2">
                <Input variant="plain" eventChange type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  className="image-library__field--3" />
              </div>
              {img.ownerId == null && (
                <span className="image-library__badge admin-flat-shadow admin-bg-surface admin-accent-surface">
                  Chưa có chủ
                </span>
              )}
              {/* URL hiện sẵn dưới ảnh (không cần hover/mở chi tiết) để copy
                  dán vào thumbnail game; nút xóa hiện khi hover như cũ. */}
              <div className="image-library__panel--6 admin-bg-surface admin-accent-surface">
                <UrlRow url={img.url} onCopy={copyUrl} />
                <div className="image-library__layout--7 admin-flex-row">
                  <span className="image-library__text--7 admin-muted-text">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</span>
                  <Button onClick={e => { e.stopPropagation(); handleDelete(img); }} title="Xóa ảnh" aria-label="Xóa ảnh"
                    className="image-library__button--10 admin-flex-row admin-bg-surface admin-accent-surface">
                    <IconTrash className="image-library__icon-trash" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Mobile: mỗi ảnh một card ngang */}
          <div className="image-library__block--3 is-hidden-on-desktop">
            {images.map(img => (
              <div key={img.publicId} className="image-library__layout--8 admin-paper-surface admin-flex-row admin-bg-surface"
                onClick={() => setPreview(img)}>
                <Input variant="plain" eventChange type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  onClick={e => e.stopPropagation()}
                  className="image-library__field--4" />
                <img src={img.url} alt="" className="image-library__image--2" loading="lazy" />
                <div className="image-library__block--4 admin-flex-grow admin-min-width-zero">
                  <p className="image-library__text--8">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</p>
                  <p className="image-library__text--9 admin-muted-text">{img.publicId}</p>
                  <UrlRow url={img.url} onCopy={copyUrl} />
                  {img.ownerId == null && <p className="image-library__text--10">Chưa có chủ</p>}
                  <p className="image-library__text--11 admin-muted-text">{formatDate(img.createdAt)}</p>
                </div>
                <div className="image-library__layout--9 admin-flex-row" onClick={e => e.stopPropagation()}>
                  <Button onClick={() => copyUrl(img.url)} className="image-library__button--11 admin-muted-text admin-bg-surface admin-accent-surface">
                    <Copy className="image-library__copy--2" />
                  </Button>
                  <Button onClick={() => handleDelete(img)} className="image-library__button--12 admin-bg-surface admin-accent-surface">
                    <IconTrash className="image-library__icon-trash--2" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: bảng danh sách */}
          <div className="image-library__panel--7" style={{ borderColor: "var(--line)" }}>
            <table className="image-library__table">
            <thead>
              <tr className="image-library__table-row admin-muted-text admin-bg-surface admin-accent-surface">
                <th className="image-library__header-cell">
                  <Input variant="plain" eventChange type="checkbox" checked={selected.length === images.length && images.length > 0}
                    onChange={toggleSelectAll} className="image-library__field--5" />
                </th>
                <th className="image-library__header-cell--2">Ảnh</th>
                <th className="image-library__header-cell--2">File</th>
                <th className="image-library__header-cell--2">Kích thước</th>
                <th className="image-library__header-cell--2">Public ID</th>
                <th className="image-library__header-cell--2">URL ảnh</th>
                <th className="image-library__header-cell--2">Ngày tạo</th>
                <th className="image-library__header-cell--2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {images.map(img => (
                <tr key={img.publicId} className="image-library__table-row--2"
                  onClick={() => setPreview(img)}>
                  <td className="image-library__cell" onClick={e => e.stopPropagation()}>
                    <Input variant="plain" eventChange type="checkbox" checked={selected.includes(img.publicId)}
                      onChange={() => toggleSelect(img.publicId)} className="image-library__field--5" />
                  </td>
                  <td className="image-library__cell">
                    <img src={img.url} alt="" className="image-library__image--3" />
                  </td>
                  <td className="image-library__cell--2">{img.format} · {formatBytes(img.bytes)}</td>
                  <td className="image-library__cell--3 admin-muted-text">{img.width}×{img.height}</td>
                  <td className="image-library__cell--4 admin-muted-text">
                    {img.publicId}
                    {img.ownerId == null && <span className="image-library__text--12">Chưa có chủ</span>}
                  </td>
                  <td className="image-library__cell--5"><UrlRow url={img.url} onCopy={copyUrl} /></td>
                  <td className="image-library__cell--6 admin-muted-text">{formatDate(img.createdAt)}</td>
                  <td className="image-library__cell" onClick={e => e.stopPropagation()}>
                    <div className="image-library__layout--10 admin-flex-row">
                      <Button onClick={() => copyUrl(img.url)} className="image-library__button--13 admin-muted-text admin-bg-surface admin-accent-surface">
                        <Copy className="image-library__copy" />
                      </Button>
                      <Button onClick={() => handleDelete(img)} className="image-library__button--14 admin-bg-surface admin-accent-surface">
                        <IconTrash className="image-library__icon-trash" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}

      {searchMode ? (
        <div className="image-library__layout--11 admin-muted-text admin-flex-row admin-bg-surface admin-accent-surface">
          <span className="image-library__text--5 admin-flex-grow">Đang xem {images.length} kết quả tìm kiếm (tìm kiếm không phân trang).</span>
          <Button onClick={() => { setSearchQuery(""); setSearchMode(false); setPage(1); }}
            className="image-library__button--15">Quay lại danh sách</Button>
        </div>
      ) : images.length > 0 ? (
        <div className="image-library__layout--12 admin-flex-row">
          <RangePagination
            fromRecord={fromRecord}
            toRecord={toRecord}
            totalItems={total}
            onRangeChange={changeRange}
            onPrevPage={prevPage}
            onNextPage={nextPage}
            disabled={loading || total === 0}
          />
        </div>
      ) : null}

      {preview && (
        <Modal onClose={() => setPreview(null)} wide>
          <div className="image-library__layout--13 admin-flex-row">
            <div className="image-library__layout--14 admin-flex-row admin-flex-grow admin-bg-surface admin-accent-surface">
              <img src={preview.url} alt={preview.publicId} className="image-library__image--4" />
            </div>
            <div className="image-library__block--5">
              <h3 className="image-library__subsection-title">{preview.publicId}</h3>
              <div className="image-library__text--13 admin-muted-text">
                <div className="image-library__layout--15 admin-flex-row"><span>Format</span><span className="image-library__text--14">{preview.format}</span></div>
                <div className="image-library__layout--15 admin-flex-row"><span>Kích thước</span><span className="image-library__text--14">{preview.width}×{preview.height}</span></div>
                <div className="image-library__layout--15 admin-flex-row"><span>Dung lượng</span><span className="image-library__text--14">{formatBytes(preview.bytes)}</span></div>
                <div className="image-library__layout--15 admin-flex-row"><span>Ngày tạo</span><span className="image-library__text--14">{formatDate(preview.createdAt)}</span></div>
                <div className="image-library__layout--15 admin-flex-row"><span>Chủ sở hữu</span><span className="image-library__text--14">{preview.ownerId == null ? "Chưa có chủ" : "Của bạn"}</span></div>
              </div>
              <div className="image-library__panel--8 admin-bg-surface admin-accent-surface">
                <p className="image-library__text--15 admin-muted-text">URL ảnh</p>
                <p className="image-library__text--16 admin-muted-text">{preview.url}</p>
              </div>
              <div className="image-library__block--6">
                <Button onClick={() => copyUrl(preview.url)}
                  className="image-library__button--16 admin-flex-row admin-bg-surface admin-accent-surface">
                  <Copy className="image-library__copy--3" /> Copy URL
                </Button>
                <Button onClick={() => { handleDelete(preview); setPreview(null); }}
                  className="image-library__button--17 admin-flex-row admin-bg-surface admin-accent-surface">
                  <IconTrash className="image-library__icon-trash--3" /> Xóa ảnh
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
