import { BookOpen, Gamepad2, House, PawPrint, Play, Sprout, Trophy } from "lucide-react";

/* Sáu thẻ màu lớn ở chân khung cảnh học viện (ảnh mẫu 23/12). Mọi thẻ
 * đều mở đúng route/section thật của EduPlay — "Trang Trí Nhà Cửa" vào
 * tủ đồ thú cưng, "Nông Trại Vui Vẻ" vào khu vườn. */
export default function HomeAcademyCategories({ goTo, scrollTo, className = "" }) {
  const items = [
    { key: "learn", icon: BookOpen, label: "Game\nHọc Tập", tone: "pink", onClick: () => scrollTo("games-section") },
    { key: "fun", icon: Gamepad2, label: "Game\nGiải Trí", tone: "blue", onClick: () => scrollTo("offline-section") },
    { key: "quiz", icon: Trophy, label: "Thử Thách\nTrí Tuệ", tone: "green", onClick: () => goTo("/question-sets") },
    { key: "pet", icon: PawPrint, label: "Nuôi\nThú Cưng", tone: "violet", onClick: () => goTo("/kid-dashboard/x-pet") },
    { key: "home", icon: House, label: "Trang Trí\nNhà Cửa", tone: "amber", onClick: () => goTo("/pet-wardrobe") },
    { key: "farm", icon: Sprout, label: "Nông Trại\nVui Vẻ", tone: "lime", onClick: () => goTo("/garden") },
  ];
  return (
    <nav className={`gq-academy-cats ${className}`} aria-label="Khu vực chơi chính">
      {items.map(({ key, icon: Icon, label, tone, onClick }) => (
        <button key={key} type="button" className={`gq-academy-cat gq-academy-cat--${tone}`} onClick={onClick}>
          <span className="gq-academy-cat__ico" aria-hidden="true"><Icon /></span>
          <span className="gq-academy-cat__lbl">{label}</span>
          <span className="gq-academy-cat__play" aria-hidden="true"><Play fill="currentColor" /></span>
        </button>
      ))}
    </nav>
  );
}
