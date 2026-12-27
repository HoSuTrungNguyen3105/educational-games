// Layout dùng chung Trang của bé: cùng thứ tự danh tính → số liệu →
// điều hướng → nội dung trên mobile/desktop. Sidebar desktop và thẻ
// danh tính mobile đọc cùng vm nên avatar/pet/lớp/xu/sao/cấp độ không lệch.
import { Coins, Star } from "lucide-react";
import { AvatarWithBadge, LevelBar } from "../profile/ProfileSections.jsx";
import { DressUpAvatarSmall } from "../../../components/avatar/DressUpAvatar.jsx";
import { outfitName } from "../../../lib/dressUpAvatar.js";
import { PANELS } from "./kidNav.js";

export function KidIdentityCard({ vm, kid }) {
  const { user, coins, stars, walletLoading, lv, outfit, outfitReady } = vm;
  const ready = vm.profileReady !== false;
  const className = vm.className || (kid?.grade ? `Lớp ${kid.grade}` : "Chưa xếp lớp");
  const petReady = !outfitReady || outfitReady.pet;
  return (
    <section
      className="mb-3 overflow-hidden rounded-3xl p-3.5 shadow-lg sm:p-4 lg:hidden"
      style={{ background: "var(--card)", border: "1px solid var(--line)" }}
      aria-label="Thông tin của bé"
    >
      <div className="flex items-center gap-3">
        <AvatarWithBadge vm={vm} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-display text-xl leading-tight text-ink">
            {user.name || "Bé yêu"}
          </h2>
          {ready ? (
            <p className="mt-0.5 break-words text-sm font-semibold text-ink/55">
              {className}{kid?.age ? ` · ${kid.age} tuổi` : ""} · Cấp {lv.level}
            </p>
          ) : (
            <div aria-label="Đang tải lớp và cấp độ" className="mt-1.5 h-4 w-36 animate-pulse rounded bg-ink/10" />
          )}
        </div>
        <div className="shrink-0 text-center">
          {petReady ? (
            <DressUpAvatarSmall
              kind="pet"
              state={outfit.pet.value}
              size={52}
              label={`Thú cưng ${outfitName("pet", outfit.pet.value)}`}
            />
          ) : (
            <div aria-label="Đang tải thú cưng" className="h-[52px] w-[52px] animate-pulse rounded-full bg-ink/10" />
          )}
          <p className="mt-0.5 max-w-[72px] break-words text-[10px] font-bold leading-tight text-ink/50">
            {petReady ? outfitName("pet", outfit.pet.value) || "Thú cưng" : "Thú cưng"}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { Icon: Coins, label: "Xu", value: coins, cls: "bg-amber-50 text-amber-700 border-amber-100" },
          { Icon: Star, label: "Sao", value: stars, cls: "bg-sky-50 text-sky-700 border-sky-100" },
        ].map(({ Icon, label, value, cls }) => (
          <div key={label} className={`flex min-w-0 items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-sm font-extrabold ${cls}`}>
            <Icon className="h-4 w-4 shrink-0" />
            <span className="break-all">{walletLoading ? "…" : Number(value || 0).toLocaleString("vi-VN")}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <LevelBar lv={lv} loading={!ready || walletLoading} />
      </div>
    </section>
  );
}

export function KidPanelNav({ activeId, onSelect }) {
  return (
    <nav
      className="mb-3 flex snap-x gap-2 overflow-x-auto pb-1.5 lg:hidden"
      aria-label="Khu vực trong trang"
    >
      {PANELS.map(({ id, label, Icon }) => {
        const active = id === activeId;
        return (
          <button
            key={id}
            onClick={() => onSelect(id)}
            aria-current={active ? "page" : undefined}
            className="flex min-h-11 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[13px] font-extrabold transition"
            style={active
              ? { background: "var(--accent)", color: "#fff" }
              : { background: "var(--card)", color: "var(--ink, #1d2b52)", border: "1px solid var(--line)" }}
          >
            <Icon className="h-4 w-4 shrink-0" /> {label}
          </button>
        );
      })}
    </nav>
  );
}
