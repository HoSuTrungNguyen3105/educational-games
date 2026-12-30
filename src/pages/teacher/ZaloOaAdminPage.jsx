import { useCallback, useEffect, useState } from "react";
import { Button, Input, Loader } from "../../components/ui";
import { hubService } from "../../services/api.js";

// Cài Zalo OA (chỉ admin): hướng dẫn tạo OA/app, trạng thái env (không lộ
// secret), cấp quyền OAuth, tự refresh token, test gửi, template ZNS tuỳ chọn.
export default function ZaloOaAdminPage({ showToast }) {
  const [status, setStatus] = useState(null);
  const [templateId, setTemplateId] = useState("");
  const [zaloUserId, setZaloUserId] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    try { const s = await hubService.zaloStatus(); setStatus(s); setTemplateId(s.templateId || ""); }
    catch (e) { showToast?.(e.message || "Không tải được trạng thái Zalo OA", "error"); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);
  const run = async (key, fn, ok) => {
    setBusy(key);
    try { const r = await fn(); if (ok) showToast?.(ok, "success"); return r; }
    catch (e) { showToast?.(e.message || "Thao tác thất bại", "error"); return null; }
    finally { setBusy(""); }
  };
  if (!status) return <Loader />;
  const envRow = (name) => (
    <li key={name}><code>{name}</code>: {status.env[name] ? "✅ đã gắn" : "❌ chưa gắn"}</li>
  );
  return (
    <div className="zalo-oa-admin">
      <h1>Cài Zalo OA</h1>
      <p className="zalo-oa-admin__status">
        {status.configured
          ? `✅ Đã kết nối (token lưu ${status.tokenSource === "db" ? "mã hoá trong DB" : "từ env"}, tự refresh trước hết hạn${status.expiresAt ? `, hạn hiện tại ${new Date(status.expiresAt).toLocaleString("vi-VN")}` : ""}).`
          : "❌ Chưa kết nối — làm theo các bước dưới, EduPlay không giả lập gửi Zalo khi chưa cấu hình."}
        {status.lastError ? ` Lỗi gần nhất: ${status.lastError}` : ""}
      </p>

      <section className="zalo-oa-admin__card">
        <h2>Bước 1 — Tạo OA và ứng dụng</h2>
        <ol>
          <li>Tạo Official Account tại <a href="https://oa.zalo.me" target="_blank" rel="noreferrer">oa.zalo.me</a> và xác thực OA.</li>
          <li>Tạo ứng dụng tại <a href="https://developers.zalo.me" target="_blank" rel="noreferrer">developers.zalo.me</a>, liên kết ứng dụng với OA.</li>
          <li>Khai báo Callback URL trong ứng dụng đúng địa chỉ này: <code>{status.callbackUrl}</code></li>
          <li>Gắn biến môi trường trên Render (Environment), không dán secret vào chat/code:</li>
        </ol>
        <ul>{["ZALO_APP_ID", "ZALO_APP_SECRET", "ZALO_OA_ACCESS_TOKEN", "ZALO_OA_REFRESH_TOKEN", "ZALO_ZNS_TEMPLATE_ID"].map(envRow)}</ul>
        <p>Hai token env chỉ là hạt giống ban đầu (tuỳ chọn nếu cấp quyền ở bước 2). Access token hết hạn khoảng 25 giờ, hệ thống tự refresh và lưu token mới mã hoá trong DB.</p>
      </section>

      <section className="zalo-oa-admin__card">
        <h2>Bước 2 — Cấp quyền cho EduPlay</h2>
        <p>Đăng nhập bằng tài khoản quản trị OA rồi đồng ý cấp quyền. Xong Zalo chuyển về EduPlay và token được lưu mã hoá.</p>
        <div className="zalo-oa-admin__actions">
          <Button disabled={busy === "oauth"} onClick={async () => {
            const r = await run("oauth", () => hubService.zaloOauthUrl());
            if (r?.url) window.location.href = r.url;
          }}>Cấp quyền Zalo OA</Button>
          <Button variant="secondary" disabled={busy === "refresh"} onClick={async () => {
            const s = await run("refresh", () => hubService.zaloRefresh(), "Token còn hạn / đã refresh");
            if (s) setStatus(s);
          }}>Kiểm tra / refresh token ngay</Button>
        </div>
      </section>

      <section className="zalo-oa-admin__card">
        <h2>Bước 3 — Gửi thử</h2>
        <p>Tin tư vấn: người nhận phải quan tâm/nhắn OA trước, nhập <code>user_id</code> của họ trong OA. Hoặc gửi ZNS theo số điện thoại nếu đã có template được duyệt (có phí).</p>
        <div className="zalo-oa-admin__form">
          <label>user_id Zalo<Input value={zaloUserId} onChange={(e) => setZaloUserId(e.target.value)} placeholder="user_id đã quan tâm OA" /></label>
          <label>Số điện thoại (ZNS)<Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xx xxx xxx" /></label>
          <Button disabled={busy === "test"} onClick={() => run("test",
            () => hubService.zaloTest(zaloUserId ? { zaloUserId } : { phone }), "Đã gửi tin thử qua Zalo")}>
            Gửi tin thử</Button>
        </div>
      </section>

      <section className="zalo-oa-admin__card">
        <h2>Template ZNS (tuỳ chọn)</h2>
        <p>Muốn gửi theo SĐT cho phụ huynh chưa quan tâm OA thì tạo mẫu ZNS/ZBS, chờ Zalo duyệt, dán template_id vào đây (hoặc env <code>ZALO_ZNS_TEMPLATE_ID</code>).</p>
        <div className="zalo-oa-admin__form">
          <label>template_id<Input value={templateId} onChange={(e) => setTemplateId(e.target.value)} placeholder="template_id đã duyệt" /></label>
          <Button disabled={busy === "template"} onClick={async () => {
            const s = await run("template", () => hubService.zaloSaveTemplate(templateId), "Đã lưu template ZNS");
            if (s) setStatus(s);
          }}>Lưu template</Button>
        </div>
      </section>
    </div>
  );
}
