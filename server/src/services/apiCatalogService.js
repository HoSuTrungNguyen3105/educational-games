import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/**
 * Catalog API cho trang Dev (admin): quét chính mã nguồn route đang chạy
 * (app.js mount + từng file routes/*.js) nên danh sách luôn khớp bản deploy,
 * không phải bản chép tay dễ cũ. Chỉ trả method/path/nhóm + payload mẫu suy
 * từ tên trường handler đọc (req.body/req.query) — không đọc env/secret.
 */
const SRC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const METHODS = ["get", "post", "put", "patch", "delete"];

function sampleValue(field) {
  const f = String(field);
  if (f === "ids" || f === "uuids" || /Ids$/.test(f)) return ["id-mau"];
  if (/password|secret|token|otp|totp/i.test(f)) return "********";
  if (/email/i.test(f)) return "admin@example.com";
  if (/^(page|current_page)$/i.test(f)) return 1;
  if (/per_?page|limit/i.test(f)) return 20;
  if (/^(is|has|can|enabled|active|published|visible)/i.test(f) || /(Enabled|Active)$/.test(f)) return true;
  if (/(amount|coins?|xp|quantity|price|score|points?|count|total|level|age|grade|duration|minutes|seconds|order|sort|weight|percent|attempts|max)/i.test(f)) return 1;
  if (/(date|deadline|startsAt|endsAt|scheduledAt)$/i.test(f) || /At$/.test(f)) return "2027-01-02T19:00:00+07:00";
  if (/(url|image|avatar|thumbnail|link)$/i.test(f)) return "https://example.com/anh.png";
  if (/Id$/.test(f) || f === "id" || f === "_id") return "id-mau";
  if (/(name|title|label|subject|keyword|search|q)$/i.test(f)) return "Ví dụ";
  return "";
}

function fieldsFromSnippet(snippet, source) {
  const fields = new Set();
  const destructure = new RegExp(`\\{([^}]*)\\}\\s*=\\s*(?:req\\.${source}|${source === "body" ? "body" : "query"})\\b`, "g");
  for (const m of snippet.matchAll(destructure)) {
    for (const part of m[1].split(",")) {
      const name = part.split(/[:=]/)[0].trim().replace(/^\.\.\./, "");
      if (/^[A-Za-z_$][\w$]*$/.test(name)) fields.add(name);
    }
  }
  const direct = new RegExp(`req\\.${source}(?:\\?\\.|\\.)([A-Za-z_$][\\w$]*)`, "g");
  for (const m of snippet.matchAll(direct)) fields.add(m[1]);
  const bracket = new RegExp(`req\\.${source}(?:\\?\\.)?\\[["']([^"']+)["']\\]`, "g");
  for (const m of snippet.matchAll(bracket)) fields.add(m[1]);
  return [...fields].slice(0, 30);
}

function sampleObject(fields) {
  const out = {};
  for (const f of fields) out[f] = sampleValue(f);
  return out;
}

/** Map biến router được import trong app.js → { file, exportedName|null(default) } */
function parseImports(appSource) {
  const imports = new Map();
  const re = /import\s+([^;]+?)\s+from\s+["']\.\/routes\/([^"']+)["']/g;
  for (const m of appSource.matchAll(re)) {
    const clause = m[1].trim();
    const file = m[2];
    const named = clause.match(/\{([^}]*)\}/);
    const defaultName = clause.replace(/\{[^}]*\}/, "").replace(/,/g, " ").trim().split(/\s+/)[0];
    if (defaultName) imports.set(defaultName, { file, exportedName: null });
    if (named) {
      for (const part of named[1].split(",")) {
        const [orig, alias] = part.trim().split(/\s+as\s+/);
        if (orig) imports.set((alias || orig).trim(), { file, exportedName: orig.trim() });
      }
    }
  }
  return imports;
}

/** Tên biến router trong file route tương ứng export được import. */
function localRouterName(fileSource, exportedName) {
  if (exportedName) return exportedName;
  const m = fileSource.match(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;/);
  return m ? m[1] : "router";
}

export function buildApiCatalog() {
  const appSource = fs.readFileSync(path.join(SRC_DIR, "app.js"), "utf8");
  const imports = parseImports(appSource);
  const fileCache = new Map();
  const readRouteFile = (file) => {
    if (!fileCache.has(file)) {
      try { fileCache.set(file, fs.readFileSync(path.join(SRC_DIR, "routes", file), "utf8")); }
      catch { fileCache.set(file, ""); }
    }
    return fileCache.get(file);
  };

  const routes = [];
  const seen = new Set();
  const push = (method, fullPath, snippet, sourceFile) => {
    const clean = fullPath.replace(/\/{2,}/g, "/").replace(/\/$/, "") || "/";
    const key = `${method} ${clean}`;
    if (seen.has(key)) return;
    seen.add(key);
    const segments = clean.split("/").filter(Boolean);
    const group = segments.length > 1 ? `/${segments[0]}/${segments[1]}` : clean;
    const bodyFields = method === "GET" ? [] : fieldsFromSnippet(snippet, "body");
    const queryFields = fieldsFromSnippet(snippet, "query");
    routes.push({
      method,
      path: clean,
      group,
      params: [...clean.matchAll(/:([A-Za-z_][\w]*)/g)].map((x) => x[1]),
      bodySample: sampleObject(bodyFields),
      querySample: sampleObject(queryFields),
      source: sourceFile,
    });
  };

  // Route khai trực tiếp trong app.js (vd GET /api/health).
  for (const m of appSource.matchAll(/\bapp\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']/g)) {
    push(m[1].toUpperCase(), m[2], "", "app.js");
  }

  // Mount: app.use("/api/...", routerVar)
  for (const m of appSource.matchAll(/\bapp\.use\(\s*["']([^"']+)["']\s*,\s*([A-Za-z_$][\w$]*)\s*\)/g)) {
    const [, prefix, varName] = m;
    const info = imports.get(varName);
    if (!info) continue;
    const source = readRouteFile(info.file);
    if (!source) continue;
    const local = localRouterName(source, info.exportedName);
    const routeRe = new RegExp(`\\b${local}\\.(get|post|put|patch|delete)\\(\\s*["']([^"']*)["']`, "g");
    const matches = [...source.matchAll(routeRe)];
    matches.forEach((rm, i) => {
      const start = rm.index;
      const end = i + 1 < matches.length ? matches[i + 1].index : Math.min(source.length, start + 4000);
      const snippet = source.slice(start, Math.min(end, start + 4000));
      const sub = rm[2] === "/" ? "" : rm[2];
      push(rm[1].toUpperCase(), `${prefix}${sub}`, snippet, `routes/${info.file}`);
    });
  }

  routes.sort((a, b) => a.group.localeCompare(b.group) || a.path.localeCompare(b.path) || METHODS.indexOf(a.method.toLowerCase()) - METHODS.indexOf(b.method.toLowerCase()));
  const groups = [...new Set(routes.map((r) => r.group))];
  return { total: routes.length, groups, routes };
}
