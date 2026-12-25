/* eslint-disable react-hooks/set-state-in-effect -- tải dữ liệu mỗi khi đổi con (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";

/** Tải dữ liệu theo con đang chọn; đổi con là tải lại, lỗi hiện riêng từng mục. */
export function useChildData(childId, fetcher) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!childId) { setData(null); return; }
    setLoading(true);
    setError("");
    try {
      setData(await fetcher(childId));
    } catch (e) {
      setError(e.message || "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
    // fetcher là hàm ổn định từ parentApi, chỉ phụ thuộc childId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load };
}
