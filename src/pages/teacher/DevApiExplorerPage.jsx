import { useEffect, useMemo, useState } from "react";
import { Button, ConfirmModal, Input, Select } from "../../components/ui";
import { apiFetch, apiRawRequest } from "../../services/api.js";

/**
 * Trang Dev API Explorer (chỉ admin): liệt kê toàn bộ API backend theo
 * nhóm (catalog quét từ mã nguồn đang chạy qua GET /api/dev/routes),
 * payload mẫu suy từ handler, gửi request thật bằng phiên đăng nhập
 * hiện tại như Postman tích hợp trong web. Token nằm ở cookie BFF,
 * không hiển thị/không copy ra ngoài. Request ghi/xoá phải xác nhận.
 */
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const PAGE_SIZE = 60;

function prettyJson(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

export default function DevApiExplorerPage({ user, showToast }) {
  const [catalog, setCatalog] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [group, setGroup] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState(null);
  const [pathInput, setPathInput] = useState("");
  const [bodyInput, setBodyInput] = useState("{}");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    apiFetch("/dev/routes", { _noCache: true })
      .then((data) => { if (alive) setCatalog(data); })
      .catch((e) => { if (alive) setLoadError(e?.message || "Không tải được catalog API"); });
    return () => { alive = false; };
  }, []);

  const routes = catalog?.routes || [];
  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return routes.filter((r) =>
      (!group || r.group === group) &&
      (!methodFilter || r.method === methodFilter) &&
      (!kw || `${r.method} ${r.path} ${r.source}`.toLowerCase().includes(kw)));
  }, [routes, keyword, group, methodFilter]);

  useEffect(() => { setVisible(PAGE_SIZE); }, [keyword, group, methodFilter]);

  const pick = (route) => {
    setSelected(route);
    const query = Object.entries(route.querySample || {})
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
    setPathInput(route.path + (query ? `?${query}` : ""));
    setBodyInput(JSON.stringify(route.bodySample || {}, null, 2));
    setResult(null);
  };

  const doSend = async () => {
    if (!selected || sending) return;
    let body;
    if (selected.method !== "GET") {
      try { body = bodyInput.trim() ? JSON.parse(bodyInput) : {}; }
      catch { showToast?.("Payload JSON chưa hợp lệ", "error"); return; }
    }
    const path = pathInput.trim();
    if (!path.startsWith("/api/")) { showToast?.("Đường dẫn phải bắt đầu bằng /api/", "error"); return; }
    setSending(true);
    setResult(null);
    try {
      const res = await apiRawRequest(path, { method: selected.method, body });
      setResult(res);
    } catch (e) {
      setResult({ status: 0, ok: false, ms: 0, text: `Lỗi mạng: ${e?.message || e}` });
    } finally {
      setSending(false);
      setConfirmOpen(false);
    }
  };

  const onSendClick = () => {
    if (!selected) return;
    // Ghi/xoá trên dữ liệu thật: xác nhận rõ trước khi gửi.
    if (selected.method === "GET") doSend();
    else setConfirmOpen(true);
  };

  const copyText = async (text, label) => {
    try { await navigator.clipboard.writeText(text); showToast?.(`Đã copy ${label}`); }
    catch { showToast?.("Không copy được", "error"); }
  };

  return (
    <div className="dev-api-explorer">
      <header>
        <h2>Dev · API Explorer</h2>
        <p>
          {catalog ? `${catalog.total} API · ${catalog.groups.length} nhóm` : "Đang tải catalog…"}
          {" "}· Gửi bằng phiên đăng nhập hiện tại của {user?.username || "admin"} (token ở cookie BFF, không hiện ra đây).
          Request POST/PUT/PATCH/DELETE ghi dữ liệu thật — sẽ hỏi xác nhận.
        </p>
      </header>

      {loadError && <p role="alert">Không tải được catalog: {loadError}</p>}

      <section aria-label="Bộ lọc API">
        <Input value={keyword} onChange={(v) => setKeyword(v?.target ? v.target.value : v)} placeholder="Tìm theo đường dẫn, vd: assignments, /api/users…" />
        <Select value={group} onChange={(v) => setGroup(v?.target ? v.target.value : v)}>
          <option value="">Tất cả nhóm</option>
          {(catalog?.groups || []).map((g) => <option key={g} value={g}>{g}</option>)}
        </Select>
        <Select value={methodFilter} onChange={(v) => setMethodFilter(v?.target ? v.target.value : v)}>
          <option value="">Mọi method</option>
          {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
        <span>{filtered.length} kết quả</span>
      </section>

      <div>
        <section aria-label="Danh sách API">
          {filtered.slice(0, visible).map((r) => (
            <button
              key={`${r.method} ${r.path}`}
              type="button"
              data-method={r.method}
              aria-pressed={selected?.method === r.method && selected?.path === r.path}
              onClick={() => pick(r)}
            >
              <strong>{r.method}</strong>
              <code>{r.path}</code>
              <small>{r.group}</small>
            </button>
          ))}
          {!filtered.length && catalog && <p>Không có API khớp bộ lọc.</p>}
          {visible < filtered.length && (
            <Button variant="ghost" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Hiện thêm ({filtered.length - visible} API nữa)
            </Button>
          )}
        </section>

        <section aria-label="Gửi request">
          {!selected && <p>Chọn một API bên trái để xem payload mẫu và gửi thử.</p>}
          {selected && (
            <>
              <h3><strong data-method={selected.method}>{selected.method}</strong> <code>{selected.path}</code></h3>
              <p>Nguồn: <code>{selected.source}</code>
                {selected.params.length > 0 && <> · Tham số đường dẫn: {selected.params.map((p) => `:${p}`).join(", ")} (thay bằng id thật)</>}
              </p>
              <label>
                Đường dẫn gửi đi
                <Input value={pathInput} onChange={(v) => setPathInput(v?.target ? v.target.value : v)} />
              </label>
              {selected.method !== "GET" && (
                <label>
                  Payload JSON (mẫu suy từ handler, sửa trước khi gửi)
                  <Input type="textarea" value={bodyInput} onChange={(v) => setBodyInput(v)} rows={12} spellCheck={false} />
                </label>
              )}
              {selected.method === "GET" && Object.keys(selected.querySample || {}).length > 0 && (
                <p>Query mẫu đã gắn vào đường dẫn: <code>{JSON.stringify(selected.querySample)}</code></p>
              )}
              <div>
                <Button variant="primary" onClick={onSendClick} disabled={sending}>
                  {sending ? "Đang gửi…" : `Gửi ${selected.method}`}
                </Button>
                <Button variant="ghost" onClick={() => copyText(`${selected.method} ${pathInput}`, "endpoint")}>Copy endpoint</Button>
                {selected.method !== "GET" && (
                  <Button variant="ghost" onClick={() => copyText(bodyInput, "payload")}>Copy payload</Button>
                )}
              </div>
              {result && (
                <div role="status">
                  <p>
                    <strong data-ok={result.ok ? "1" : "0"}>{result.status || "Lỗi mạng"}</strong>
                    {" "}· {result.ms} ms · {result.text.length} ký tự
                    <Button variant="ghost" onClick={() => copyText(prettyJson(result.text), "response")}>Copy response</Button>
                  </p>
                  <pre>{prettyJson(result.text).slice(0, 20000)}</pre>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title={`Gửi ${selected?.method || ""} lên dữ liệu thật?`}
        message={`${selected?.method || ""} ${pathInput} sẽ chạy bằng tài khoản admin hiện tại và có thể tạo/sửa/xoá dữ liệu thật. Kiểm tra payload trước khi gửi.`}
        confirmLabel={`Gửi ${selected?.method || ""}`}
        busy={sending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={doSend}
      />
    </div>
  );
}
