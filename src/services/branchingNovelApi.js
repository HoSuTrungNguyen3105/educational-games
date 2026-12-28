// services/branchingNovelApi.js — API tiểu thuyết phân nhánh AI.
import { apiFetch } from "./api.js";

export const branchingNovelApi = {
  list: () => apiFetch("/branching-novels", { _noCache: true }),
  generate: (body) => apiFetch("/branching-novels/generate", { method: "POST", body, timeoutMs: 180000, _retries: 0 }),
  get: (id) => apiFetch(`/branching-novels/${id}`, { _noCache: true }),
  save: (id, body) => apiFetch(`/branching-novels/${id}`, { method: "PUT", body }),
  remove: (id) => apiFetch(`/branching-novels/${id}`, { method: "DELETE" }),
  bulkRemove: (ids) => apiFetch("/branching-novels/bulk", { method: "DELETE", body: { ids } }),
  generateChoices: (id, nodeId, body) =>
    apiFetch(`/branching-novels/${id}/nodes/${nodeId}/choices/generate`, { method: "POST", body, timeoutMs: 180000, _retries: 0 }),
  expandChoice: (id, choiceId, body) =>
    apiFetch(`/branching-novels/${id}/choices/${choiceId}/expand`, { method: "POST", body, timeoutMs: 180000, _retries: 0 }),
};
