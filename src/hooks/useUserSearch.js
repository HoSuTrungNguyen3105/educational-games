import { useCallback, useEffect, useRef, useState } from "react";
import { userService } from "../services/api.js";

/**
 * Tìm người dùng theo tên/username qua thư mục tối thiểu
 * (GET /api/users/directory — chỉ id/username/name/role, không email).
 * Dùng chung cho phòng chờ coop (CoopRoomInvite) và panel mời trong game
 * (CoopInvitePanel): gõ >= 2 ký tự, debounce 300ms, bỏ kết quả cũ khi
 * query đổi nhanh.
 */
export function useUserSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef(null);
  const seqRef = useRef(0);

  const search = useCallback(async (q) => {
    const seq = ++seqRef.current;
    if (!q || q.trim().length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const list = await userService.searchDirectory(q.trim());
      if (seqRef.current === seq) setResults(Array.isArray(list) ? list : []);
    } catch {
      if (seqRef.current === seq) setResults([]);
    } finally {
      if (seqRef.current === seq) setSearching(false);
    }
  }, []);

  const onQueryChange = useCallback((val) => {
    setQuery(val);
    clearTimeout(timerRef.current);
    if (!val || val.trim().length < 2) {
      seqRef.current += 1;
      setResults([]);
      setSearching(false);
      return;
    }
    // Bật trạng thái đang tìm NGAY khi gõ (trước debounce) để panel không
    // hiện "Không tìm thấy" trong lúc chờ rồi mới ra danh sách.
    setSearching(true);
    timerRef.current = setTimeout(() => search(val), 300);
  }, [search]);

  const reset = useCallback(() => {
    clearTimeout(timerRef.current);
    seqRef.current += 1;
    setQuery("");
    setResults([]);
    setSearching(false);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { query, results, searching, onQueryChange, reset };
}

export const ROLE_LABELS = {
  student: "Học sinh",
  parent: "Phụ huynh",
  teacher: "Giáo viên",
  admin: "Quản trị",
};
