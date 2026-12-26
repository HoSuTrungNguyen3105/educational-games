import { Modal } from "./ui";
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
    <Modal onClose={onClose} wide contentClassName="!max-w-3xl">
      <h3 className="font-display text-xl text-ink mb-1">📖 {STORY_COLLECTION.name}</h3>
      <p className="text-sm text-[#8A7C63] mb-4">Chọn một truyện để bắt đầu đọc và phá án nhé!</p>
      <div className="flex flex-col gap-3">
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
