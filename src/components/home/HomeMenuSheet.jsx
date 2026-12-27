import { Bell, KeyRound, RefreshCw, Send, Sparkles, Star, X } from "lucide-react";
import { IconLogout, IconTrash } from "../ui";
import { getLevelProgress } from "../../lib/utils.js";
import { buildMenuGroups, MENU_TINTS } from "./menuConfig.js";
import MenuNotifications from "./MenuNotifications.jsx";

function MenuUtil({ variant, tint: [bg, color], icon, label, onClick, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={variant ? `gq-menu-util gq-menu-util--${variant}` : "gq-menu-util"}>
      <span className="gq-menu-util__ico" style={{ background: bg, color }}>{icon}</span>
      <span className="gq-menu-util__label">{label}</span>
    </button>
  );
}

export default function HomeMenuSheet({
  userAuth, coins, stars, walletLoaded, notifications, unreadCount, menuNotifOpen, onToggleNotifs,
  onOpenNotif, onMarkAllRead, chatUnread, pendingTaskCount, onNavClick, onClose,
  onUserLogin, onUserRegister, onUserLogout, cancelMenuClose, scheduleMenuClose, push,
}) {
  const {
    pushStatus, testingPush, pushMessage, resettingCache, cacheMsg,
    handleEnablePush, handleTestPush, handleResetDevices, handleResetCache,
  } = push;
  const lv = getLevelProgress(coins);
  const sheetGroups = buildMenuGroups(userAuth);

  return (
            <div className="gq-sheet gq-menu-root" role="dialog" aria-label="Menu" onMouseEnter={cancelMenuClose} onMouseLeave={scheduleMenuClose}>
        <div className="gq-sheet__head">
          <div className="gq-sheet__head-main">
            <span className="gq-sheet__t">Menu</span>
            {userAuth?.user && (
              <span className="gq-sheet__meta">
                {walletLoaded
                  ? <>{userAuth.user.name} · Lv {lv.level} · <Star className="w-3 h-3 text-amber-400" /> {stars}</>
                  : <>{userAuth.user.name} · Đang tải số dư…</>}
              </span>
            )}
          </div>
          <div className="gq-sheet__head-actions">
            {/* Thông báo ở một góc riêng nhỏ (Nguyên 20/12 tối): chuông
                cạnh nút đóng kèm badge chưa đọc, bấm mở panel nhỏ ngay
                dưới đầu Menu — không chiếm khối lớn dưới lưới nữa. */}
            {userAuth?.user && (
              <button
                type="button"
                className={`gq-sheet__iconbtn${menuNotifOpen ? " gq-sheet__iconbtn--on" : ""}`}
                onClick={() => { onToggleNotifs(); }}
                aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
                aria-expanded={menuNotifOpen}
                title="Thông báo"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {unreadCount > 0 && <span className="gq-sheet__iconbtn-n">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
            )}
            <button type="button" onClick={() => onClose()} className="gq-sheet__iconbtn" aria-label="Đóng"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="gq-sheet__body">
          {menuNotifOpen && userAuth?.user && (
            <MenuNotifications notifications={notifications} unreadCount={unreadCount} onOpen={onOpenNotif} onMarkAll={onMarkAllRead} />
          )}
          {/* Khám phá — TOÀN BỘ điểm đến điều hướng. Hàng tab ngang trên
              header đã bỏ (2026-11-09) nên danh sách này là nơi giữ mọi
              mục của hàng tab cũ + popover "Thêm": không mất điểm đến
              nào khi dọn header. Mọi mục đều vào hẳn một trang riêng
              (Nguyên 20/12 tối: không cuộn xuống section ở home nữa). */}
          <div className="gq-menu-groups">
            {sheetGroups.map((group) => (
              <section key={group.key} className={`gq-menu-group gq-menu-group--${group.key}`} aria-label={group.label}>
                <p className="gq-menu-group__t">
                  <span className="gq-menu-group__dot" style={{ background: group.color }} aria-hidden="true" />
                  {group.label}
                </p>
                <div className="gq-menu-grid">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const [tintBg, tintFg] = MENU_TINTS[item.key] || ["#EEF3FC", "#475569"];
                    return (
                      <button
                        key={item.key}
                        onClick={() => onNavClick(item)}
                        className="gq-menu-item"
                      >
                        <span className="gq-menu-item__ico" style={{ background: tintBg, color: tintFg }}>
                          <Icon className="gq-menu-item__svg" strokeWidth={2.1} aria-hidden="true" />
                          {item.badge && pendingTaskCount > 0 && (
                            <span className="gq-menu-item__badge">{pendingTaskCount}</span>
                          )}
                          {item.key === "chat" && chatUnread > 0 && (
                            <span className="gq-menu-item__badge">{chatUnread > 99 ? "99+" : chatUnread}</span>
                          )}
                        </span>
                        <span className="gq-menu-item__label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
          <div className="gq-menu-footer">
            {/* Hàng tiện ích: thông báo đẩy. Xóa cache tách thành box riêng
                bên dưới; Admin Dashboard đã có nút trên header. */}
            <div className="gq-menu-utils">
              {userAuth?.user && (
                <MenuUtil tint={["#FFEDD5", "#EA580C"]} icon={<Bell className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" />}
                  label={testingPush ? "Đang bật..." : pushStatus.permission === "granted" ? "Đã bật thông báo đẩy" : "Bật thông báo đẩy"}
                  onClick={handleEnablePush} disabled={testingPush} />
              )}
              {userAuth?.user && pushStatus.permission === "granted" && (
                <>
                  <MenuUtil tint={["#DBEAFE", "#2563EB"]} icon={<Send className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" />}
                    label={testingPush ? "Đang gửi..." : "Gửi thử thông báo"} onClick={handleTestPush} disabled={testingPush} />
                  <MenuUtil tint={["#FFE4E6", "#E11D48"]} icon={<IconTrash className="gq-menu-util__svg" aria-hidden="true" />}
                    label="Reset thiết bị" onClick={handleResetDevices} disabled={testingPush} />
                </>
              )}
            </div>
            <div className="gq-menu-account">
              {userAuth?.user ? (
                <MenuUtil variant="danger" tint={["#FFE4E6", "#E11D48"]} icon={<IconLogout className="gq-menu-util__svg" aria-hidden="true" />}
                  label="Đăng xuất" onClick={() => { onUserLogout(); onClose(); }} />
              ) : (
                <>
                  <MenuUtil variant="login" tint={["#DBEAFE", "#2563EB"]} icon={<KeyRound className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" />}
                    label="Đăng nhập" onClick={() => { onClose(); onUserLogin(); }} />
                  <MenuUtil variant="register" tint={["#FEF3C7", "#B45309"]} icon={<Sparkles className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" />}
                    label="Đăng ký" onClick={() => { onClose(); onUserRegister(); }} />
                </>
              )}
            </div>
          </div>
          <div className="gq-menu-cachebox">
            <span className="gq-menu-cachebox__txt">
              <b>Bộ nhớ tạm</b>
              <small>Dọn dữ liệu tạm khi ứng dụng tải chậm.</small>
            </span>
            <MenuUtil variant="cache" tint={["#CCFBF1", "#0F766E"]} icon={<RefreshCw className={`gq-menu-util__svg ${resettingCache ? "animate-spin" : ""}`} strokeWidth={2.1} aria-hidden="true" />}
              label={resettingCache ? "Đang xóa cache..." : "Xóa cache"} onClick={handleResetCache} disabled={resettingCache} />
          </div>
          {(pushMessage || cacheMsg) && (
            <p className="gq-menu-utils__msg">{pushMessage || cacheMsg}</p>
          )}
        </div>
    </div>
  );
}
