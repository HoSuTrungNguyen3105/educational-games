import { useCallback, useEffect, useRef, useState } from "react";
import { imageService } from "../../services/api.js";
import { ConfirmModal, EmptyState, IconTrash, IconUpload, Loader, ManagementHeader, Modal, SearchInput, ViewToggle, useViewMode } from '../../components/ui';
import { Image, Copy, X, FolderOpen, RefreshCw } from "lucide-react";
import { useConfirm } from "../../hooks/useConfirm.js";
import RangePagination from "../../components/RangePagination.jsx";
import { rangeForPage, rangeTotal } from "../../lib/rangePagination.js";

// Số ảnh mỗi trang — bằng perPage mặc định của chính endpoint GET /images
// (đường page/perPage cũ) và khớp lưới 5 cột × 4 hàng.
const PER_PAGE = 20;

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
}

function formatDate(d) {
  try { return new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  catch { return d; }
}

// Hàng URL hiện ngay ngoài lưới/danh sách (Nguyên yêu cầu 2026-12-20):
// nhìn thấy URL ảnh để copy dán vào thumbnail game, không phải mở chi tiết.
// Hiển thị rút gọn bằng truncate, copy luôn nguyên URL đầy đủ.
function UrlRow({ url, onCopy, dark = false }) {
  if (!url) return null;
  return (
    <div className={`flex items-center gap-1.5 min-w-0 ${dark ? "text-white/85" : "text-ink/55"}`}
      onClick={e => e.stopPropagation()}>
      <span className="font-mono text-[10px] truncate flex-1 min-w-0" title={url}>{url}</span>
      <button onClick={() => onCopy(url)} title="Copy URL ảnh" aria-label="Copy URL ảnh"
        className={`shrink-0 w-6 h-6 rounded grid place-items-center transition ${dark ? "bg-white/20 hover:bg-white/40 text-white" : "bg-ink/5 hover:bg-ink/10 text-ink/60"}`}>
        <Copy className="w-3 h-3" />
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
  if (error && images.length === 0) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="space-y-4">
      <ManagementHeader title="Thư viện ảnh" subtitle="Tải lên và quản lý ảnh dùng trong trò chơi">
        <ViewToggle mode={viewMode} onChange={setViewMode} className="inline-flex" />
        <button onClick={() => fileInput.current?.click()} disabled={uploading}
          className="px-4 py-2 bg-ink text-paper rounded-xl text-sm font-semibold transition disabled:opacity-50 flex items-center gap-2">
          <IconUpload className="w-4 h-4" />
          {uploading ? "Đang upload..." : "Upload ảnh"}
        </button>
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={e => handleUpload(e.target.files)} />
        <input ref={multiInput} type="file" accept="image/*" multiple className="hidden" onChange={e => handleUpload(e.target.files)} />
        {isAdmin && (
          <button onClick={handleSync} disabled={syncing}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold transition disabled:opacity-50 flex items-center gap-2 hover:bg-blue-700">
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Đang đồng bộ..." : "Đồng bộ"}
          </button>
        )}
      </ManagementHeader>

      {syncMsg && (
        <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${syncMsg.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-700"}`}>
          <span className="flex-1">{syncMsg.text}</span>
          <button onClick={() => setSyncMsg(null)} className="shrink-0 opacity-60 hover:opacity-100 transition">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-3">
        <SearchInput value={searchQuery} onChange={setSearchQuery}
          onKeyDown={e => e.key === "Enter" && handleSearch()}
          placeholder="Tìm ảnh theo tag, folder..."
          className="flex-1" />
        <button onClick={handleSearch} disabled={searching}
          className="px-4 py-2.5 bg-ink/5 rounded-xl text-sm font-medium hover:bg-ink/10 transition disabled:opacity-50">
          {searching ? "Đang tìm..." : "Tìm kiếm"}
        </button>
        <div className="flex items-center gap-1 ml-2">
          <FolderOpen className="w-4 h-4 text-ink/40" />
          <input value={folder} onChange={e => handleFolderChange(e.target.value)}
            className="px-3 py-2 rounded-xl border border-ink/15 text-sm w-36 focus:border-blue-400 outline-none" placeholder="edu-game" />
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex items-center gap-3 px-4 py-2 bg-blue-50 rounded-xl border border-blue-200">
          <span className="text-sm text-blue-700 font-medium">Đã chọn {selected.length} ảnh</span>
          <button onClick={handleDeleteSelected}
            className="px-3 py-1 bg-red-500 text-white rounded-lg text-xs font-semibold hover:bg-red-600 transition flex items-center gap-1">
            <IconTrash className="w-3 h-3" /> Xóa
          </button>
          <button onClick={() => setSelected([])} className="text-xs text-blue-500 hover:text-blue-700 transition">Bỏ chọn</button>
        </div>
      )}

      {images.length === 0 ? (
        <EmptyState icon={<Image />} title="Chưa có ảnh nào" subtitle="Upload ảnh để bắt đầu sử dụng thư viện" />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {images.map(img => (
            <div key={img.publicId}
              className={`relative group rounded-xl border-2 overflow-hidden cursor-pointer transition
                ${selected.includes(img.publicId) ? "border-blue-500 ring-2 ring-blue-500/30" : "border-ink/10 hover:border-ink/25"}`}
              onClick={() => setPreview(img)}>
              <div className="aspect-square bg-ink/5 flex items-center justify-center overflow-hidden">
                <img src={img.url} alt={img.publicId} className="w-full h-full object-cover" loading="lazy" />
              </div>
              <div className="absolute top-2 left-2">
                <input type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  className="w-4 h-4 rounded accent-blue-500 cursor-pointer" />
              </div>
              {img.ownerId == null && (
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 text-[10px] font-semibold shadow">
                  Chưa có chủ
                </span>
              )}
              {/* URL hiện sẵn dưới ảnh (không cần hover/mở chi tiết) để copy
                  dán vào thumbnail game; nút xóa hiện khi hover như cũ. */}
              <div className="px-2 py-1.5 bg-ink/[0.03] border-t border-ink/10">
                <UrlRow url={img.url} onCopy={copyUrl} />
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[10px] text-ink/45">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</span>
                  <button onClick={e => { e.stopPropagation(); handleDelete(img); }} title="Xóa ảnh" aria-label="Xóa ảnh"
                    className="w-6 h-6 rounded bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition opacity-0 group-hover:opacity-100">
                    <IconTrash className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Mobile: mỗi ảnh một card ngang */}
          <div className="md:hidden space-y-2">
            {images.map(img => (
              <div key={img.publicId} className="bg-paper border border-ink/10 rounded-xl p-2.5 flex items-center gap-3 cursor-pointer"
                onClick={() => setPreview(img)}>
                <input type="checkbox" checked={selected.includes(img.publicId)}
                  onChange={e => { e.stopPropagation(); toggleSelect(img.publicId); }}
                  onClick={e => e.stopPropagation()}
                  className="w-4 h-4 rounded accent-blue-500 cursor-pointer shrink-0" />
                <img src={img.url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" loading="lazy" />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-xs text-ink truncate">{img.format} · {formatBytes(img.bytes)} · {img.width}×{img.height}</p>
                  <p className="font-mono text-[10px] text-ink/45 truncate">{img.publicId}</p>
                  <UrlRow url={img.url} onCopy={copyUrl} />
                  {img.ownerId == null && <p className="text-[10px] font-semibold text-amber-600">Chưa có chủ</p>}
                  <p className="text-[10px] text-ink/40">{formatDate(img.createdAt)}</p>
                </div>
                <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                  <button onClick={() => copyUrl(img.url)} className="w-8 h-8 grid place-items-center rounded-lg bg-ink/5 hover:bg-ink/10 text-ink/60 transition">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(img)} className="w-8 h-8 grid place-items-center rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition">
                    <IconTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: bảng danh sách */}
          <div className="hidden md:block rounded-xl border overflow-hidden" style={{ borderColor: "var(--line)" }}>
            <table className="w-full text-sm">
            <thead>
              <tr className="bg-ink/5 text-left text-ink/60 text-xs font-semibold">
                <th className="px-3 py-2 w-8">
                  <input type="checkbox" checked={selected.length === images.length && images.length > 0}
                    onChange={toggleSelectAll} className="accent-blue-500" />
                </th>
                <th className="px-3 py-2">Ảnh</th>
                <th className="px-3 py-2">File</th>
                <th className="px-3 py-2">Kích thước</th>
                <th className="px-3 py-2">Public ID</th>
                <th className="px-3 py-2">URL ảnh</th>
                <th className="px-3 py-2">Ngày tạo</th>
                <th className="px-3 py-2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {images.map(img => (
                <tr key={img.publicId} className="border-t hover:bg-ink/[0.02] transition cursor-pointer"
                  onClick={() => setPreview(img)}>
                  <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.includes(img.publicId)}
                      onChange={() => toggleSelect(img.publicId)} className="accent-blue-500" />
                  </td>
                  <td className="px-3 py-2">
                    <img src={img.url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{img.format} · {formatBytes(img.bytes)}</td>
                  <td className="px-3 py-2 text-ink/60">{img.width}×{img.height}</td>
                  <td className="px-3 py-2 font-mono text-[10px] text-ink/50 max-w-[200px] truncate">
                    {img.publicId}
                    {img.ownerId == null && <span className="block font-sans font-semibold text-amber-600">Chưa có chủ</span>}
                  </td>
                  <td className="px-3 py-2 max-w-[260px]"><UrlRow url={img.url} onCopy={copyUrl} /></td>
                  <td className="px-3 py-2 text-ink/50 text-xs">{formatDate(img.createdAt)}</td>
                  <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <button onClick={() => copyUrl(img.url)} className="px-2 py-1 text-xs rounded bg-ink/5 hover:bg-ink/10 text-ink/60 transition">
                        <Copy className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleDelete(img)} className="px-2 py-1 text-xs rounded bg-red-50 hover:bg-red-100 text-red-500 transition">
                        <IconTrash className="w-3 h-3" />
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
        <div className="flex items-center gap-3 px-4 py-2 bg-ink/5 rounded-xl border border-ink/10 text-sm text-ink/60">
          <span className="flex-1">Đang xem {images.length} kết quả tìm kiếm (tìm kiếm không phân trang).</span>
          <button onClick={() => { setSearchQuery(""); setSearchMode(false); setPage(1); }}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition">Quay lại danh sách</button>
        </div>
      ) : images.length > 0 ? (
        <div className="flex items-center justify-end gap-3 pt-1">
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
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 flex items-center justify-center bg-ink/5 rounded-xl overflow-hidden min-h-[300px]">
              <img src={preview.url} alt={preview.publicId} className="max-w-full max-h-[70vh] object-contain" />
            </div>
            <div className="w-full md:w-64 space-y-3">
              <h3 className="font-display text-sm text-ink break-all">{preview.publicId}</h3>
              <div className="space-y-2 text-xs text-ink/60">
                <div className="flex justify-between"><span>Format</span><span className="font-mono">{preview.format}</span></div>
                <div className="flex justify-between"><span>Kích thước</span><span className="font-mono">{preview.width}×{preview.height}</span></div>
                <div className="flex justify-between"><span>Dung lượng</span><span className="font-mono">{formatBytes(preview.bytes)}</span></div>
                <div className="flex justify-between"><span>Ngày tạo</span><span className="font-mono">{formatDate(preview.createdAt)}</span></div>
                <div className="flex justify-between"><span>Chủ sở hữu</span><span className="font-mono">{preview.ownerId == null ? "Chưa có chủ" : "Của bạn"}</span></div>
              </div>
              <div className="rounded-xl bg-ink/[0.04] border border-ink/10 px-2.5 py-2">
                <p className="text-[10px] font-semibold text-ink/45 mb-1">URL ảnh</p>
                <p className="font-mono text-[11px] text-ink/70 break-all select-all">{preview.url}</p>
              </div>
              <div className="pt-2 space-y-2">
                <button onClick={() => copyUrl(preview.url)}
                  className="w-full px-3 py-2 bg-ink/5 rounded-xl text-sm font-medium hover:bg-ink/10 transition flex items-center justify-center gap-2">
                  <Copy className="w-4 h-4" /> Copy URL
                </button>
                <button onClick={() => { handleDelete(preview); setPreview(null); }}
                  className="w-full px-3 py-2 bg-red-50 text-red-500 rounded-xl text-sm font-medium hover:bg-red-100 transition flex items-center justify-center gap-2">
                  <IconTrash className="w-4 h-4" /> Xóa ảnh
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
