import { IconClose, Modal } from "./ui";
import { navigate } from "../lib/router.js";
import { OFFLINE_GAME_MANIFEST, STORY_COLLECTION, canAccessAgeRestrictedContent } from "../games/offline/games-src/manifest.js";
import { thumbnailForGame } from "../lib/gameThumbnail.js";

/**
 * Hộp chọn truyện của mục "Truyện tương tác" (gom 4 truyện offline):
 * trang chủ và trang Danh mục hiện một thẻ chung, bấm vào mở hộp này
 * rồi chọn từng truyện. Danh sách lấy từ manifest theo `collection`.
 */
export const STORY_GAMES = OFFLINE_GAME_MANIFEST.filter(
  (g) => g.collection === STORY_COLLECTION.id
);

const STORY_DESCRIPTIONS = {
  "dem-tim-manh-ghep": "Đêm hội trường, bức tranh lớp học bị xé thành năm mảnh. Cùng nhóm bạn lần theo dấu chân ướt, giải mã tủ khóa và đối mặt bóng người cuối hành lang trước khi trời sáng.",
  "tin-nhan-2359": "Một năm sau ngày hội cuối cấp, tin nhắn lúc 23:59 kéo năm người bạn trở lại ngôi trường bỏ hoang. Mỗi lựa chọn đều để lại dấu vết và mở ra một kết thúc khác.",
  "mua-pho-co": "Hà Nội năm 1936 giữa cơn bão: một thương gia cổ vật chết trong phòng làm việc. Đi khắp phố cổ, hỏi đúng câu và chọn đúng người nói dối.",
  "mua-pho-co-2": "Vụ án phố cổ tiếp nối với nhiều nhân vật, manh mối và cú lật mới. Thu thập chứng cứ qua bốn hồi rồi buộc tội bằng ba chứng cứ then chốt.",
  "vu-an-trang-vien-kuroda": "Bão tuyết cô lập trang viên Kuroda trên núi. Thẩm vấn nhân chứng, lục soát hiện trường và xác định hung thủ cùng hung khí trước khi lượt điều tra cạn kiệt.",
};

export function StoryCollectionPicker({ open, onClose, userAuth }) {
  if (!open || !canAccessAgeRestrictedContent(userAuth?.user)) return null;
  return (
    <Modal onClose={onClose} wide mobileFullscreen contentClassName="!max-w-3xl">
      <div className="shrink-0 flex items-start justify-between gap-3 px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-3 sm:px-0 sm:pt-0 sm:pb-0 sm:mb-4">
        <div className="min-w-0">
          <h3 className="font-display text-xl text-ink mb-1">📖 {STORY_COLLECTION.name}</h3>
          <p className="text-sm text-[#8A7C63]">Chọn một truyện để bắt đầu đọc và phá án nhé!</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="shrink-0 grid place-items-center w-10 h-10 rounded-full border border-ink/10 bg-white/80 text-ink hover:bg-ink/5 transition"
        >
          <IconClose className="w-5 h-5" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-[calc(20px+env(safe-area-inset-bottom,0px))] sm:px-0 sm:pt-0 sm:pb-0">
        {STORY_GAMES.map((g) => {
          const thumb = thumbnailForGame(g);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => { onClose(); navigate(`/offline/${g.id}`); }}
              className="flex flex-row items-stretch text-left rounded-2xl border border-ink/10 overflow-hidden bg-white hover:border-gold/60 hover:shadow-md transition"
              aria-label={`Đọc truyện ${g.name}`}
            >
              <span className="block w-28 shrink-0 sm:w-56 aspect-[4/3] bg-[#334155] overflow-hidden">
                {thumb && <img src={thumb} alt="" loading="lazy" className="w-full h-full object-cover" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-2.5 sm:px-5 sm:py-4">
                <span className="block font-display text-base text-ink leading-snug sm:text-xl">{g.name}</span>
                <span className="block text-xs font-semibold text-[#8A7C63] mt-0.5">{g.tag}</span>
                <span className="mt-1.5 block text-xs leading-relaxed text-ink/70 sm:text-sm">{STORY_DESCRIPTIONS[g.id] || g.tag}</span>
                <span className="mt-2 block text-xs font-bold text-purple-700">Đọc truyện →</span>
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
