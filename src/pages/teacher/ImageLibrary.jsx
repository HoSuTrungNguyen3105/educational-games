import { useCallback, useEffect, useRef, useState } from "react";
import { imageService } from "../../services/api.js";
import { ConfirmModal, EmptyState, IconTrash, IconUpload, Loader, ManagementHeader, Modal, SearchInput, ViewToggle, useViewMode } from '../../components/ui';
import { Image, Copy, X, FolderOpen, RefreshCw } from "lucide-react";
import { useConfirm } from "../../hooks/useConfirm.js";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage, rangeTotal } from "../../lib/rangePagination.js";
import { formatDateVN } from "../../lib/formatVi.js";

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
    <div className={`edu-flex edu-items-center edu-gap-1-5 edu-min-w-0-179d12 ${dark ? "edu-text-white-85" : "edu-text-ink-55"}`}
      onClick={e => e.stopPropagation()}>
      <span className="edu-font-mono edu-text-10px edu-truncate edu-flex-1 edu-min-w-0-179d12" title={url}>{url}</span>
      <button onClick={() => onCopy(url)} title="Copy URL ảnh" aria-label="Copy URL ảnh"
        className={`edu-shrink-0 edu-w-6 edu-h-6 edu-rounded edu-grid edu-place-items-center edu-transition ${dark ? "edu-bg-white-20 edu-hover-bg-white-40 edu-text-white" : "edu-bg-ink-5 edu-hover-bg-ink-10 edu-text-ink-60"}`}>
        <Copy className="edu-w-3 edu-h-3" />
      </button>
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
  if (error && images.length === 0) return <div className="edu-p-8 edu-text-center edu-text-red-500">{error}</div>;

  return (
    <div className="edu-space-y-4">
      <ManagementHeader title="Thư viện ảnh" subtitle="Tải lên và quản lý ảnh dùng trong trò chơi">
        <ViewToggle mode={viewMode} onChange={setViewMode} className="edu-inline-flex" />
        <button onClick={() => fileInput.current?.click()} disabled={uploading}
          className="edu-px-4 edu-py-2 edu-bg-ink edu-text-paper edu-rounded-xl edu-text-sm edu-font-semibold edu-transition edu-disabled-opacity-50 edu-flex edu-items-center edu-gap-2">
          <IconUpload className="edu-w-4 edu-h-4" />
          {uploading ? "Đang tải lên..." : "Tải ảnh lên"}
        </button>
        <input ref={fileInput} type="file" accept="image/*" className="edu-hidden" onChange={e => handleUpload(e.target.files)} />
        <input ref={multiInput} type="file" accept="image/*" multiple className="edu-hidden" onChange={e => handleUpload(e.target.files)} />
        {isAdmin && (
          <button onClick={handleSync} disabled={syncing}
            className="edu-px-4 edu-py-2 edu-bg-blue-600 edu-text-white edu-rounded-xl edu-text-sm edu-font-semibold edu-transition edu-disabled-opacity-50 edu-flex edu-items-center edu-gap-2 edu-hover-bg-blue-700">
            <RefreshCw className={`edu-w-4 edu-h-4 ${syncing ? "edu-animate-spin" : ""}`} />
            {syncing ? "Đang đồng bộ..." : "Đồng bộ"}
          </button>
        )}
      </ManagementHeader>

      {syncMsg && (
        <div className={`edu-flex edu-items-start edu-gap-3 edu-px-4 edu-py-3 edu-rounded-xl edu-border edu-text-sm ${syncMsg.type === "success" ? "edu-bg-green-50 edu-border-green-200 edu-text-green-800" : "edu-bg-red-50 edu-border-red-200 edu-text-red-700"}`}>
          <span className="edu-flex-1">{syncMsg.text}</span>
          <button onClick={() => setSyncMsg(null)} className="edu-shrink-0 edu-opacity-60 edu-hover-opacity-100 edu-transition">
            <X className="edu-w-4 edu-h-4" />
          </button>
        </div>
      )}

      <div className="edu-flex edu-items-center edu-gap-3">
        <SearchInput value={searchQuery} onChange={setSearchQuery}
          onKeyDown={e => e.key === "Enter" && handleSearch()}
          placeholder="Tìm ảnh theo tag, folder..."
          className="edu-flex-1" />
        <button onClick={handleSearch} disabled={searching}
          className="edu-px-4 edu-py-2-5 edu-bg-ink-5 edu-rounded-xl edu-text-sm edu-font-medium edu-hover-bg-ink-10 edu-transition edu-disabled-opacity-50">
          {searching ? "Đang tìm..." : "Tìm kiếm"}
        </button>
        <div className="edu-flex edu-items-center edu-gap-1 edu-ml-2">
          <FolderOpen className="edu-w-4 edu-h-4 edu-text-ink-40" />
          <input value={folder} onChange={e => handleFolderChange(e.target.value)}
            className="edu-px-3 edu-py-2 edu-rounded-xl edu-border edu-border-ink-15 edu-text-sm edu-w-36 edu-focus-border-blue-400 edu-outline-none" placeholder="edu-game" />
        </div>
      </div>

      {selected.length > 0 && (
        <div className="edu-flex edu-items-center edu-gap-3 edu-px-4 edu-py-2 edu-bg-blue-50 edu-rounded-xl edu-border edu-border-blue-200">
          <span className="edu-text-sm edu-text-blue-700 edu-font-medium">Đã chọn {selected.length} ảnh</span>
          <button onClick={handleDeleteSelected}
            className="edu-px-3 edu-py-1 edu-bg-red-500 edu-text-white edu-rounded-lg edu-text-xs edu-font-semibold edu-hover-bg-red-600 edu-transition edu-flex edu-items-center edu-gap-1">
            <IconTrash className="edu-w-3 edu-h-3" /> Xóa
          </button>
          <button onClick={() => setSelected([])} className="edu-text-xs edu-text-blue-500 edu-hover-text-blue-700 edu-transition">Bỏ chọn</button>
        </div>
      )}

      {images.length === 0 ? (
        <EmptyState icon={<Image />} title="Chưa có ảnh nào" subtitle="Tải ảnh lên để bắt đầu sử dụng thư viện" />
      ) : viewMode === "grid" ? (
        <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-3 edu-md-grid-cols-4 edu-lg-grid-cols-5 edu-gap-3">
          {images.map(img => (
            <div key={img.publicId}
              className={`edu-relative edu-group edu-rounded-xl edu-border-2 edu-overflow-hidden edu-cursor-pointer edu-transition
                ${selected.includes(img.publicId) ? "edu-border-blue-500 edu-ring-2 edu-ring-blue-500-30" : "edu-border-ink-10 edu-hover-border-ink-25"}`}
              onClick={() => setPreview(img)}>
              <div className="edu-aspect-square edu-bg-ink-5 edu-flex edu-items-center edu-justify-center edu-overflow-hidden">
                <img src={img.url} alt={img.publicId} className="edu-w-full edu-h-full edu-object-cover" loading="lazy" />
              </div>
              <div className="edu-absolute edu-top-2 edu-left-2">
                <input type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  className="edu-w-4 edu-h-4 edu-rounded edu-accent-blue-500 edu-cursor-pointer" />
              </div>
              {img.ownerId == null && (
                <span className="edu-absolute edu-top-2 edu-right-2 edu-px-1-5 edu-py-0-5 edu-rounded-md edu-bg-amber-400 edu-text-amber-950 edu-text-10px edu-font-semibold edu-shadow">
                  Chưa có chủ
                </span>
              )}
              {/* URL hiện sẵn dưới ảnh (không cần hover/mở chi tiết) để copy
                  dán vào thumbnail game; nút xóa hiện khi hover như cũ. */}
              <div className="edu-px-2 edu-py-1-5 edu-bg-ink-0-03 edu-border-t edu-border-ink-10">
                <UrlRow url={img.url} onCopy={copyUrl} />
                <div className="edu-flex edu-items-center edu-justify-between edu-mt-0-5-f8e47d">
                  <span className="edu-text-10px edu-text-ink-45">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</span>
                  <button onClick={e => { e.stopPropagation(); handleDelete(img); }} title="Xóa ảnh" aria-label="Xóa ảnh"
                    className="edu-w-6 edu-h-6 edu-rounded edu-bg-red-50 edu-hover-bg-red-100 edu-flex edu-items-center edu-justify-center edu-text-red-500 edu-transition edu-opacity-0 edu-group-hover-opacity-100">
                    <IconTrash className="edu-w-3 edu-h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Mobile: mỗi ảnh một card ngang */}
          <div className="edu-md-hidden edu-space-y-2">
            {images.map(img => (
              <div key={img.publicId} className="edu-bg-paper edu-border edu-border-ink-10 edu-rounded-xl edu-p-2-5 edu-flex edu-items-center edu-gap-3 edu-cursor-pointer"
                onClick={() => setPreview(img)}>
                <input type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  onClick={e => e.stopPropagation()}
                  className="edu-w-4 edu-h-4 edu-rounded edu-accent-blue-500 edu-cursor-pointer edu-shrink-0" />
                <img src={img.url} alt="" className="edu-w-12 edu-h-12 edu-rounded-lg edu-object-cover edu-shrink-0" loading="lazy" />
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-font-mono edu-text-xs edu-text-ink edu-truncate">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</p>
                  <p className="edu-font-mono edu-text-10px edu-text-ink-45 edu-truncate">{img.publicId}</p>
                  <UrlRow url={img.url} onCopy={copyUrl} />
                  {img.ownerId == null && <p className="edu-text-10px edu-font-semibold edu-text-amber-600">Chưa có chủ</p>}
                  <p className="edu-text-10px edu-text-ink-40">{formatDate(img.createdAt)}</p>
                </div>
                <div className="edu-flex edu-gap-1 edu-shrink-0" onClick={e => e.stopPropagation()}>
                  <button onClick={() => copyUrl(img.url)} className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-bg-ink-5 edu-hover-bg-ink-10 edu-text-ink-60 edu-transition">
                    <Copy className="edu-w-3-5 edu-h-3-5" />
                  </button>
                  <button onClick={() => handleDelete(img)} className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-bg-red-50 edu-hover-bg-red-100 edu-text-red-500 edu-transition">
                    <IconTrash className="edu-w-3-5 edu-h-3-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: bảng danh sách */}
          <div className="edu-hidden edu-md-block edu-rounded-xl edu-border edu-overflow-hidden" style={{ borderColor: "var(--line)" }}>
            <table className="edu-w-full edu-text-sm">
            <thead>
              <tr className="edu-bg-ink-5 edu-text-left edu-text-ink-60 edu-text-xs edu-font-semibold">
                <th className="edu-px-3 edu-py-2 edu-w-8">
                  <input type="checkbox" checked={selected.length === images.length && images.length > 0}
                    onChange={toggleSelectAll} className="edu-accent-blue-500" />
                </th>
                <th className="edu-px-3 edu-py-2">Ảnh</th>
                <th className="edu-px-3 edu-py-2">File</th>
                <th className="edu-px-3 edu-py-2">Kích thước</th>
                <th className="edu-px-3 edu-py-2">Public ID</th>
                <th className="edu-px-3 edu-py-2">URL ảnh</th>
                <th className="edu-px-3 edu-py-2">Ngày tạo</th>
                <th className="edu-px-3 edu-py-2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {images.map(img => (
                <tr key={img.publicId} className="edu-border-t edu-hover-bg-ink-0-02 edu-transition edu-cursor-pointer"
                  onClick={() => setPreview(img)}>
                  <td className="edu-px-3 edu-py-2" onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.includes(img.publicId)}
                      onChange={() => toggleSelect(img.publicId)} className="edu-accent-blue-500" />
                  </td>
                  <td className="edu-px-3 edu-py-2">
                    <img src={img.url} alt="" className="edu-w-10 edu-h-10 edu-rounded-lg edu-object-cover" />
                  </td>
                  <td className="edu-px-3 edu-py-2 edu-font-mono edu-text-xs">{img.format} · {formatBytes(img.bytes)}</td>
                  <td className="edu-px-3 edu-py-2 edu-text-ink-60">{img.width}×{img.height}</td>
                  <td className="edu-px-3 edu-py-2 edu-font-mono edu-text-10px edu-text-ink-50 edu-max-w-200px edu-truncate">
                    {img.publicId}
                    {img.ownerId == null && <span className="edu-block edu-font-sans edu-font-semibold edu-text-amber-600">Chưa có chủ</span>}
                  </td>
                  <td className="edu-px-3 edu-py-2 edu-max-w-260px"><UrlRow url={img.url} onCopy={copyUrl} /></td>
                  <td className="edu-px-3 edu-py-2 edu-text-ink-50 edu-text-xs">{formatDate(img.createdAt)}</td>
                  <td className="edu-px-3 edu-py-2" onClick={e => e.stopPropagation()}>
                    <div className="edu-flex edu-gap-1">
                      <button onClick={() => copyUrl(img.url)} className="edu-px-2 edu-py-1 edu-text-xs edu-rounded edu-bg-ink-5 edu-hover-bg-ink-10 edu-text-ink-60 edu-transition">
                        <Copy className="edu-w-3 edu-h-3" />
                      </button>
                      <button onClick={() => handleDelete(img)} className="edu-px-2 edu-py-1 edu-text-xs edu-rounded edu-bg-red-50 edu-hover-bg-red-100 edu-text-red-500 edu-transition">
                        <IconTrash className="edu-w-3 edu-h-3" />
                      </button>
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
        <div className="edu-flex edu-items-center edu-gap-3 edu-px-4 edu-py-2 edu-bg-ink-5 edu-rounded-xl edu-border edu-border-ink-10 edu-text-sm edu-text-ink-60">
          <span className="edu-flex-1">Đang xem {images.length} kết quả tìm kiếm (tìm kiếm không phân trang).</span>
          <button onClick={() => { setSearchQuery(""); setSearchMode(false); setPage(1); }}
            className="edu-text-xs edu-font-semibold edu-text-blue-600 edu-hover-text-blue-800 edu-transition">Quay lại danh sách</button>
        </div>
      ) : images.length > 0 ? (
        <div className="edu-flex edu-items-center edu-justify-end edu-gap-3 edu-pt-1">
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
          <div className="edu-flex edu-flex-col edu-md-flex-row edu-gap-4">
            <div className="edu-flex-1 edu-flex edu-items-center edu-justify-center edu-bg-ink-5 edu-rounded-xl edu-overflow-hidden edu-min-h-300px">
              <img src={preview.url} alt={preview.publicId} className="edu-max-w-full edu-max-h-70vh edu-object-contain" />
            </div>
            <div className="edu-w-full edu-md-w-64 edu-space-y-3">
              <h3 className="edu-font-display edu-text-sm edu-text-ink edu-break-all">{preview.publicId}</h3>
              <div className="edu-space-y-2 edu-text-xs edu-text-ink-60">
                <div className="edu-flex edu-justify-between"><span>Format</span><span className="edu-font-mono">{preview.format}</span></div>
                <div className="edu-flex edu-justify-between"><span>Kích thước</span><span className="edu-font-mono">{preview.width}×{preview.height}</span></div>
                <div className="edu-flex edu-justify-between"><span>Dung lượng</span><span className="edu-font-mono">{formatBytes(preview.bytes)}</span></div>
                <div className="edu-flex edu-justify-between"><span>Ngày tạo</span><span className="edu-font-mono">{formatDate(preview.createdAt)}</span></div>
                <div className="edu-flex edu-justify-between"><span>Chủ sở hữu</span><span className="edu-font-mono">{preview.ownerId == null ? "Chưa có chủ" : "Của bạn"}</span></div>
              </div>
              <div className="edu-rounded-xl edu-bg-ink-0-04 edu-border edu-border-ink-10 edu-px-2-5 edu-py-2">
                <p className="edu-text-10px edu-font-semibold edu-text-ink-45 edu-mb-1">URL ảnh</p>
                <p className="edu-font-mono edu-text-11px edu-text-ink-70 edu-break-all edu-select-all">{preview.url}</p>
              </div>
              <div className="edu-pt-2 edu-space-y-2">
                <button onClick={() => copyUrl(preview.url)}
                  className="edu-w-full edu-px-3 edu-py-2 edu-bg-ink-5 edu-rounded-xl edu-text-sm edu-font-medium edu-hover-bg-ink-10 edu-transition edu-flex edu-items-center edu-justify-center edu-gap-2">
                  <Copy className="edu-w-4 edu-h-4" /> Copy URL
                </button>
                <button onClick={() => { handleDelete(preview); setPreview(null); }}
                  className="edu-w-full edu-px-3 edu-py-2 edu-bg-red-50 edu-text-red-500 edu-rounded-xl edu-text-sm edu-font-medium edu-hover-bg-red-100 edu-transition edu-flex edu-items-center edu-justify-center edu-gap-2">
                  <IconTrash className="edu-w-4 edu-h-4" /> Xóa ảnh
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
