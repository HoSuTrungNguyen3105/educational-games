import { nameKey } from "../utils/textFold.js";

export function templateHasHtml(tpl) {
  const htmlUrl = String(tpl?.htmlUrl || "").trim();
  if (htmlUrl && !/^file:\/\//i.test(htmlUrl)) return true;
  return /^(coop|learning)\/[^/]+\.html$/i.test(String(tpl?.fileName || "").trim());
}

function duplicateKeys(tpl) {
  const keys = [];
  const slug = String(tpl?.slug || "").trim().toLowerCase();
  if (slug) keys.push(`slug:${slug}`);
  const name = nameKey(tpl?.name);
  if (name) keys.push(`name:${name}|${String(tpl?.category || "").trim().toLowerCase()}|${String(tpl?.type || "").trim().toLowerCase()}`);
  const htmlUrl = String(tpl?.htmlUrl || "").trim().toLowerCase();
  if (htmlUrl && !htmlUrl.startsWith("file://")) keys.push(`html:${htmlUrl}`);
  const fileName = String(tpl?.fileName || "").trim().toLowerCase();
  if (/^(coop|learning)\/[^/]+\.html$/.test(fileName)) keys.push(`file:${fileName}`);
  return keys;
}

function templateRank(tpl) {
  return (tpl?.status === "published" ? 4 : tpl?.status === "draft" ? 1 : 0)
    + (templateHasHtml(tpl) ? 2 : 0)
    + (String(tpl?.thumbnail || "").trim() && !/^file:\/\//i.test(String(tpl.thumbnail).trim()) ? 1 : 0);
}

/** Gắn hasHtml + duplicateCount/duplicateOf. Chung slug, tên+thể loại+loại,
 *  cùng HTML/file đóng gói (chung cơ chế) đều một nhóm; bản đại diện ưu
 *  tiên published/có HTML/thumbnail/nhiều game/mới nhất. */
export function annotateTemplateDuplicates(list) {
  const items = list || [];
  const parent = items.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a, b) => { parent[find(b)] = find(a); };
  const firstByKey = new Map();
  items.forEach((tpl, i) => {
    tpl.hasHtml = templateHasHtml(tpl);
    tpl.duplicateCount = 1;
    tpl.duplicateOf = null;
    for (const key of duplicateKeys(tpl)) {
      if (firstByKey.has(key)) union(firstByKey.get(key), i);
      else firstByKey.set(key, i);
    }
  });
  const groups = new Map();
  items.forEach((tpl, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(tpl);
  });
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const representative = [...group].sort((a, b) =>
      templateRank(b) - templateRank(a)
      || (b.gamesCount || 0) - (a.gamesCount || 0)
      || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))[0];
    for (const tpl of group) {
      tpl.duplicateCount = group.length;
      tpl.duplicateOf = tpl._id !== representative._id ? representative._id : null;
    }
  }
  return items;
}

export function duplicateCleanupPlan(list) {
  const annotated = annotateTemplateDuplicates(list);
  return {
    deletable: annotated.filter((t) => t.duplicateOf && !(t.gamesCount > 0)),
    skipped: annotated.filter((t) => t.duplicateOf && t.gamesCount > 0),
  };
}
