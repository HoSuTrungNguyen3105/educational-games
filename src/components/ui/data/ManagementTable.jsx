import { Plus } from "lucide-react";
import { ErrorState } from "../feedback/ErrorState.jsx";
import { Loader } from "../feedback/Loader.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";
import { SearchInput } from "../forms/SearchInput.jsx";
import { useViewMode, ViewToggle, cardGridClass, tableWrapClass } from "./ViewToggle.jsx";
import { GridPager } from "./GridPager.jsx";
import RangePagination from "../../RangePagination.jsx";
import { usePagedList } from "../../../hooks/usePagedList.js";

import { Button } from "../buttons/Button.jsx";
import { Input } from "../forms/Input.jsx";
/**
 * ManagementTable — khung danh sách quản lý dùng chung (bảng + thẻ).
 *
 * Ngoài hành vi gốc (renderRow/renderCard + ViewToggle), hỗ trợ thêm bộ kit
 * lưới chuẩn dashboard — tất cả đều tùy chọn, không truyền thì như cũ:
 * - `search`: { value, onChange, placeholder } → ô tìm kiếm trong header;
 *   trang tự lọc `data` theo search trước khi truyền vào.
 * - `pageSize`: số mục mỗi trang → tự phân trang (áp cho cả lưới lẫn bảng)
 *   và hiện cụm "x–y / tổng" ở header. renderRow/renderCard/renderGridCard
 *   nhận (item, chỉSốToànCục) để STT/"Thứ tự" chạy liên tục qua các trang.
 * - `renderGridCard(item, idx)`: thẻ theo anatomy GridCard — khi có, chế độ
 *   "Lưới" dùng lưới chuẩn `.edu-management-grid` (grid là mặc định qua useViewMode),
 *   chế độ còn lại hiện bảng; nút Thêm đổi sang nút xanh lá kiểu dashboard.
 * - `extraActions`: ReactNode tuỳ chọn hiện trong hàng nút của header (trước
 *   Import/Thêm) — cho trang gắn thêm hành động riêng, vd "Tạo bằng AI".
 * - `serverPager`: { fromRecord, toRecord, totalItems, onRangeChange,
 *   onPrevPage, onNextPage, disabled } — chế độ PHÂN TRANG PHÍA SERVER
 *   (mẫu trang /dashboard/permissions): `data` truyền vào đã là đúng một
 *   đoạn do server cắt theo ?from=&to=, bảng KHÔNG cắt trang ở client nữa
 *   mà hiện cụm RangePagination dùng chung (có ô nhập khoảng) thay cho
 *   GridPager. Không truyền → hành vi phân trang client như cũ, nguyên vẹn
 *   cho mọi trang đang dùng component này.
 * - `loading` + `loadingLabel`: đang nạp lại (đổi bộ lọc/tìm kiếm/trang)
 *   → ẩn hẳn danh sách cũ, hiện Loader + aria-busy; ô tìm kiếm vẫn gõ
 *   được, phân trang bị khoá. Không truyền → hành vi cũ.
 */
export function ManagementTable({ title, count, data, error, onRetry, emptyLabel, headers, renderRow, renderCard, renderGridCard, viewKey, onRemoveAll, removeAllLabel, onCreate, createLabel, addLabel, onImport, importLabel, search, pageSize, extraActions, serverPager, loading = false, loadingLabel = "Đang tải..." }) {
  const [mode, setMode] = useViewMode(viewKey || title || "admin-table");
  const gridMode = typeof renderGridCard === "function";
  const hasCards = gridMode || typeof renderCard === "function";
  const pager = usePagedList(data ?? [], serverPager ? 0 : (gridMode || pageSize ? (pageSize ?? 12) : 0), search?.value);

  const pageItems = serverPager ? (data ?? []) : pager.pageItems;
  const startIndex = serverPager ? Math.max(0, (serverPager.fromRecord || 1) - 1) : pager.startIndex;

  const handleSearch = search ? (v) => { search.onChange(v); pager.reset(); } : null;

  return (
    <div>
      <div className="edu-list-head">
        <h2 className="edu-list-title">{title}{count !== undefined ? ` (${count})` : ""}</h2>
        <div className="data-management-table__layout admin-flex-row edu-list-tools">
          {search && (
            <Input variant="search"
              value={search.value}
              onChange={handleSearch}
              placeholder={search.placeholder || "Tìm kiếm"}
              className="data-management-table__search-input"
            />
          )}
          {hasCards && <ViewToggle mode={mode} onChange={setMode} />}
          {extraActions}
          {onRemoveAll && <Button onClick={onRemoveAll} className="data-management-table__button">{removeAllLabel || "Xóa tất cả"}</Button>}
          {onImport && <Button variant="ghost" onClick={onImport}>{importLabel || "Import"}</Button>}
          {onCreate && (gridMode ? (
            <Button type="button" className="edu-add-btn" onClick={onCreate}>
              <Plus />
              <span>{addLabel || createLabel || "Thêm"}</span>
            </Button>
          ) : (
            <Button variant="primary" onClick={onCreate}>{createLabel || "+ Thêm mới"}</Button>
          ))}
          {serverPager && data != null && (
            <RangePagination
              fromRecord={serverPager.fromRecord}
              toRecord={serverPager.toRecord}
              totalItems={serverPager.totalItems}
              onRangeChange={serverPager.onRangeChange}
              onPrevPage={serverPager.onPrevPage}
              onNextPage={serverPager.onNextPage}
              page={serverPager.page}
              totalPages={serverPager.totalPages}
              hasPrev={serverPager.hasPrev}
              hasNext={serverPager.hasNext}
              disabled={serverPager.disabled || loading}
            />
          )}
          {!serverPager && (gridMode || pageSize) && data && data.length > 0 && (
            <GridPager
              from={pager.from} to={pager.to} total={pager.total}
              canPrev={pager.canPrev} canNext={pager.canNext}
              onPrev={pager.prev} onNext={pager.next}
              page={pager.page} totalPages={pager.pageCount}
            />
          )}
        </div>
      </div>
      {loading && (
        <div aria-busy="true" aria-live="polite">
          <Loader label={loadingLabel} />
        </div>
      )}
      {!loading && error && !data && <ErrorState subtitle={error} onRetry={onRetry} />}
      {!loading && !error && !data && <Loader label={loadingLabel} />}
      {!loading && !error && data && data.length === 0 && (
        <div className="note-card edu-empty">
          {emptyLabel || "Chưa có dữ liệu."}
        </div>
      )}
      {!loading && !error && data && data.length > 0 && (
        gridMode ? (
          mode === "grid" ? (
            <div className="edu-management-grid">
              {pageItems.map((item, i) => renderGridCard(item, startIndex + i))}
            </div>
          ) : (
            <div className="edu-table-wrap">
              <table>
                <thead>
                  <tr>
                    {headers.map((h, i) => <th key={i}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>{pageItems.map((item, i) => renderRow(item, startIndex + i))}</tbody>
              </table>
            </div>
          )
        ) : (
          <>
            {hasCards && (
              <div className={cardGridClass(mode)}>
                {pageItems.map((item, i) => (
                  <div key={item?.id ?? item?._id ?? (startIndex + i)} className="edu-row-card">
                    {renderCard(item, startIndex + i)}
                  </div>
                ))}
              </div>
            )}
            <div className={`${hasCards ? tableWrapClass(mode) : "edu-table-wrap"}`}>
              <table>
                <thead>
                  <tr>
                    {headers.map((h, i) => <th key={i}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>{pageItems.map((item, i) => renderRow(item, startIndex + i))}</tbody>
              </table>
            </div>
          </>
        )
      )}
    </div>
  );
}
