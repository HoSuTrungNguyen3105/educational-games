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
      <tr key={u.id} className="edu-border-t edu-border-ink-5 edu-hover-bg-ink-0-02 edu-transition">
        <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-body edu-text-ink">
          <div className="edu-flex edu-items-center edu-gap-2">
            <div className="edu-w-7 edu-h-7 edu-rounded-full edu-bg-gradient-to-br edu-from-purple-400 edu-to-pink-400 edu-flex edu-items-center edu-justify-center edu-text-xs edu-text-white edu-font-bold edu-shrink-0">
              {(u.name || "?").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="edu-font-semibold edu-truncate edu-max-w-180px">{u.name || u.username}</p>
              <p className="edu-text-10px edu-text-8a7c63 edu-font-mono edu-truncate edu-max-w-180px">@{u.username}</p>
            </div>
          </div>
        </td>
        <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-ink">{getRoleLabel(u.role)}</td>
        <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-font-bold edu-text-gold">{formatNumberVN((u.coins || 0))}</td>
        <td className="edu-py-2-5 edu-px-3">
          <div className="edu-flex edu-items-center edu-gap-1-5">
            <span>{getLevelEmoji(lv.level)}</span>
            <span className="edu-text-sm edu-font-semibold edu-text-ink">Lv.{lv.level}</span>
            <span className="edu-text-10px edu-font-mono edu-text-8a7c63">{getLevelTitle(lv.level)}</span>
          </div>
        </td>
      </tr>
    );
  };

  const progressHeaders = ["Người dùng", "Game", "Cấp độ", "XP", "Lượt chơi", "Nhiệm vụ", "Thao tác"];
  const renderProgressRow = (item) => (
    <tr key={item._id} className="edu-border-t edu-border-ink-5 edu-hover-bg-ink-0-02 edu-transition">
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-body edu-text-ink">
        <div className="edu-flex edu-items-center edu-gap-2">
          <div className="edu-w-7 edu-h-7 edu-rounded-full edu-bg-gradient-to-br edu-from-purple-400 edu-to-pink-400 edu-flex edu-items-center edu-justify-center edu-text-xs edu-text-white edu-font-bold edu-shrink-0">
            {(userMap[item.userId] || "?").charAt(0).toUpperCase()}
          </div>
          <p className="edu-font-semibold edu-truncate edu-max-w-140px">{userMap[item.userId] || item.userId}</p>
        </div>
      </td>
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-body edu-text-ink">
        <span className="edu-inline-flex edu-items-center edu-gap-1">
          <span>{getGameIcon(item.gameId)}</span>
          <span className="edu-truncate edu-max-w-120px">{itemGameName(item)}</span>
        </span>
      </td>
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-ink">{item.level || 1}</td>
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-ink">{formatNumberVN((item.experience || 0))}</td>
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-8a7c63">{item.gamesPlayed || 0}</td>
      <td className="edu-py-2-5 edu-px-3 edu-text-sm edu-font-mono edu-text-8a7c63">{item.questsCompleted || 0}</td>
      <td className="edu-py-2-5 edu-px-3">
        <div className="edu-flex edu-items-center edu-gap-1-5">
          <button onClick={() => openEdit(item)} className="edu-text-xs edu-font-semibold edu-text-ticket edu-hover-underline">Sửa</button>
          {item.gameState?.entries && Object.keys(item.gameState.entries).length
            ? <button onClick={() => openSave(item)} className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-semibold edu-text-violet-500 edu-hover-underline"><Save className="edu-w-3 edu-h-3" /> Lưu</button>
            : <span className="edu-text-10px edu-text-ink-30">chưa có bản lưu</span>}
          <button onClick={() => handleDelete(item)} className="edu-text-xs edu-font-semibold edu-text-red-400 edu-hover-underline">Xóa</button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="edu-space-y-5">
      <ManagementHeader subtitle="Quản trị" title="Xu & Tiến trình người chơi" />

      <div className="edu-flex edu-gap-2">
        <button onClick={() => setTab("users")}
          className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-xl edu-text-sm edu-font-semibold edu-transition ${tab === "users" ? "edu-bg-gold-20 edu-text-gold" : "edu-text-8a7c63 edu-hover-bg-ink-5"}`}>
          <Users className="edu-w-4 edu-h-4" /> Xu & Hạng
        </button>
        <button onClick={() => setTab("progress")}
          className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-xl edu-text-sm edu-font-semibold edu-transition ${tab === "progress" ? "edu-bg-gold-20 edu-text-gold" : "edu-text-8a7c63 edu-hover-bg-ink-5"}`}>
          <BarChart3 className="edu-w-4 edu-h-4" /> Tiến trình game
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
                  <div className="edu-w-9 edu-h-9 edu-rounded-full edu-bg-gradient-to-br edu-from-purple-400 edu-to-pink-400 edu-flex edu-items-center edu-justify-center edu-text-sm edu-text-white edu-font-bold edu-shrink-0">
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
          <div className="edu-flex edu-flex-wrap edu-gap-3">
            <select value={filterUser} onChange={e => setFilterUser(e.target.value)}
              className="note-card edu-px-3 edu-py-2 edu-text-sm edu-font-body edu-text-ink edu-border-ink-10 edu-focus-border-ticket">
              <option value="">Tất cả người dùng</option>
              {allUserIds.map(uid => (
                <option key={uid} value={uid}>{userMap[uid] || uid}</option>
              ))}
            </select>
            <select value={filterGame} onChange={e => setFilterGame(e.target.value)}
              className="note-card edu-px-3 edu-py-2 edu-text-sm edu-font-body edu-text-ink edu-border-ink-10 edu-focus-border-ticket">
              <option value="">Tất cả game</option>
              {allGameIds.map(gid => (
                <option key={gid} value={gid}>{getGameIcon(gid)} {getGameName(gid)}</option>
              ))}
            </select>
            {(filterUser || filterGame) && (
              <button onClick={() => { setFilterUser(""); setFilterGame(""); }}
                className="edu-text-xs edu-text-ticket edu-font-semibold edu-hover-underline edu-self-center">Xóa bộ lọc</button>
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
                    <div className="edu-w-9 edu-h-9 edu-rounded-full edu-bg-gradient-to-br edu-from-purple-400 edu-to-pink-400 edu-flex edu-items-center edu-justify-center edu-text-sm edu-text-white edu-font-bold edu-shrink-0">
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
          <div className="edu-space-y-4">
            <h3 className="edu-font-display edu-text-xl edu-text-ink">Sửa tiến trình</h3>
            <p className="edu-text-sm edu-text-8a7c63">
              {userMap[editItem.userId] || editItem.userId} — {getGameIcon(editItem.gameId)} {getGameName(editItem.gameId)}
            </p>
            <div className="edu-grid edu-grid-cols-2 edu-gap-3">
              {[
                { key: "level", label: "Cấp độ" },
                { key: "experience", label: "Experience" },
                { key: "progress", label: "Progress %" },
                { key: "gamesPlayed", label: "Lượt chơi" },
                { key: "questsCompleted", label: "Nhiệm vụ" },
              ].map(f => (
                <div key={f.key}>
                  <label className="edu-text-xs edu-font-mono edu-text-8a7c63 edu-uppercase edu-block edu-mb-1">{f.label}</label>
                  <input type="number" value={editForm[f.key] ?? 0}
                    onChange={e => setEditForm(prev => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="edu-w-full edu-px-4 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-text-ink edu-text-sm edu-font-body edu-focus-outline-none edu-focus-border-ticket" />
                </div>
              ))}
            </div>
            <div className="edu-flex edu-flex-wrap edu-justify-end edu-gap-3 edu-pt-2">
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
          <div className="edu-space-y-4 edu-w-full">
            <div>
              <h3 className="edu-font-display edu-text-xl edu-text-ink">{"\u{1F4BE}"} Save — {itemGameName(saveItem)}</h3>
              <p className="edu-text-sm edu-text-8a7c63">
                {userMap[saveItem.userId] || saveItem.userId} · <span className="edu-font-mono edu-text-xs">{saveItem.gameId}</span>
                {saveItem.lastPlayedAt ? ` · chơi gần nhất: ${formatDateTimeVN(saveItem.lastPlayedAt)}` : ""}
              </p>
              {!isAdmin && (
                <p className="edu-mt-1-cc2c9a edu-text-xs edu-font-semibold edu-text-ticket">Chỉ quản trị mới sửa được dữ liệu save — bạn đang xem.</p>
              )}
            </div>
            <div className="edu-max-h-55vh edu-overflow-y-auto edu-space-y-3 edu-pr-1">
              {saveDraft.map((d, i) => (
                <div key={d.key} className="edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper edu-p-3">
                  <div className="edu-flex edu-items-center edu-justify-between edu-mb-2">
                    <span className="edu-text-xs edu-font-mono edu-font-bold edu-text-ink edu-truncate">{d.key}</span>
                    <span className="edu-text-10px edu-text-8a7c63 edu-shrink-0 edu-ml-2">
                      {d.at ? formatDateTimeVN(d.at) : "—"}
                      {d.text !== d.origText && <span className="edu-text-violet-500 edu-font-bold"> · đã sửa</span>}
                    </span>
                  </div>
                  <textarea
                    value={d.text}
                    readOnly={!isAdmin}
                    onChange={(e) => setSaveDraft((prev) => prev.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                    rows={8}
                    spellCheck={false}
                    className={`edu-w-full edu-rounded-lg edu-border edu-border-ink-10 edu-p-2-5 edu-font-mono edu-text-11px edu-leading-relaxed edu-text-ink edu-focus-outline-none edu-focus-border-ticket ${isAdmin ? "edu-bg-white" : "edu-bg-ink-5 edu-text-ink-70"}`}
                  />
                </div>
              ))}
            </div>
            <div className="edu-flex edu-flex-wrap edu-justify-end edu-gap-3 edu-pt-2">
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
