/**
 * PetLiveStage.jsx — sân khấu pet SỐNG ở trang /pet, vẽ ĐÚNG con pet bé
 * đã chọn trong hồ sơ.
 *
 * Vì sao thay PetCatStage? Sân khấu cũ vẽ tay một con MÈO cố định nên dù
 * hồ sơ lưu pet nào (chó/mèo/loài khác, bộ đồ nào) vào /pet cũng chỉ thấy
 * đúng con mèo đó. Component này vẽ bằng `DressUpAvatar kind="pet"` với
 * `state = pet.look` — CÙNG nguồn diện mạo với trang Profile, trang chủ
 * và HUD game (xem components/pet/PetAvatar.jsx) — nên pet ở mọi nơi
 * luôn là một con duy nhất như trong database.
 *
 * Chuyển động bọc NGOÀI hình pet (không phụ thuộc khớp trong SVG):
 *   • idle      — tự đi qua lại chậm trong phòng (translateX), tới đầu
 *                 bên kia thì DỪNG và LẬT NGANG (lớp __flip) cho đuôi về
 *                 phía sau theo hướng đi, chân nhún theo nhịp bước.
 *   • eating    — cúi xuống bát ăn, bát hiện ở chân.
 *   • cuddle-*  — nảy vui + tim bay.
 *   • celebrate — nhảy lên 2 nhịp.
 *   • đói (<30) — đi chậm lại, hình hơi xìu.
 * Bong bóng thoại theo trạng thái, cùng câu chữ với sân khấu cũ.
 */
import { useMemo } from "react";
import DressUpAvatar from "../avatar/DressUpAvatar.jsx";
import "../../styles/components/pet/pet-live.css";

const ACTIONS = ["idle", "eating", "cuddle-chin", "cuddle-back", "celebrate"];

export default function PetLiveStage({ pet, action = "idle", line, size = 220 }) {
    const care = pet?.care || {};
    const hungry = typeof care.hunger === "number" && care.hunger < 30;
    const happiness = typeof care.happiness === "number" ? care.happiness : null;

    const act = ACTIONS.includes(action) ? action : "idle";
    const eating = act === "eating";
    const cuddling = act === "cuddle-chin" || act === "cuddle-back";
    const celebrating = act === "celebrate";

    const speech = useMemo(() => {
        if (line) return line;
        if (eating) return "Ngon quá đi! Cảm ơn bạn!";
        if (cuddling) return "Mình thích lắm!";
        if (celebrating) return "Hoan hô! Vui quá!";
        if (hungry) return "Mình đói quá… Cho mình ăn nhé!";
        if (happiness !== null && happiness >= 85) return "Hôm nay mình vui lắm!";
        return "Cùng học bài với mình nhé!";
    }, [line, eating, cuddling, celebrating, hungry, happiness]);

    const rootClass = [
        "pet-live",
        eating ? "pet-live--eating" : "",
        cuddling ? "pet-live--cuddle" : "",
        celebrating ? "pet-live--jump" : "",
        hungry ? "pet-live--hungry" : "",
    ].filter(Boolean).join(" ");

    return (
        <div className={rootClass} data-action={act}>
            <div className="pet-live__bubble">{speech}</div>
            <div className="pet-live__rug" aria-hidden="true" />
            <div className="pet-live__wander">
                <div className="pet-live__flip">
                    <div className={`pet-live__bob ${celebrating ? "av-state-jump" : act === "idle" ? "av-state-walk" : "av-state-idle"}`}>
                        <DressUpAvatar
                            kind="pet"
                            state={pet?.look ?? null}
                            size={size}
                            label={pet?.name || "Thú cưng"}
                            animation={celebrating ? "jump" : act === "idle" ? "walk" : "idle"}
                        />
                    </div>
                </div>
            </div>
            {eating && <div className="pet-live__bowl" aria-hidden="true">🍲</div>}
            {cuddling && (
                <>
                    <span className="pet-live__heart pet-live__heart--1" aria-hidden="true">💗</span>
                    <span className="pet-live__heart pet-live__heart--2" aria-hidden="true">💗</span>
                    <span className="pet-live__heart pet-live__heart--3" aria-hidden="true">💗</span>
                </>
            )}
            <div className="pet-live__shadow" aria-hidden="true" />
        </div>
    );
}
