/**
 * gameDataService.js - Service quản lý dữ liệu game từ backend
 *
 * Chức năng:
 * - Lấy danh sách game từ backend
 * - Lấy thông tin chi tiết game theo templateId
 * - Tải JSON data của game
 * - Lấy phiên bản mới nhất của game
 */

import { apiFetch } from './api.js';

// Cache phiên bản game 60 giây + gộp request trùng: nhiều card/hook cùng
// hỏi một game không còn bắn hàng loạt request "version" giống nhau.
const versionCache = new Map(); // id -> { at, promise }

export const gameDataService = {
  /**
   * Lấy danh sách tất cả game
   * @param {Object} filters - Bộ lọc tùy chọn
   * @returns {Promise<Array>}
   */
  async list(filters = {}) {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.playMode) params.set('playMode', filters.playMode);
    if (filters.deliveryMode) params.set('deliveryMode', filters.deliveryMode);
    if (filters.status) params.set('status', filters.status);
    const qs = params.toString();
    return apiFetch(`/games${qs ? `?${qs}` : ''}`) || [];
  },

  /**
   * Lấy thông tin game theo templateId
   * @param {string} templateId - ID của game template
   * @returns {Promise<Object|null>}
   */
  async get(templateId) {
    try {
      return await apiFetch(`/games/${encodeURIComponent(templateId)}`);
    } catch (error) {
      console.error(`[gameDataService] Không lấy được game ${templateId}:`, error);
      return null;
    }
  },

  /**
   * Lấy data JSON của game (câu hỏi, cấu hình, etc.)
   * @param {string} templateId - ID của game template
   * @returns {Promise<Object|null>}
   */
  async getData(templateId) {
    try {
      return await apiFetch(`/games/${encodeURIComponent(templateId)}/data`);
    } catch (error) {
      console.error(`[gameDataService] Không lấy được data game ${templateId}:`, error);
      return null;
    }
  },

  /**
   * Kiểm tra phiên bản mới nhất của game
   * @param {string} templateId - ID của game template
   * @returns {Promise<Object|null>} - { version: number, publishedAt: string }
   */
  async getVersion(templateId) {
    const hit = versionCache.get(templateId);
    if (hit && Date.now() - hit.at < 60_000) return hit.promise;
    const promise = apiFetch(`/games/${encodeURIComponent(templateId)}/version`)
      .catch((error) => {
        versionCache.delete(templateId);
        console.error(`[gameDataService] Không lấy được phiên bản game ${templateId}:`, error);
        return null;
      });
    versionCache.set(templateId, { at: Date.now(), promise });
    return promise;
  },

  /** Phiên bản của nhiều game trong MỘT request — dùng cho thư viện game. */
  async getVersions(templateIds) {
    const ids = [...new Set((templateIds || []).map(String).filter(Boolean))];
    if (!ids.length) return {};
    try {
      const versions = await apiFetch('/games/versions/bulk', { method: 'POST', body: { ids } });
      const now = Date.now();
      for (const [id, version] of Object.entries(versions || {})) {
        versionCache.set(id, { at: now, promise: Promise.resolve({ gameId: id, templateId: id, version }) });
      }
      return versions || {};
    } catch (error) {
      console.error('[gameDataService] Không lấy được phiên bản các game:', error);
      return {};
    }
  },

  /**
   * Lấy game theo code (dùng cho chia sẻ game)
   * @param {string} code - Mã code của game
   * @returns {Promise<Object|null>}
   */
  async getByCode(code) {
    try {
      return await apiFetch(`/games/code/${encodeURIComponent(code.trim())}`);
    } catch (error) {
      console.error(`[gameDataService] Không lấy được game với code ${code}:`, error);
      return null;
    }
  },
};
