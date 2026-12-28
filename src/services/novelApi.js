// services/novelApi.js — Gọi API module Đọc Truyện & Sách Nói AI (/api/novels).
// Mọi request đi qua apiFetch (BFF session cookie + header dự phòng).
import { apiFetch } from "./api.js";

export const novelApi = {
  // Nguồn truyện
  listSources: () => apiFetch("/novels/sources"),
  addSource: (body) => apiFetch("/novels/sources", { method: "POST", body }),
  deleteSource: (id) => apiFetch(`/novels/sources/${id}`, { method: "DELETE" }),
  deleteSourcesBulk: (ids) => apiFetch("/novels/sources/bulk", { method: "DELETE", body: { ids } }),
  testSource: (url) => apiFetch("/novels/sources/test", { method: "POST", body: { url } }),

  // Thư viện
  listNovels: () => apiFetch("/novels"),
  importNovel: (body) => apiFetch("/novels/import", { method: "POST", body }),
  importRange: (body) => apiFetch("/novels/import-range", { method: "POST", body }),
  getJob: (id) => apiFetch(`/novels/jobs/${id}`),
  getNovel: (id) => apiFetch(`/novels/${id}`),
  deleteNovel: (id) => apiFetch(`/novels/${id}`, { method: "DELETE" }),
  deleteNovelsBulk: (ids) => apiFetch("/novels/bulk", { method: "DELETE", body: { ids } }),

  // Đọc chương
  chapterContent: (chapterId, page = 1, fresh = false) =>
    apiFetch(`/novels/chapters/${chapterId}/content?page=${page}${fresh ? "&fresh=1" : ""}`),

  // Tiến độ
  listProgress: () => apiFetch("/novels/progress/all"),
  saveProgress: (body) => apiFetch("/novels/progress", { method: "PUT", body }),

  // Audio
  listAudio: (novelId) => apiFetch(`/novels/audio/list${novelId ? `?novelId=${novelId}` : ""}`),
  previewVoice: (body) => apiFetch("/novels/audio/preview", { method: "POST", body }),
  generateAudio: (body) => apiFetch("/novels/audio/generate", { method: "POST", body, timeoutMs: 600000, _retries: 0 }),
  deleteAudio: (id) => apiFetch(`/novels/audio/${id}`, { method: "DELETE" }),
  deleteAudioBulk: (ids) => apiFetch("/novels/audio/bulk", { method: "DELETE", body: { ids } }),

  // Cài đặt
  getSettings: () => apiFetch("/novels/settings"),
  saveSettings: (body) => apiFetch("/novels/settings", { method: "PUT", body }),
};
