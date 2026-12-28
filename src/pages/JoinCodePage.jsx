import { useEffect, useState } from "react";
import { classAccessApi, PENDING_JOIN_CODE_KEY } from "../services/classAccessApi.js";
import { navigate } from "../lib/router.js";
import { CheckCircle2, GraduationCap, KeyRound, Loader2, Users } from "lucide-react";

// Trang mở ra khi quét mã QR lớp/phụ huynh (mục 9): #/join-code/<MÃ>.
// Chưa đăng nhập → chọn đúng cổng (học sinh/phụ huynh), mã được giữ trong
// sessionStorage để form đăng ký phụ huynh tự điền. Đã đăng nhập → xem
// trước mã thuộc lớp/học sinh nào rồi bấm xác nhận mới tiêu lượt dùng.

export default function JoinCodePage({ code, userAuth, onUserLogin, showToast }) {
  const user = userAuth?.user || null;
  const [peek, setPeek] = useState(null);
  const [peekError, setPeekError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    try {
      if (code) sessionStorage.setItem(PENDING_JOIN_CODE_KEY, code);
    } catch { /* storage không khả dụng */ }
  }, [code]);

  useEffect(() => {
    if (!user || !code) return undefined;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- xoá kết quả kiểm mã cũ trước khi peek bất đồng bộ
    setPeek(null);
    setPeekError("");
    classAccessApi.peek(code)
      .then((result) => { if (alive) setPeek(result); })
      .catch((e) => { if (alive) setPeekError(e.message || "Mã không dùng được"); });
    return () => { alive = false; };
  }, [user, code]);

  async function redeem() {
    setBusy(true);
    try {
      const result = await classAccessApi.redeem(code);
      setDone(result);
      try { sessionStorage.removeItem(PENDING_JOIN_CODE_KEY); } catch { /* bỏ qua */ }
      showToast?.(
        result.kind === "parent" ? "Đã liên kết với con" : `Đã vào lớp ${result.className}`,
        "success",
      );
    } catch (e) {
      setPeekError(e.message || "Dùng mã thất bại");
    } finally {
      setBusy(false);
    }
  }

  const wrongRole = peek && (
    (peek.kind === "class" && user?.role !== "student")
    || (peek.kind === "parent" && user?.role !== "parent")
  );

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-sm border border-ink/10 p-6 sm:p-8 text-center">
        <div className="mb-3 inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-50 text-teal">
          <KeyRound className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink mb-1">Mã QR EduPlay</h1>
        <p className="font-mono text-lg tracking-[0.2em] text-ink/70 mb-4">{code}</p>

        {done ? (
          <>
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
            <p className="text-ink font-semibold mb-1">
              {done.kind === "parent"
                ? `Đã liên kết với ${done.studentName}`
                : `Đã vào lớp ${done.className}`}
            </p>
            <p className="text-sm text-ink/60 mb-5">
              {done.kind === "parent"
                ? "Giờ bố/mẹ xem được báo cáo học tập của con trong khu phụ huynh."
                : "Giờ em đã thuộc lớp này, bài tập của lớp sẽ hiện trong tài khoản của em."}
            </p>
            <button
              type="button"
              onClick={() => navigate(done.kind === "parent" ? "/parent" : "/profile")}
              className="w-full px-4 py-3 rounded-xl bg-teal text-white font-semibold hover:bg-teal/90 transition"
            >
              {done.kind === "parent" ? "Vào khu phụ huynh" : "Về trang của em"}
            </button>
          </>
        ) : !user ? (
          <>
            <p className="text-sm text-ink/70 leading-relaxed mb-5">
              Đăng nhập đúng tài khoản để dùng mã này: học sinh dùng mã vào lớp,
              phụ huynh dùng mã liên kết với con. Chưa có tài khoản phụ huynh thì
              đăng ký ở cổng phụ huynh — mã đã được điền sẵn.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onUserLogin}
                className="w-full px-4 py-3 rounded-xl bg-teal text-white font-semibold hover:bg-teal/90 transition inline-flex items-center justify-center gap-2"
              >
                <GraduationCap className="w-5 h-5" /> Em là học sinh — đăng nhập
              </button>
              <button
                type="button"
                onClick={() => navigate("/parent/login")}
                className="w-full px-4 py-3 rounded-xl bg-paper2 text-ink font-semibold border-2 border-ink/15 hover:bg-ink/10 transition inline-flex items-center justify-center gap-2"
              >
                <Users className="w-5 h-5" /> Tôi là phụ huynh — đăng nhập / đăng ký
              </button>
            </div>
          </>
        ) : peekError ? (
          <>
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">
              {peekError}
            </p>
            <button
              type="button"
              onClick={() => navigate(user.role === "parent" ? "/parent" : "/")}
              className="w-full px-4 py-3 rounded-xl bg-paper2 text-ink font-semibold border-2 border-ink/15 hover:bg-ink/10 transition"
            >
              Quay về
            </button>
          </>
        ) : !peek ? (
          <p className="text-sm text-ink/50 py-4 inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Đang kiểm tra mã…
          </p>
        ) : wrongRole ? (
          <p className="text-sm text-ink/70 leading-relaxed">
            {peek.kind === "class"
              ? <>Mã này để <b>học sinh</b> vào lớp <b>{peek.className}</b>. Tài khoản hiện tại không phải học sinh — hãy đăng xuất và đăng nhập bằng tài khoản học sinh.</>
              : <>Mã này để <b>phụ huynh</b> liên kết với <b>{peek.studentName}</b>. Tài khoản hiện tại không phải phụ huynh — hãy đăng xuất và đăng nhập bằng tài khoản phụ huynh.</>}
          </p>
        ) : (
          <>
            <p className="text-sm text-ink/70 leading-relaxed mb-5">
              {peek.kind === "class"
                ? <>Mã vào lớp <b className="text-ink">{peek.className}</b>, còn {peek.remainingUses} lượt dùng, hết hạn {new Date(peek.expiresAt).toLocaleString("vi-VN", { hour12: false })}.</>
                : <>Mã liên kết phụ huynh với <b className="text-ink">{peek.studentName}</b>, còn {peek.remainingUses} lượt dùng, hết hạn {new Date(peek.expiresAt).toLocaleString("vi-VN", { hour12: false })}.</>}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={redeem}
              className="w-full px-4 py-3 rounded-xl bg-teal text-white font-semibold hover:bg-teal/90 transition disabled:opacity-50"
            >
              {busy
                ? "Đang xử lý…"
                : peek.kind === "class" ? `Vào lớp ${peek.className}` : `Liên kết với ${peek.studentName}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
