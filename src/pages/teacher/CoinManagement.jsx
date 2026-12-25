import { useCallback, useEffect, useMemo, useState } from 'react'
import { adminGameProgressService, userService } from '../../services/api.js'
import { getLevelProgress, getLevelTitle, getLevelEmoji } from '../../lib/utils.js'
import { getRoleLabel } from '../../config/roles.js'
import { matchesQuery } from '../../lib/searchText.js'
import { rangeAll } from '../../lib/rangePagination.js'
import { GridCard, ManagementHeader, ManagementTable, Modal, GhostButton, PrimaryButton, ConfirmModal, StatGrid } from '../../components/ui'
import { useConfirm } from '../../hooks/useConfirm.js'
import { BarChart3, ClipboardList, Coins, Gamepad2, Pencil, Save, Trash2, Users } from 'lucide-react'
import { formatDateTimeVN, formatNumberVN } from "../../lib/formatVi.js";

/* eslint-disable react-hooks/set-state-in-effect */

const GAME_NAMES = {
  "TOAN101": "Ôn tập Toán lớp 3",
  "VUTRU22": "Khám phá vũ trụ",
  "TONGHOP9": "Ôn tập kiến thức tổng hợp",
  "FAMILY07": "Từ vựng tiếng Anh: Gia đình",
  "TRUNGTHU5": "Trung Thu Vui Vẻ",
  "DIALY88": "Địa lý Việt Nam",
  "CHUCAI3": "Bảng chữ cái tiếng Việt",
  "QUAYSO4": "Vòng quay kiến thức lớp 4",
  "ATGT202": "Luật giao thông an toàn",
  "DONGVAT6": "Động vật hoang dã",
  "LICHSU19": "Đua thuyền: Lịch sử Việt Nam",
  "MOITRUONG4": "Phân loại rác thải",
  "PHIEUL9": "Đại Phiêu Lưu Toán Học",
  "HAMNGUC3": "Hầm Ngục Kiến Thức",
  "NINJA77": "Ninja Vượt Ải Từ Vựng",
};

function getGameName(gameId) { return GAME_NAMES[gameId] || gameId; }
/** Tên hiển thị: ưu tiên gameName đã lưu trên bản ghi (save offline game…). */
function itemGameName(item) { return GAME_NAMES[item.gameId] || item.gameName || item.gameId; }
function tryPretty(s) { try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; } }
function minifyOrRaw(s) { try { return JSON.stringify(JSON.parse(s)); } catch { return s; } }
function getGameIcon(gameId) {
  const icons = {
    "TOAN101": "\u{1F9EE}", "VUTRU22": "\u{1F30C}", "TONGHOP9": "\u{1F4DA}",
    "FAMILY07": "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}\u{200D}\u{1F466}",
    "TRUNGTHU5": "\u{1F391}", "DIALY88": "\u{1F30D}", "CHUCAI3": "\u{1F4DD}",
    "QUAYSO4": "\u{1F3B0}", "ATGT202": "\u{1F6A6}", "DONGVAT6": "\u{1F43E}",
    "LICHSU19": "\u{1F6F6}", "MOITRUONG4": "\u{267B}\uFE0F", "PHIEUL9": "\u{1F9EE}",
    "HAMNGUC3": "\u{1F3F0}", "NINJA77": "\u{1F977}",
  };
  return icons[gameId] || "\u{1F3AE}";
}

export default function CoinManagement({ user, showToast }) {
  const isAdmin = user?.role === "admin";
  const [progress, setProgress] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveItem, setSaveItem] = useState(null);
  const [saveDraft, setSaveDraft] = useState([]);
  const [savingSave, setSavingSave] = useState(false);
  const [filterUser, setFilterUser] = useState("");
  const [filterGame, setFilterGame] = useState("");
  const [tab, setTab] = useState("users");
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(() => {
    setProgress(null); setError(null);
    // Tổng xu toàn hệ thống + tổng lượt chơi tính trên TOÀN BỘ bản ghi ở
    // client → cả hai list đều xin khoảng "lấy tất cả" qua from/to.
    Promise.all([adminGameProgressService.listAll(rangeAll()), userService.list(rangeAll())])
      .then(([p, u]) => { setProgress(p.items); setUsers(u.items); })
      .catch(e => setError(e.message || "Lỗi tải dữ liệu"));
  }, []);
  useEffect(() => { load(); }, [load]);

  const userMap = {};
  users.forEach(u => { userMap[u.id] = u.name || u.username; });

  const filtered = (progress || []).filter(p => {
    if (filterUser && p.userId !== filterUser) return false;
    if (filterGame && p.gameId !== filterGame) return false;
    return true;
  });

  const [queryUsers, setQueryUsers] = useState("");
  const filteredUsers = useMemo(
    () => users.filter((u) => matchesQuery(queryUsers, u.name, u.username, getRoleLabel(u.role))),
    [users, queryUsers]
  );

  const [queryProgress, setQueryProgress] = useState("");
  const filteredProgress = useMemo(
    () => filtered.filter((p) => matchesQuery(queryProgress, userMap[p.userId], p.userId, itemGameName(p), p.gameId)),
    // userMap dựng lại mỗi render từ users — deps theo users là đủ
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, queryProgress, users]
  );

  const allGameIds = [...new Set((progress || []).map(p => p.gameId))];
  const allUserIds = [...new Set((progress || []).map(p => p.userId))];
  const totalGlobalCoins = users.reduce((s, u) => s + (u.coins || 0), 0);
  const totalPlays = filtered.reduce((s, p) => s + (p.gamesPlayed || 0), 0);

  const openEdit = (item) => {
    setEditItem(item);
    setEditForm({
      level: item.level || 1,
      experience: item.experience || 0,
      progress: item.progress || 0,
      gamesPlayed: item.gamesPlayed || 0,
      questsCompleted: item.questsCompleted || 0,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminGameProgressService.updateProgress(editItem._id, editForm);
      showToast("Đã cập nhật tiến trình", "success");
      setEditItem(null);
      load();
    } catch (e) {
      showToast(e.message || "Lỗi cập nhật", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item) => {
    askConfirm({
      title: "Xóa tiến trình",
      message: `Xóa tiến trình của "${userMap[item.userId] || item.userId}" trong game "${itemGameName(item)}"?`,
      onConfirm: async () => {
        try {
          await adminGameProgressService.removeProgress(item._id);
          showToast("Đã xóa", "success");
          load();
        } catch (e) {
          showToast(e.message || "Lỗi xóa", "error");
        }
      },
    });
  };

  const openSave = (item) => {
    setSaveItem(item);
    const entries = item.gameState?.entries || {};
    setSaveDraft(Object.entries(entries).map(([key, e]) => ({
      key,
      at: e?.at || 0,
      origText: tryPretty(String(e?.val ?? "")),
      text: tryPretty(String(e?.val ?? "")),
    })));
  };

  const handleSaveState = async () => {
    if (!saveItem) return;
    setSavingSave(true);
    try {
      for (const d of saveDraft) {
        let origValid = true;
        try { JSON.parse(d.origText); } catch { origValid = false; }
        if (origValid) {
          try { JSON.parse(d.text); } catch { throw new Error(`JSON không hợp lệ ở key "${d.key}"`); }
        }
      }
      const entries = {};
      for (const d of saveDraft) {
        const changed = d.text !== d.origText;
        entries[d.key] = { at: changed ? Date.now() : d.at, val: minifyOrRaw(d.text) };
      }
      const gameState = { ...(saveItem.gameState || {}), v: saveItem.gameState?.v || 1, entries };
      await adminGameProgressService.updateSaveState(saveItem._id, gameState);
      showToast("Đã cập nhật save của người chơi", "success");
      setSaveItem(null);
      load();
    } catch (e) {
      showToast(e.message || "Lỗi cập nhật save", "error");
    } finally {
      setSavingSave(false);
    }
  };

  const userHeaders = ["Người dùng", "Vai trò", "Xu", "Hạng"];
  const renderUserRow = (u) => {
    const lv = getLevelProgress(u.coins || 0);
    return (
      <tr key={u.id} className="border-t border-ink/5 hover:bg-ink/[0.02] transition">
        <td className="py-2.5 px-3 text-sm font-body text-ink">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-xs text-white font-bold shrink-0">
              {(u.name || "?").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold truncate max-w-[180px]">{u.name || u.username}</p>
              <p className="text-[10px] text-[#8A7C63] font-mono truncate max-w-[180px]">@{u.username}</p>
            </div>
          </div>
        </td>
        <td className="py-2.5 px-3 text-sm font-mono text-ink">{getRoleLabel(u.role)}</td>
        <td className="py-2.5 px-3 text-sm font-mono font-bold text-gold">{formatNumberVN((u.coins || 0))}</td>
        <td className="py-2.5 px-3">
          <div className="flex items-center gap-1.5">
            <span>{getLevelEmoji(lv.level)}</span>
            <span className="text-sm font-semibold text-ink">Lv.{lv.level}</span>
            <span className="text-[10px] font-mono text-[#8A7C63]">{getLevelTitle(lv.level)}</span>
          </div>
        </td>
      </tr>
    );
  };

  const progressHeaders = ["Người dùng", "Game", "Cấp độ", "XP", "Lượt chơi", "Nhiệm vụ", "Thao tác"];
  const renderProgressRow = (item) => (
    <tr key={item._id} className="border-t border-ink/5 hover:bg-ink/[0.02] transition">
      <td className="py-2.5 px-3 text-sm font-body text-ink">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-xs text-white font-bold shrink-0">
            {(userMap[item.userId] || "?").charAt(0).toUpperCase()}
          </div>
          <p className="font-semibold truncate max-w-[140px]">{userMap[item.userId] || item.userId}</p>
        </div>
      </td>
      <td className="py-2.5 px-3 text-sm font-body text-ink">
        <span className="inline-flex items-center gap-1">
          <span>{getGameIcon(item.gameId)}</span>
          <span className="truncate max-w-[120px]">{itemGameName(item)}</span>
        </span>
      </td>
      <td className="py-2.5 px-3 text-sm font-mono text-ink">{item.level || 1}</td>
      <td className="py-2.5 px-3 text-sm font-mono text-ink">{formatNumberVN((item.experience || 0))}</td>
      <td className="py-2.5 px-3 text-sm font-mono text-[#8A7C63]">{item.gamesPlayed || 0}</td>
      <td className="py-2.5 px-3 text-sm font-mono text-[#8A7C63]">{item.questsCompleted || 0}</td>
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1.5">
          <button onClick={() => openEdit(item)} className="text-xs font-semibold text-ticket hover:underline">Sửa</button>
          {item.gameState?.entries && Object.keys(item.gameState.entries).length
            ? <button onClick={() => openSave(item)} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-500 hover:underline"><Save className="w-3 h-3" /> Lưu</button>
            : <span className="text-[10px] text-ink/30">chưa có bản lưu</span>}
          <button onClick={() => handleDelete(item)} className="text-xs font-semibold text-red-400 hover:underline">Xóa</button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="space-y-5">
      <ManagementHeader subtitle="Quản trị" title="Xu & Tiến trình người chơi" />

      <div className="flex gap-2">
        <button onClick={() => setTab("users")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${tab === "users" ? "bg-gold/20 text-gold" : "text-[#8A7C63] hover:bg-ink/5"}`}>
          <Users className="w-4 h-4" /> Xu & Hạng
        </button>
        <button onClick={() => setTab("progress")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${tab === "progress" ? "bg-gold/20 text-gold" : "text-[#8A7C63] hover:bg-ink/5"}`}>
          <BarChart3 className="w-4 h-4" /> Tiến trình game
        </button>
      </div>

      <StatGrid stats={[
        { label: "Người dùng", value: users.length, icon: <Users /> },
        { label: "Tổng xu", value: formatNumberVN(totalGlobalCoins), icon: <Coins /> },
        { label: "Bản ghi tiến trình", value: filtered.length, icon: <ClipboardList /> },
        { label: "Tổng lượt chơi", value: formatNumberVN(totalPlays), icon: <Gamepad2 /> },
      ]} />

      {tab === "users" && (
        <ManagementTable
          viewKey="coin-users"
          title="Xu & Hạng theo người dùng"
          count={filteredUsers.length}
          data={filteredUsers}
          error={error}
          onRetry={load}
          emptyLabel={queryUsers ? "Không tìm thấy người dùng nào khớp tìm kiếm." : "Chưa có người dùng nào"}
          search={{ value: queryUsers, onChange: setQueryUsers, placeholder: "Tìm người dùng" }}
          headers={userHeaders}
          renderRow={renderUserRow}
          renderGridCard={(u) => {
            const lv = getLevelProgress(u.coins || 0);
            const tone = u.role === "admin" ? "gold" : u.role === "teacher" ? "blue" : "mint";
            return (
              <GridCard
                key={u.id}
                title={u.name || u.username}
                badge={{ label: getRoleLabel(u.role), tone }}
                mono={`@${u.username}`}
                media={(
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-sm text-white font-bold shrink-0">
                    {(u.name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                description={`${formatNumberVN((u.coins || 0))} xu`}
                meta={`${getLevelEmoji(lv.level)} Lv.${lv.level} · ${getLevelTitle(lv.level)}`}
              />
            );
          }}
        />
      )}

      {tab === "progress" && (
        <>
          <div className="flex flex-wrap gap-3">
            <select value={filterUser} onChange={e => setFilterUser(e.target.value)}
              className="note-card px-3 py-2 text-sm font-body text-ink border-ink/10 focus:border-ticket">
              <option value="">Tất cả người dùng</option>
              {allUserIds.map(uid => (
                <option key={uid} value={uid}>{userMap[uid] || uid}</option>
              ))}
            </select>
            <select value={filterGame} onChange={e => setFilterGame(e.target.value)}
              className="note-card px-3 py-2 text-sm font-body text-ink border-ink/10 focus:border-ticket">
              <option value="">Tất cả game</option>
              {allGameIds.map(gid => (
                <option key={gid} value={gid}>{getGameIcon(gid)} {getGameName(gid)}</option>
              ))}
            </select>
            {(filterUser || filterGame) && (
              <button onClick={() => { setFilterUser(""); setFilterGame(""); }}
                className="text-xs text-ticket font-semibold hover:underline self-center">Xóa bộ lọc</button>
            )}
          </div>
          <ManagementTable
            viewKey="coin-progress"
            title="Tiến trình theo game"
            count={filteredProgress.length}
            data={filteredProgress}
            error={error}
            onRetry={load}
            emptyLabel={queryProgress ? "Không tìm thấy bản ghi nào khớp tìm kiếm." : "Chưa có dữ liệu tiến trình nào"}
            search={{ value: queryProgress, onChange: setQueryProgress, placeholder: "Tìm theo người dùng / game" }}
            headers={progressHeaders}
            renderRow={renderProgressRow}
            renderGridCard={(item) => {
              const hasSave = !!(item.gameState?.entries && Object.keys(item.gameState.entries).length);
              const actions = [
                { label: "Sửa", icon: <Pencil />, onClick: () => openEdit(item), tone: "blue" },
              ];
              if (hasSave) actions.push({ label: "Lưu", icon: <Save />, onClick: () => openSave(item), tone: "muted" });
              actions.push({ label: "Xoá", icon: <Trash2 />, onClick: () => handleDelete(item), tone: "red" });
              return (
                <GridCard
                  key={item._id}
                  title={userMap[item.userId] || item.userId}
                  mono={item.gameId}
                  media={(
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-sm text-white font-bold shrink-0">
                      {(userMap[item.userId] || "?").charAt(0).toUpperCase()}
                    </div>
                  )}
                  description={`${getGameIcon(item.gameId)} ${itemGameName(item)}`}
                  meta={`Lv.${item.level || 1} · ${formatNumberVN((item.experience || 0))} XP · ${item.gamesPlayed || 0} lượt chơi · ${item.questsCompleted || 0} NV${hasSave ? "" : " · chưa có bản lưu"}`}
                  footerActions={actions}
                />
              );
            }}
          />
        </>
      )}

      {editItem && (
        <Modal onClose={() => !saving && setEditItem(null)}>
          <div className="space-y-4">
            <h3 className="font-display text-xl text-ink">Sửa tiến trình</h3>
            <p className="text-sm text-[#8A7C63]">
              {userMap[editItem.userId] || editItem.userId} — {getGameIcon(editItem.gameId)} {getGameName(editItem.gameId)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "level", label: "Cấp độ" },
                { key: "experience", label: "Experience" },
                { key: "progress", label: "Progress %" },
                { key: "gamesPlayed", label: "Lượt chơi" },
                { key: "questsCompleted", label: "Nhiệm vụ" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-mono text-[#8A7C63] uppercase block mb-1">{f.label}</label>
                  <input type="number" value={editForm[f.key] ?? 0}
                    onChange={e => setEditForm(prev => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-paper text-ink text-sm font-body focus:outline-none focus:border-ticket" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <GhostButton onClick={() => setEditItem(null)} disabled={saving}>Hủy</GhostButton>
              <PrimaryButton onClick={handleSave} disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {saveItem && (
        <Modal onClose={() => { if (!savingSave) setSaveItem(null); }}>
          <div className="space-y-4 w-full">
            <div>
              <h3 className="font-display text-xl text-ink">{"\u{1F4BE}"} Save — {itemGameName(saveItem)}</h3>
              <p className="text-sm text-[#8A7C63]">
                {userMap[saveItem.userId] || saveItem.userId} · <span className="font-mono text-xs">{saveItem.gameId}</span>
                {saveItem.lastPlayedAt ? ` · chơi gần nhất: ${formatDateTimeVN(saveItem.lastPlayedAt)}` : ""}
              </p>
              {!isAdmin && (
                <p className="mt-1 text-xs font-semibold text-ticket">Chỉ quản trị mới sửa được dữ liệu save — bạn đang xem.</p>
              )}
            </div>
            <div className="max-h-[55vh] overflow-y-auto space-y-3 pr-1">
              {saveDraft.map((d, i) => (
                <div key={d.key} className="rounded-xl border border-ink/10 bg-paper p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-ink truncate">{d.key}</span>
                    <span className="text-[10px] text-[#8A7C63] shrink-0 ml-2">
                      {d.at ? formatDateTimeVN(d.at) : "—"}
                      {d.text !== d.origText && <span className="text-violet-500 font-bold"> · đã sửa</span>}
                    </span>
                  </div>
                  <textarea
                    value={d.text}
                    readOnly={!isAdmin}
                    onChange={(e) => setSaveDraft((prev) => prev.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                    rows={8}
                    spellCheck={false}
                    className={`w-full rounded-lg border border-ink/10 p-2.5 font-mono text-[11px] leading-relaxed text-ink focus:outline-none focus:border-ticket ${isAdmin ? "bg-white" : "bg-ink/5 text-ink/70"}`}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <GhostButton onClick={() => setSaveItem(null)} disabled={savingSave}>Đóng</GhostButton>
              {isAdmin && (
                <PrimaryButton onClick={handleSaveState} disabled={savingSave}>
                  {savingSave ? "Đang lưu..." : "Lưu save"}
                </PrimaryButton>
              )}
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
