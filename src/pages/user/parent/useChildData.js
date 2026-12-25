/* eslint-disable react-hooks/set-state-in-effect -- tải dữ liệu mỗi khi đổi con */
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Tải dữ liệu theo con đang chọn.
 * Sequence guard: đổi con nhanh thì response của con trước không được ghi
 * đè form/dữ liệu của con sau (tránh lưu nhầm giới hạn cho con khác).
 */
export function useChildData(childId, fetcher) {
  const [state, setState] = useState({ childId: null, data: null, loading: false, error: "" });
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    if (!childId) {
      setState({ childId: null, data: null, loading: false, error: "" });
      return;
    }
    setState((prev) => ({
      childId,
      data: prev.childId === childId ? prev.data : null,
      loading: true,
      error: "",
    }));
    try {
      const data = await fetcher(childId);
      if (seq !== seqRef.current) return;
      setState({ childId, data, loading: false, error: "" });
    } catch (e) {
      if (seq !== seqRef.current) return;
      setState({ childId, data: null, loading: false, error: e.message || "Không tải được dữ liệu." });
    }
    // fetcher là hàm ổn định từ parentApi, chỉ phụ thuộc childId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId]);

  useEffect(() => {
    load();
    return () => { seqRef.current += 1; };
  }, [load]);

  const current = state.childId === childId
    ? state
    : { childId, data: null, loading: !!childId, error: "" };
  return { data: current.data, loading: current.loading, error: current.error, reload: load };
}
