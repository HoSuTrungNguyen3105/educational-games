import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../buttons/Button.jsx";

/**
 * GridPager — cụm phân trang "x–y / tổng" + nút trước/sau, dùng chung cho
 * các trang quản lý. Nhận đầu ra của usePagedList (src/hooks/usePagedList.js)
 * hoặc các prop rời tương đương.
 */
export function GridPager({ from, to, total, canPrev, canNext, onPrev, onNext, page, totalPages }) {
  return (
    <span className="edu-pager">
      <span>{from}–{to} / {total}{page && totalPages ? ` · Trang ${page}/${totalPages}` : ""}</span>
      <Button type="button" className="edu-pager-btn" onClick={onPrev} disabled={!canPrev} title="Trang trước">
        <ChevronLeft />
      </Button>
      <Button type="button" className="edu-pager-btn" onClick={onNext} disabled={!canNext} title="Trang sau">
        <ChevronRight />
      </Button>
    </span>
  );
}
