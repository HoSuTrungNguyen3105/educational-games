import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { ArrowLeft, ArrowRight, ArrowBigUp, Footprints } from "lucide-react";

/* =====================================================================
 * MovableBean3D — bản 3D của MovableSvgAvatar: cho nhân vật bean ĐI
 * LẠI + NHẢY ngay trên sân khấu Tuỳ chỉnh Avatar, cùng bộ nút bấm
 * (Trái / Phải / Nhảy / Tự đi dạo) và cùng phím (mũi tên, Space) như
 * bản 2D. Wrapper này chỉ giữ trạng thái di chuyển rồi truyền xuống
 * BoyCharacter3D (posX / faceDir / motion); việc áp vào mô hình 3D
 * (trượt ngang, quay mặt theo hướng đi, nảy khi đi, vòng cung khi
 * nhảy) do BoyCharacter3D tự làm trong vòng render của nó.
 *
 * - posX: vị trí ngang theo đơn vị thế giới 3D, kẹp ±LIMIT.
 * - faceDir: -1 / 0 / 1 — hướng mặt theo bước đi gần nhất (0 = chính
 *   diện, lúc mới mở sân khấu).
 * - jumpSignal: số tăng dần từ bên ngoài (chọn Thân mới / lưu xong)
 *   → bean nhảy chúc mừng một lần, giống bản 2D.
 * ===================================================================== */

const STEP = 0.22;
const LIMIT = 0.62;
const WALK_MS = 560;
const JUMP_MS = 700;
const STROLL_MS = 620;

export default function MovableBean3D({
  Bean,
  slug,
  rotY = 0,
  jumpSignal = 0,
  onError,
  controlsLabel = "Điều khiển nhân vật 3D",
}) {
  const [posX, setPosX] = useState(0);
  const [faceDir, setFaceDir] = useState(0);
  const [motion, setMotion] = useState("idle"); // idle | walk | jump
  const [strolling, setStrolling] = useState(false);
  const motionTimer = useRef(null);
  const strollDir = useRef(1);
  const posRef = useRef(0);
  const strollingRef = useRef(false);
  const lastJumpSignal = useRef(jumpSignal);

  const clamp = useCallback(
    (x) => Math.max(-LIMIT, Math.min(LIMIT, x)),
    []
  );

  const flashMotion = useCallback((next, ms) => {
    setMotion(next);
    if (motionTimer.current) window.clearTimeout(motionTimer.current);
    motionTimer.current = window.setTimeout(
      () => setMotion(strollingRef.current ? "walk" : "idle"),
      ms
    );
  }, []);

  const applyPos = useCallback(
    (x) => {
      const next = clamp(x);
      posRef.current = next;
      setPosX(next);
      return next;
    },
    [clamp]
  );

  const step = useCallback(
    (dir) => {
      setStrolling(false);
      setFaceDir(dir);
      applyPos(posRef.current + dir * STEP);
      flashMotion("walk", WALK_MS);
    },
    [applyPos, flashMotion]
  );

  const jump = useCallback(() => {
    flashMotion("jump", JUMP_MS);
  }, [flashMotion]);

  /* Tín hiệu nhảy từ bên ngoài (chọn Thân / lưu) — bỏ qua lần mount đầu. */
  useEffect(() => {
    if (jumpSignal === lastJumpSignal.current) return;
    lastJumpSignal.current = jumpSignal;
    jump();
  }, [jumpSignal, jump]);

  /* Tự đi dạo: bước qua lại trong biên, tới biên thì quay đầu. */
  useEffect(() => {
    strollingRef.current = strolling;
    if (!strolling) return undefined;
    const id = window.setInterval(() => {
      let dir = strollDir.current;
      const next = posRef.current + dir * STEP;
      if (next > LIMIT || next < -LIMIT) {
        dir = -dir;
        strollDir.current = dir;
      }
      setFaceDir(dir);
      applyPos(posRef.current + dir * STEP);
      setMotion("walk");
    }, STROLL_MS);
    return () => window.clearInterval(id);
  }, [strolling, applyPos]);

  useEffect(
    () => () => {
      if (motionTimer.current) window.clearTimeout(motionTimer.current);
    },
    []
  );

  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      jump();
    }
  };

  const stopStageEvent = (event) => event.stopPropagation();

  return (
    <div
      className="mb3 relative outline-none h-full w-full"
      tabIndex={0}
      role="application"
      aria-label={`${controlsLabel}. Dùng phím mũi tên trái phải để đi, phím cách để nhảy.`}
      onKeyDown={onKeyDown}
      data-motion={motion}
    >
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center px-2 text-center text-[13px] font-bold text-ink/50">
            Đang tải nhân vật 3D…
          </div>
        }
      >
        <Bean
          slug={slug}
          rotY={rotY}
          posX={posX}
          faceDir={faceDir}
          motion={motion}
          onError={onError}
        />
      </Suspense>
      <div
        className="mb3__controls"
        onPointerDown={stopStageEvent}
        onClick={stopStageEvent}
      >
        <button type="button" className="mb3__btn" onClick={() => step(-1)} aria-label="Đi sang trái">
          <ArrowLeft size={15} />
          <span>Trái</span>
        </button>
        <button type="button" className="mb3__btn" onClick={() => step(1)} aria-label="Đi sang phải">
          <ArrowRight size={15} />
          <span>Phải</span>
        </button>
        <button type="button" className="mb3__btn" onClick={jump} aria-label="Nhảy lên">
          <ArrowBigUp size={15} />
          <span>Nhảy</span>
        </button>
        <button
          type="button"
          className={`mb3__btn${strolling ? " mb3__btn--on" : ""}`}
          onClick={() => setStrolling((v) => !v)}
          aria-pressed={strolling}
          aria-label="Tự đi dạo"
        >
          <Footprints size={15} />
          <span>{strolling ? "Dừng dạo" : "Tự đi dạo"}</span>
        </button>
      </div>
      <style>{`
        .mb3__controls {
          position: absolute;
          right: 6px;
          bottom: 58px;
          z-index: 5;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 4px;
          max-width: 78%;
        }
        .mb3__btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 8px;
          border-radius: 999px;
          border: 1px solid rgba(60, 42, 20, 0.18);
          background: rgba(255, 255, 255, 0.88);
          color: #4a3826;
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(60, 42, 20, 0.15);
          transition: transform 120ms ease, background 120ms ease;
        }
        .mb3__btn:hover { transform: translateY(-1px); background: #ffffff; }
        .mb3__btn--on { background: #ffe1ee; border-color: #f07ca8; color: #a1134f; }
        .mb3:focus-visible { box-shadow: inset 0 0 0 2px rgba(240, 124, 168, 0.55); border-radius: 18px; }
      `}</style>
    </div>
  );
}
