import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, GridCard, ManagementHeader, ManagementTable, Modal, ConfirmModal, StatGrid } from "../../components/ui";
import { adminGameProgressService, statsService, userService } from '../../services/api.js'
import { getLevelTitle, getLevelEmoji } from '../../lib/utils.js'
import { getRoleLabel } from '../../config/roles.js'
import { matchesQuery } from '../../lib/searchText.js'
import { rangeAll } from '../../lib/rangePagination.js'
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
// Sổ XP server thưởng không phải game thật (metricsDefinitions): loại khỏi
// bảng/bộ lọc tiến trình, nhưng XP của nó vẫn nằm trong XP chuẩn ở summary.
const XP_LEDGER_GAME_ID = "__xp_ledger__";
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
  const [summary, setSummary] = useState(null);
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
    // Hai list xin khoảng "lấy tất cả" cho bảng; SỐ TỔNG + XP/cấp từng người
    // lấy từ summary một nguồn ở server (/stats/coin-progress: xu/sao từ ví
    // users.coins/stars, XP chuẩn như /auth/me, progress loại sổ XP) thay vì
    // client tự cộng — tự cộng từng lệch Hồ sơ ở XP cũ + tính cả sổ XP.
    Promise.all([
      adminGameProgressService.listAll(rangeAll()),
      userService.list(rangeAll()),
      statsService.coinProgress().catch(() => null),
    ])
      .then(([p, u, sum]) => { setProgress(p.items); setUsers(u.items); setSummary(sum); })
      .catch(e => setError(e.message || "Lỗi tải dữ liệu"));
  }, []);
  useEffect(() => { load(); }, [load]);

  const userMap = {};
  users.forEach(u => { userMap[u.id] = u.name || u.username; });
  // Progress của tài khoản đã xoá: gắn nhãn rõ thay vì in userId thô.
  const userLabel = (userId) => userMap[userId] || "Người dùng đã xoá";
  const realProgress = (progress || []).filter(p => p.gameId !== XP_LEDGER_GAME_ID);

  const filtered = realProgress.filter(p => {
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
    () => filtered.filter((p) => matchesQuery(queryProgress, userLabel(p.userId), p.userId, itemGameName(p), p.gameId)),
    // userMap dựng lại mỗi render từ users — deps theo users là đủ
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, queryProgress, users]
  );

  const allGameIds = [...new Set(realProgress.map(p => p.gameId))];
  const allUserIds = [...new Set(realProgress.map(p => p.userId))];
  // Fallback khi summary lỗi: cùng định nghĩa trên hai list đã tải (xu ví,
  // progress game thật); chỉ XP cũ users.xp là không khôi phục được ở client
  // vì listUsers đã ghi đè xp = tổng progress.
  const totalGlobalCoins = summary?.totalCoins ?? users.reduce((s, u) => s + Math.max(0, u.coins || 0), 0);
  const totalXp = summary?.totalXp ?? users.reduce((s, u) => s + Math.max(0, u.xp || 0), 0);
  const progressRecordCount = summary?.progressRecords ?? realProgress.length;
  const totalPlays = summary?.totalGamesPlayed
    ?? realProgress.reduce((s, p) => s + Math.max(0, p.gamesPlayed || 0), 0);
  const walletOf = (u) => summary?.byUser?.[String(u.id)] || {
    coins: Math.max(0, u.coins || 0),
    stars: Math.max(0, u.stars || 0),
    xp: Math.max(0, u.xp || 0),
    level: Math.floor(Math.max(0, u.xp || 0) / 120) + 1,
  };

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
      message: `Xóa tiến trình của "${userLabel(item.userId)}" trong game "${itemGameName(item)}"?`,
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

  const userHeaders = ["Người dùng", "Vai trò", "Xu (ví)", "Sao (ví)", "XP chuẩn", "Cấp (theo XP)"];
  const renderUserRow = (u) => {
    const w = walletOf(u);
    return (
      <tr key={u.id} className="coin__table-row">
        <td className="coin__cell">
          <div className="coin__layout admin-flex-row">
            <div className="coin__layout--2 admin-gradient-surface admin-flex-row admin-white-text admin-bg-surface admin-pill">
              {(u.name || "?").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="coin__text">{u.name || u.username}</p>
              <p className="coin__text--2 admin-muted-text">@{u.username}</p>
            </div>
          </div>
        </td>
        <td className="coin__cell--2">{getRoleLabel(u.role)}</td>
        <td className="coin__cell--3">{formatNumberVN(w.coins)}</td>
        <td className="coin__cell--3">{formatNumberVN(w.stars)}</td>
        <td className="coin__cell--3">{formatNumberVN(w.xp)}</td>
        <td className="coin__cell--4">
          <div className="coin__layout--3 admin-flex-row">
            <span>{getLevelEmoji(w.level)}</span>
            <span className="coin__text--3">Lv.{w.level}</span>
            <span className="coin__text--4 admin-muted-text">{getLevelTitle(w.level)}</span>
          </div>
        </td>
      </tr>
    );
  };

  const progressHeaders = ["Người dùng", "Game", "Cấp độ", "XP", "Lượt chơi", "Nhiệm vụ", "Thao tác"];
  const renderProgressRow = (item) => (
    <tr key={item._id} className="coin__table-row">
      <td className="coin__cell">
        <div className="coin__layout admin-flex-row">
          <div className="coin__layout--2 admin-gradient-surface admin-flex-row admin-white-text admin-bg-surface admin-pill">
            {userLabel(item.userId).charAt(0).toUpperCase()}
          </div>
          <p className="coin__text--5">{userLabel(item.userId)}</p>
        </div>
      </td>
      <td className="coin__cell">
        <span className="coin__text--6">
          <span>{getGameIcon(item.gameId)}</span>
          <span className="coin__text--7">{itemGameName(item)}</span>
        </span>
      </td>
      <td className="coin__cell--2">{item.level || 1}</td>
      <td className="coin__cell--2">{formatNumberVN((item.experience || 0))}</td>
      <td className="coin__cell--5 admin-muted-text">{item.gamesPlayed || 0}</td>
      <td className="coin__cell--5 admin-muted-text">{item.questsCompleted || 0}</td>
      <td className="coin__cell--4">
        <div className="coin__layout--3 admin-flex-row">
          <Button onClick={() => openEdit(item)} className="coin__button">Sửa</Button>
          {item.gameState?.entries && Object.keys(item.gameState.entries).length
            ? <Button onClick={() => openSave(item)} className="coin__button--2"><Save className="coin__save" /> Lưu</Button>
            : <span className="coin__text--8 admin-muted-text">chưa có bản lưu</span>}
          <Button onClick={() => handleDelete(item)} className="coin__button--3">Xóa</Button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="coin__block">
      <ManagementHeader subtitle="Quản trị" title="Xu & Tiến trình người chơi" />

      <div className="coin__layout--4 admin-flex-row">
        <Button onClick={() => setTab("users")}
          className={`coin__button--4 ${tab === "users" ? "coin__button--5 admin-bg-surface admin-accent-surface" : "coin__button--6 admin-muted-text"}`}>
          <Users className="coin__users" /> Xu & Hạng
        </Button>
        <Button onClick={() => setTab("progress")}
          className={`coin__button--4 ${tab === "progress" ? "coin__button--5 admin-bg-surface admin-accent-surface" : "coin__button--6 admin-muted-text"}`}>
          <BarChart3 className="coin__bar-chart3" /> Tiến trình game
        </Button>
      </div>

      <p className="coin__text--9 admin-muted-text">
        Một nguồn số: xu/sao từ ví tài khoản, XP chuẩn như Hồ sơ (gồm sổ XP server thưởng),
        bản ghi/lượt chơi chỉ tính game thật — không đổi theo bộ lọc bên dưới.
        {summary?.orphanProgressRecords > 0
          ? ` Có ${formatNumberVN(summary.orphanProgressRecords)} bản ghi của ${formatNumberVN(summary.orphanUsers)} người dùng đã xoá.`
          : ""}
      </p>
      <StatGrid stats={[
        { label: "Người dùng", value: summary?.users ?? users.length, icon: <Users /> },
        { label: "Tổng xu (ví)", value: formatNumberVN(totalGlobalCoins), icon: <Coins /> },
        { label: "Tổng XP chuẩn", value: formatNumberVN(totalXp), icon: <BarChart3 /> },
        { label: "Bản ghi tiến trình (game thật)", value: formatNumberVN(progressRecordCount), icon: <ClipboardList /> },
        { label: "Tổng lượt chơi (tiến trình)", value: formatNumberVN(totalPlays), icon: <Gamepad2 /> },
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
            const w = walletOf(u);
            const tone = u.role === "admin" ? "gold" : u.role === "teacher" ? "blue" : "mint";
            return (
              <GridCard
                key={u.id}
                title={u.name || u.username}
                badge={{ label: getRoleLabel(u.role), tone }}
                mono={`@${u.username}`}
                media={(
                  <div className="coin__management-table admin-gradient-surface admin-flex-row admin-white-text admin-bg-surface admin-pill">
                    {(u.name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                description={`${formatNumberVN(w.coins)} xu · ${formatNumberVN(w.stars)} sao · ${formatNumberVN(w.xp)} XP`}
                meta={`${getLevelEmoji(w.level)} Lv.${w.level} · ${getLevelTitle(w.level)}`}
              />
            );
          }}
        />
      )}

      {tab === "progress" && (
        <>
          <div className="coin__layout--5 admin-flex-row">
            <Select variant="plain" eventChange value={filterUser} onChange={e => setFilterUser(e.target.value)}
              className="coin__select note-card">
              <option value="">Tất cả người dùng</option>
              {allUserIds.map(uid => (
                <option key={uid} value={uid}>{userLabel(uid)}</option>
              ))}
            </Select>
            <Select variant="plain" eventChange value={filterGame} onChange={e => setFilterGame(e.target.value)}
              className="coin__select note-card">
              <option value="">Tất cả game</option>
              {allGameIds.map(gid => (
                <option key={gid} value={gid}>{getGameIcon(gid)} {getGameName(gid)}</option>
              ))}
            </Select>
            {(filterUser || filterGame) && (
              <Button onClick={() => { setFilterUser(""); setFilterGame(""); }}
                className="coin__button--7">Xóa bộ lọc</Button>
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
                  title={userLabel(item.userId)}
                  mono={item.gameId}
                  media={(
                    <div className="coin__management-table admin-gradient-surface admin-flex-row admin-white-text admin-bg-surface admin-pill">
                      {userLabel(item.userId).charAt(0).toUpperCase()}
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
          <div className="coin__block--2">
            <h3 className="coin__subsection-title">Sửa tiến trình</h3>
            <p className="coin__text--9 admin-muted-text">
              {userLabel(editItem.userId)} — {getGameIcon(editItem.gameId)} {getGameName(editItem.gameId)}
            </p>
            <div className="coin__grid">
              {[
                { key: "level", label: "Cấp độ" },
                { key: "experience", label: "Experience" },
                { key: "progress", label: "Progress %" },
                { key: "gamesPlayed", label: "Lượt chơi" },
                { key: "questsCompleted", label: "Nhiệm vụ" },
              ].map(f => (
                <div key={f.key}>
                  <label className="coin__label admin-muted-text">{f.label}</label>
                  <Input variant="plain" eventChange type="number" value={editForm[f.key] ?? 0}
                    onChange={e => setEditForm(prev => ({ ...prev, [f.key]: Number(e.target.value) }))}
                    className="coin__field admin-paper-surface admin-bg-surface" />
                </div>
              ))}
            </div>
            <div className="coin__layout--6 admin-flex-row">
              <Button variant="ghost" onClick={() => setEditItem(null)} disabled={saving}>Hủy</Button>
              <Button variant="primary" onClick={handleSave} disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {saveItem && (
        <Modal onClose={() => { if (!savingSave) setSaveItem(null); }}>
          <div className="coin__block--3">
            <div>
              <h3 className="coin__subsection-title">{"\u{1F4BE}"} Save — {itemGameName(saveItem)}</h3>
              <p className="coin__text--9 admin-muted-text">
                {userLabel(saveItem.userId)} · <span className="coin__text--10">{saveItem.gameId}</span>
                {saveItem.lastPlayedAt ? ` · chơi gần nhất: ${formatDateTimeVN(saveItem.lastPlayedAt)}` : ""}
              </p>
              {!isAdmin && (
                <p className="coin__text--11">Chỉ quản trị mới sửa được dữ liệu save — bạn đang xem.</p>
              )}
            </div>
            <div className="coin__block--4">
              {saveDraft.map((d, i) => (
                <div key={d.key} className="coin__panel admin-paper-surface admin-bg-surface">
                  <div className="coin__layout--7 admin-flex-row">
                    <span className="coin__text--12">{d.key}</span>
                    <span className="coin__text--13 admin-muted-text">
                      {d.at ? formatDateTimeVN(d.at) : "—"}
                      {d.text !== d.origText && <span className="coin__text--14"> · đã sửa</span>}
                    </span>
                  </div>
                  <Input type="textarea" variant="plain" eventChange
                    value={d.text}
                    readOnly={!isAdmin}
                    onChange={(e) => setSaveDraft((prev) => prev.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                    rows={8}
                    spellCheck={false}
                    className={`coin__textarea ${isAdmin ? "coin__textarea--2 admin-bg-surface" : "coin__textarea--3 admin-muted-text admin-bg-surface admin-accent-surface"}`}
                  />
                </div>
              ))}
            </div>
            <div className="coin__layout--6 admin-flex-row">
              <Button variant="ghost" onClick={() => setSaveItem(null)} disabled={savingSave}>Đóng</Button>
              {isAdmin && (
                <Button variant="primary" onClick={handleSaveState} disabled={savingSave}>
                  {savingSave ? "Đang lưu..." : "Lưu save"}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}
