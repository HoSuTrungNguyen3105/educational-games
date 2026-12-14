// services/branchingNovelService.js — Tiểu thuyết phân nhánh AI.
// Logic cây truyện thuần (validate/chuẩn hoá/ngữ cảnh) tách khỏi route để
// harness kiểm chứng không cần DB/AI. AI gọi qua gateway Groq/Ollama sẵn có
// (key chỉ ở env backend), JSON trả về luôn validate trước khi lưu.
import { config } from "../config.js";
import { groqCompleteJson } from "./aiGroqGateway.js";
import { ollamaCompleteJson, extractJsonPayload } from "./aiOllamaGateway.js";

export const LIMITS = {
  prompt: 2000, title: 200, description: 2000, setting: 2000, genre: 120,
  characterName: 120, characterDesc: 600, characters: 12,
  nodeTitle: 200, nodeContent: 12000, nodes: 300,
  choiceLabel: 40, choiceText: 500, choiceDirection: 1000, choicesPerNode: 8, choicesTotal: 600,
};

const str = (v, max) => String(v ?? "").trim().slice(0, max);
export const makeId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`;

export function normalizeCharacters(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, LIMITS.characters).map((c) => ({
    name: str(c?.name, LIMITS.characterName),
    description: str(c?.description ?? c?.desc, LIMITS.characterDesc),
  })).filter((c) => c.name);
}

/** Chuẩn hoá + validate toàn bộ cây truyện do client gửi khi lưu bản sửa tay. */
export function normalizeStory(raw, base = {}) {
  if (!raw || typeof raw !== "object") throw new Error("Dữ liệu truyện không hợp lệ.");
  const nodesIn = Array.isArray(raw.nodes) ? raw.nodes : [];
  const choicesIn = Array.isArray(raw.choices) ? raw.choices : [];
  if (!nodesIn.length) throw new Error("Truyện phải có ít nhất một đoạn (nút gốc).");
  if (nodesIn.length > LIMITS.nodes) throw new Error(`Tối đa ${LIMITS.nodes} đoạn truyện.`);
  if (choicesIn.length > LIMITS.choicesTotal) throw new Error(`Tối đa ${LIMITS.choicesTotal} lựa chọn.`);

  const nodeIds = new Set();
  const nodes = nodesIn.map((n) => {
    const id = str(n?.id, 80) || makeId("node");
    if (nodeIds.has(id)) throw new Error("Trùng mã đoạn truyện.");
    nodeIds.add(id);
    return {
      id,
      parentId: n?.parentId ? str(n.parentId, 80) : null,
      choiceId: n?.choiceId ? str(n.choiceId, 80) : null,
      title: str(n?.title, LIMITS.nodeTitle) || "Đoạn truyện",
      content: str(n?.content, LIMITS.nodeContent),
      isEnding: Boolean(n?.isEnding),
    };
  });
  const rootNodeId = nodeIds.has(raw.rootNodeId) ? raw.rootNodeId
    : (nodes.find((n) => !n.parentId)?.id || nodes[0].id);
  for (const n of nodes) {
    if (n.id === rootNodeId) { n.parentId = null; n.choiceId = null; }
    else if (!n.parentId || !nodeIds.has(n.parentId)) throw new Error("Có đoạn truyện không nối được về nút gốc.");
  }
  // Chống vòng lặp: đi ngược cha tối đa số nút.
  for (const n of nodes) {
    let cur = n; const seen = new Set();
    while (cur.parentId) {
      if (seen.has(cur.id)) throw new Error("Cây truyện có vòng lặp.");
      seen.add(cur.id);
      cur = nodes.find((x) => x.id === cur.parentId);
    }
    if (cur.id !== rootNodeId) throw new Error("Có nhánh không nối về nút gốc.");
  }

  const choiceIds = new Set(); const perNode = new Map();
  const choices = choicesIn.map((c) => {
    const id = str(c?.id, 80) || makeId("choice");
    if (choiceIds.has(id)) throw new Error("Trùng mã lựa chọn.");
    choiceIds.add(id);
    if (!nodeIds.has(c?.nodeId)) throw new Error("Lựa chọn thuộc đoạn truyện không tồn tại.");
    perNode.set(c.nodeId, (perNode.get(c.nodeId) || 0) + 1);
    if (perNode.get(c.nodeId) > LIMITS.choicesPerNode) throw new Error(`Mỗi đoạn tối đa ${LIMITS.choicesPerNode} lựa chọn.`);
    const childNodeId = c?.childNodeId && nodeIds.has(c.childNodeId) ? c.childNodeId : null;
    return {
      id, nodeId: c.nodeId,
      label: str(c?.label, LIMITS.choiceLabel),
      text: str(c?.text, LIMITS.choiceText),
      direction: str(c?.direction, LIMITS.choiceDirection),
      childNodeId,
    };
  }).filter((c) => c.text || c.childNodeId);
  // Đồng bộ hai chiều lựa chọn ↔ đoạn con.
  for (const c of choices) {
    if (!c.childNodeId) continue;
    const child = nodes.find((n) => n.id === c.childNodeId);
    if (child.parentId !== c.nodeId) { c.childNodeId = null; continue; }
    child.choiceId = c.id;
  }

  return {
    ...base,
    title: str(raw.title, LIMITS.title) || "Truyện chưa đặt tên",
    description: str(raw.description, LIMITS.description),
    genre: str(raw.genre, LIMITS.genre),
    setting: str(raw.setting, LIMITS.setting),
    prompt: str(raw.prompt ?? base.prompt, LIMITS.prompt),
    characters: normalizeCharacters(raw.characters),
    rootNodeId, nodes, choices,
  };
}

/** Đường đi nút gốc → node (ngữ cảnh đã sửa tay mới nhất) cho AI viết tiếp. */
export function storyPath(story, nodeId) {
  const byId = new Map((story.nodes || []).map((n) => [n.id, n]));
  const path = []; let cur = byId.get(nodeId); const seen = new Set();
  while (cur && !seen.has(cur.id)) { seen.add(cur.id); path.unshift(cur); cur = cur.parentId ? byId.get(cur.parentId) : null; }
  return path;
}

export function storyContext(story, nodeId, maxChars = 9000) {
  const path = storyPath(story, nodeId);
  const choiceById = new Map((story.choices || []).map((c) => [c.id, c]));
  const head = [
    `Tiêu đề: ${story.title}`, story.genre && `Thể loại: ${story.genre}`,
    story.description && `Mô tả: ${story.description}`,
    story.setting && `Bối cảnh: ${story.setting}`,
    (story.characters || []).length && `Nhân vật: ${story.characters.map((c) => `${c.name}${c.description ? ` (${c.description})` : ""}`).join("; ")}`,
  ].filter(Boolean).join("\n");
  const body = path.map((n, i) => {
    const via = n.choiceId ? choiceById.get(n.choiceId) : null;
    return `${via ? `[Lựa chọn đã đi: ${via.text}]` : "[Mở đầu]"}\n## ${n.title}\n${n.content}`;
  }).join("\n\n");
  const full = `${head}\n\n${body}`;
  // Giữ đầu (thiết lập) + đuôi (diễn biến gần nhất) khi quá dài.
  return full.length <= maxChars ? full : `${full.slice(0, 2500)}\n\n[... rút gọn phần giữa ...]\n\n${full.slice(-(maxChars - 2600))}`;
}

const SYSTEM = "Bạn là nhà văn viết tiểu thuyết tương tác phân nhánh bằng tiếng Việt. Chỉ trả về JSON hợp lệ đúng schema được yêu cầu, không markdown, không giải thích. Nội dung phù hợp học sinh/giáo dục, không bạo lực cực đoan, không nội dung người lớn.";

async function askJson(userPrompt) {
  const messages = [{ role: "user", content: userPrompt }];
  const raw = config.ollama.provider === "groq"
    ? await groqCompleteJson(SYSTEM, messages, { purpose: "lesson", temperature: 0.85 })
    : await ollamaCompleteJson(SYSTEM, messages, { temperature: 0.85 });
  const data = extractJsonPayload(raw);
  if (!data || typeof data !== "object") throw new Error("AI trả về dữ liệu không đúng định dạng JSON. Hãy thử lại.");
  return data;
}

export async function aiGenerateStory({ prompt, genre }) {
  const data = await askJson(
    `Sáng tạo cốt truyện tiểu thuyết tương tác từ ý tưởng sau.\nÝ tưởng: ${prompt}\n${genre ? `Thể loại: ${genre}\n` : ""}` +
    `Trả JSON: {"title":"...","description":"2-3 câu","genre":"...","setting":"bối cảnh","characters":[{"name":"...","description":"..."}],"openingTitle":"tiêu đề đoạn mở đầu","opening":"đoạn mở đầu 4-7 đoạn văn, ngăn cách bằng \\n\\n, kết ở tình huống mở để phân nhánh"}`);
  const opening = str(data.opening, LIMITS.nodeContent);
  if (!str(data.title, LIMITS.title) || opening.length < 80) throw new Error("AI tạo cốt truyện chưa đủ nội dung. Hãy thử lại hoặc mô tả ý tưởng chi tiết hơn.");
  const root = { id: makeId("node"), parentId: null, choiceId: null, title: str(data.openingTitle, LIMITS.nodeTitle) || "Mở đầu", content: opening, isEnding: false };
  return normalizeStory({
    title: data.title, description: data.description, genre: data.genre || genre,
    setting: data.setting, characters: data.characters, prompt,
    rootNodeId: root.id, nodes: [root], choices: [],
  });
}

export async function aiGenerateChoices(story, nodeId, count = 4) {
  const n = Math.min(4, Math.max(2, Number(count) || 4));
  const existing = (story.choices || []).filter((c) => c.nodeId === nodeId).map((c) => c.text).filter(Boolean);
  const data = await askJson(
    `Dựa trên ngữ cảnh truyện (bản đã chỉnh sửa mới nhất) dưới đây, tạo ${n} lựa chọn tiếp theo KHÁC NHAU RÕ RỆT về hướng phát triển (ví dụ: hành động, đối thoại, khám phá, đánh đổi/rủi ro), không trùng các lựa chọn đã có.\n\n${storyContext(story, nodeId)}\n\n` +
    `${existing.length ? `Lựa chọn đã có (không lặp lại): ${existing.join(" | ")}\n` : ""}` +
    `Trả JSON: {"choices":[{"text":"hành động/lựa chọn ngắn gọn người đọc bấm","direction":"hướng phát triển + hệ quả dự kiến 1-2 câu"}]}`);
  const list = (Array.isArray(data.choices) ? data.choices : [])
    .map((c) => ({ text: str(c?.text, LIMITS.choiceText), direction: str(c?.direction, LIMITS.choiceDirection) }))
    .filter((c) => c.text).slice(0, n);
  if (list.length < 2) throw new Error("AI chưa tạo đủ lựa chọn hợp lệ. Hãy thử lại.");
  return list;
}

export async function aiExpandChoice(story, choice) {
  const data = await askJson(
    `Viết tiếp đoạn truyện cho lựa chọn đã chọn, bám đúng ngữ cảnh đã chỉnh sửa và hướng phát triển. Không viết lại nội dung cũ, chỉ viết đoạn mới.\n\n${storyContext(story, choice.nodeId)}\n\n` +
    `[Lựa chọn người đọc đã chọn: ${choice.text}]${choice.direction ? `\nHướng phát triển: ${choice.direction}` : ""}\n\n` +
    `Trả JSON: {"title":"tiêu đề đoạn mới","content":"4-7 đoạn văn ngăn cách \\n\\n","isEnding":false} — đặt isEnding=true chỉ khi đây là kết thúc trọn vẹn của nhánh này.`);
  const content = str(data.content, LIMITS.nodeContent);
  if (content.length < 80) throw new Error("AI viết tiếp chưa đủ nội dung. Hãy thử lại.");
  return {
    id: makeId("node"), parentId: choice.nodeId, choiceId: choice.id,
    title: str(data.title, LIMITS.nodeTitle) || choice.text.slice(0, 80),
    content, isEnding: Boolean(data.isEnding),
  };
}
