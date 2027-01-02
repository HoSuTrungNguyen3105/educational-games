import { useEffect, useMemo, useState } from "react";
import { Button, ConfirmModal, Input, Select } from "../../components/ui";
import { apiFetch, apiRawRequest } from "../../services/api.js";

/**
 * Trang Dev API Explorer (chỉ admin): liệt kê toàn bộ API backend theo
 * nhóm (catalog quét từ mã nguồn đang chạy qua GET /api/dev/routes),
 * payload mẫu suy từ handler, gửi request thật bằng phiên đăng nhập
 * hiện tại như Postman tích hợp trong web. Token nằm ở cookie BFF,
 * không hiển thị/không copy ra ngoài. Request ghi/xoá phải xác nhận.
 *
 * Bố cục chia section rõ ràng, mỗi loại một màu nhận biết:
 * header thống kê (tổng/nhóm/GET/ghi) → bộ lọc (chip method có màu)
 * → catalog chia theo nhóm API (mỗi nhóm một màu) → panel request
 * chia 3 bước Endpoint / Payload / Response, viền theo màu method.
 */
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const PAGE_SIZE = 60;
// 8 màu xoay vòng cho các nhóm API, gán theo thứ tự nhóm trong catalog.
const GROUP_TONES = 8;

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
  const methodCounts = useMemo(() => {
    const counts = Object.fromEntries(METHODS.map((m) => [m, 0]));
    for (const r of routes) if (r.method in counts) counts[r.method] += 1;
    return counts;
  }, [routes]);
  const writeCount = routes.length - (methodCounts.GET || 0);
  // Màu cố định cho từng nhóm theo vị trí trong catalog (không đổi khi lọc).
  const groupTone = useMemo(() => {
    const map = new Map();
    (catalog?.groups || []).forEach((g, i) => map.set(g, i % GROUP_TONES));
    return map;
  }, [catalog]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return routes.filter((r) =>
      (!group || r.group === group) &&
      (!methodFilter || r.method === methodFilter) &&
      (!kw || `${r.method} ${r.path} ${r.source}`.toLowerCase().includes(kw)));
  }, [routes, keyword, group, methodFilter]);

  // Catalog hiển thị chia section theo nhóm, giữ thứ tự nhóm của catalog.
  const visibleGroups = useMemo(() => {
    const byGroup = new Map();
    for (const r of filtered.slice(0, visible)) {
      if (!byGroup.has(r.group)) byGroup.set(r.group, []);
      byGroup.get(r.group).push(r);
    }
    return [...byGroup.entries()].map(([name, items]) => ({ name, items }));
  }, [filtered, visible]);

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
        <div>
          <h2>Dev · API Explorer</h2>
          <p>
            Gửi bằng phiên đăng nhập hiện tại của {user?.username || "admin"} (token ở cookie BFF, không hiện ra đây).
            Request POST/PUT/PATCH/DELETE ghi dữ liệu thật — sẽ hỏi xác nhận.
          </p>
        </div>
        <ul aria-label="Thống kê API">
          <li data-tone="total"><strong>{catalog ? catalog.total : "…"}</strong><span>Tổng API</span></li>
          <li data-tone="groups"><strong>{catalog ? catalog.groups.length : "…"}</strong><span>Nhóm</span></li>
          <li data-tone="get"><strong>{catalog ? methodCounts.GET : "…"}</strong><span>GET · đọc</span></li>
          <li data-tone="write"><strong>{catalog ? writeCount : "…"}</strong><span>Ghi / xoá</span></li>
        </ul>
      </header>

      {loadError && <p role="alert">Không tải được catalog: {loadError}</p>}

      <section aria-label="Bộ lọc API">
        <h3><span>1</span> Lọc API</h3>
        <div>
          <Input value={keyword} onChange={(v) => setKeyword(v?.target ? v.target.value : v)} placeholder="Tìm theo đường dẫn, vd: assignments, /api/users…" />
          <Select value={group} onChange={(v) => setGroup(v?.target ? v.target.value : v)}>
            <option value="">Tất cả nhóm</option>
            {(catalog?.groups || []).map((g) => <option key={g} value={g}>{g}</option>)}
          </Select>
          <span>{filtered.length} kết quả</span>
        </div>
        <nav aria-label="Lọc theo method">
          <button type="button" data-method="ALL" aria-pressed={!methodFilter} onClick={() => setMethodFilter("")}>
            Tất cả <small>{routes.length}</small>
          </button>
          {METHODS.map((m) => (
            <button
              key={m}
              type="button"
              data-method={m}
              aria-pressed={methodFilter === m}
              onClick={() => setMethodFilter(methodFilter === m ? "" : m)}
            >
              {m} <small>{methodCounts[m]}</small>
            </button>
          ))}
        </nav>
      </section>

      <div>
        <section aria-label="Danh sách API">
          <h3><span>2</span> Catalog theo nhóm</h3>
          {visibleGroups.map(({ name, items }) => (
            <article key={name} data-tone={groupTone.get(name) ?? 0} aria-label={`Nhóm ${name}`}>
              <h4>{name}<small>{items.length} API</small></h4>
              {items.map((r) => (
                <button
                  key={`${r.method} ${r.path}`}
                  type="button"
                  data-method={r.method}
                  aria-pressed={selected?.method === r.method && selected?.path === r.path}
                  onClick={() => pick(r)}
                >
                  <strong data-method={r.method}>{r.method}</strong>
                  <code>{r.path}</code>
                </button>
              ))}
            </article>
          ))}
          {!filtered.length && catalog && <p>Không có API khớp bộ lọc.</p>}
          {visible < filtered.length && (
            <Button variant="ghost" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Hiện thêm ({filtered.length - visible} API nữa)
            </Button>
          )}
        </section>

        <section aria-label="Gửi request" data-method={selected?.method || ""}>
          <h3><span>3</span> Gửi request</h3>
          {!selected && <p>Chọn một API ở catalog bên trái để xem payload mẫu và gửi thử.</p>}
          {selected && (
            <>
              <article aria-label="Endpoint">
                <h4>Endpoint</h4>
                <p><strong data-method={selected.method}>{selected.method}</strong> <code>{selected.path}</code></p>
                <p>Nguồn: <code>{selected.source}</code>
                  {selected.params.length > 0 && <> · Tham số đường dẫn: {selected.params.map((p) => `:${p}`).join(", ")} (thay bằng id thật)</>}
                </p>
                <label>
                  Đường dẫn gửi đi
                  <Input value={pathInput} onChange={(v) => setPathInput(v?.target ? v.target.value : v)} />
                </label>
              </article>

              <article aria-label="Payload">
                <h4>Payload</h4>
                {selected.method !== "GET" && (
                  <label>
                    Payload JSON (mẫu suy từ handler, sửa trước khi gửi)
                    <Input type="textarea" value={bodyInput} onChange={(v) => setBodyInput(v)} rows={12} spellCheck={false} />
                  </label>
                )}
                {selected.method === "GET" && (
                  <p>{Object.keys(selected.querySample || {}).length > 0
                    ? <>Query mẫu đã gắn vào đường dẫn: <code>{JSON.stringify(selected.querySample)}</code></>
                    : "GET không có payload — sửa query ngay trên đường dẫn nếu cần."}</p>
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
              </article>

              <article aria-label="Response">
                <h4>Response</h4>
                {!result && <p>Chưa gửi — bấm “Gửi {selected.method}” để xem status và body trả về.</p>}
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
              </article>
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
