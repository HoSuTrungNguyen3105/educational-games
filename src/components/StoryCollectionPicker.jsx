import { Modal } from "./ui";
import { navigate } from "../lib/router.js";
import { OFFLINE_GAME_MANIFEST, STORY_COLLECTION } from "../games/offline/games-src/manifest.js";
import { thumbnailForGame } from "../lib/gameThumbnail.js";

/**
 * Hộp chọn truyện của mục "Truyện tương tác" (gom 4 truyện offline):
 * trang chủ và trang Danh mục hiện một thẻ chung, bấm vào mở hộp này
 * rồi chọn từng truyện. Danh sách lấy từ manifest theo `collection`.
 */
export const STORY_GAMES = OFFLINE_GAME_MANIFEST.filter(
  (g) => g.collection === STORY_COLLECTION.id
);

export function StoryCollectionPicker({ open, onClose }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose}>
      <h3 className="font-display text-xl text-ink mb-1">📖 {STORY_COLLECTION.name}</h3>
      <p className="text-sm text-[#8A7C63] mb-4">Chọn một truyện để bắt đầu đọc và phá án nhé!</p>
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        {STORY_GAMES.map((g) => {
          const thumb = thumbnailForGame(g);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => { onClose(); navigate(`/offline/${g.id}`); }}
              className="text-left rounded-2xl border border-ink/10 overflow-hidden bg-white hover:border-gold/60 hover:shadow-md transition"
              aria-label={`Đọc truyện ${g.name}`}
            >
              <span className="block aspect-[4/3] bg-[#334155] overflow-hidden">
                {thumb && <img src={thumb} alt="" loading="lazy" className="w-full h-full object-cover" />}
              </span>
              <span className="block px-3 py-2.5">
                <span className="block font-display text-ink leading-snug">{g.name}</span>
                <span className="block text-xs text-[#8A7C63] mt-0.5">{g.tag}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
