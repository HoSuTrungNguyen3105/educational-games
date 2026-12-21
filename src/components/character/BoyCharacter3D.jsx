/**
 * BoyCharacter3D.jsx — nhân vật 3D (file GLB trong thư mục body/ ở
 * gốc repo) hiện trong sân khấu khi bé bấm nút "3D".
 * Nhân vật nào do prop `slug` quyết định (mặc định "body" = bé trai);
 * ánh xạ body <-> slug nằm ở src/config/character3d.js.
 *
 * - three.js lấy từ dependency sẵn có của app; component này chỉ được
 *   nạp lười (React.lazy ở HomeCharacter) nên học sinh không xem 3D thì
 *   không tốn thêm dữ liệu.
 * - File GLB (15 MB) nằm ở thư mục body/ trên GitHub, tải qua CDN
 *   jsDelivr (có CORS + cache), lỗi thì lùi sang raw.githubusercontent.
 * - Animation "Idle_Wave_Jump" chạy lặp: đứng nhún → vẫy tay → nhảy.
 *   Bấm vào nhân vật thì phát lại đoạn vẫy + nhảy từ đầu đoạn vẫy.
 *   Xoay nhân vật: sân khấu kéo ngang rồi truyền góc qua prop rotY.
 *   Đi lại/nhảy: MovableBean3D truyền posX / faceDir / motion, áp
 *   vào posGroup/spinGroup trong vòng render (như bản 2D).
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { glbUrlsFor } from "../../config/character3d.js";
// Đoạn vẫy tay bắt đầu ở frame 49/96 của clip 4 giây ≈ 2,04 giây.
const WAVE_START = 2.0;

/* Slug đã tải lỗi trong phiên này: không gọi lại nữa. Trước đây mỗi
 * lần component mount lại thử raw + jsDelivr, file thiếu (vd
 * body-farmer.glb) thành chuỗi 404 lặp trong Network. */
const failedSlugs = new Set();

export default function BoyCharacter3D({ slug = "body", rotY = 0, posX = 0, faceDir = 0, motion = "idle", onError }) {
  const hostRef = useRef(null);
  const actionRef = useRef(null);
  const rotYRef = useRef(rotY);
  const posXRef = useRef(posX);
  const faceDirRef = useRef(faceDir);
  const motionRef = useRef(motion);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let disposed = false;
    let raf = 0;
    let renderer = null;
    let scene = null;
    let mixer = null;
    let resizeObs = null;

    (async () => {
      try {
        scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(38, 0.68, 0.1, 50);
        camera.position.set(0, 0.98, 3.55);
        camera.lookAt(0, 0.86, 0);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        host.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x8fa3c7, 1.15));
        const sun = new THREE.DirectionalLight(0xffffff, 2.0);
        sun.position.set(2.5, 4.5, 3.5);
        scene.add(sun);
        const fill = new THREE.DirectionalLight(0xdfeaff, 0.7);
        fill.position.set(-3, 2, 2.5);
        scene.add(fill);

        // Bóng đổ mềm dưới chân (đĩa gradient vẽ bằng canvas, khỏi cần shadow map).
        const cnv = document.createElement("canvas");
        cnv.width = cnv.height = 128;
        const ctx = cnv.getContext("2d");
        const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
        grad.addColorStop(0, "rgba(30,41,59,0.35)");
        grad.addColorStop(1, "rgba(30,41,59,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        const shadowTex = new THREE.CanvasTexture(cnv);
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(0.52, 32),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.001;
        shadow.scale.y = 0.55;
        // posGroup: trượt ngang theo posX (cả bóng đi theo);
        // spinGroup (con của posGroup): xoay + nảy/nhảy, bóng đứng yên.
        const posGroup = new THREE.Group();
        scene.add(posGroup);
        posGroup.add(shadow);
        let spinGroup = null;

        if (failedSlugs.has(slug)) throw new Error("Mô hình 3D này chưa tải được trong phiên này");
        const loader = new GLTFLoader();
        let gltf = null;
        let lastErr = null;
        for (const url of glbUrlsFor(slug)) {
          try {
            gltf = await loader.loadAsync(url);
            break;
          } catch (err) {
            lastErr = err;
          }
        }
        if (!gltf) {
          failedSlugs.add(slug);
          throw lastErr || new Error("Không tải được mô hình 3D");
        }
        if (disposed) return;

        spinGroup = new THREE.Group();
        spinGroup.add(gltf.scene);
        posGroup.add(spinGroup);
        const clip = gltf.animations.find((a) => a.name === "Idle_Wave_Jump") || gltf.animations[0];
        if (clip) {
          mixer = new THREE.AnimationMixer(gltf.scene);
          const action = mixer.clipAction(clip);
          action.loop = THREE.LoopRepeat;
          action.play();
          actionRef.current = action;
        }
        setStatus("ready");

        const fit = () => {
          const w = host.clientWidth || 148;
          const h = host.clientHeight || 218;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        fit();
        resizeObs = new ResizeObserver(fit);
        resizeObs.observe(host);

        const clock = new THREE.Clock();
        let faceCur = 0;
        let jumpStart = null;
        const tick = () => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          const dt = Math.min(clock.getDelta(), 0.05);
          if (mixer) mixer.update(dt);
          const tNow = clock.elapsedTime;
          posGroup.position.x += (posXRef.current - posGroup.position.x) * Math.min(1, dt * 9);
          faceCur += (faceDirRef.current * 1.15 - faceCur) * Math.min(1, dt * 8);
          if (spinGroup) {
            spinGroup.rotation.y = rotYRef.current + faceCur;
            let lift = 0;
            let rock = 0;
            if (motionRef.current === "walk") {
              lift = Math.abs(Math.sin(tNow * 11)) * 0.035;
              rock = Math.sin(tNow * 11) * 0.045;
            } else if (motionRef.current === "jump") {
              if (jumpStart === null) jumpStart = tNow;
              const p = Math.min(1, (tNow - jumpStart) / 0.7);
              lift = Math.sin(p * Math.PI) * 0.4;
              if (p >= 1) jumpStart = null;
            } else {
              jumpStart = null;
            }
            spinGroup.position.y += (lift - spinGroup.position.y) * Math.min(1, dt * 18);
            spinGroup.rotation.z += (rock - spinGroup.rotation.z) * Math.min(1, dt * 12);
            const sh = 1 - (lift / 0.4) * 0.35;
            shadow.scale.set(sh, 0.55 * sh, 1);
          }
          renderer.render(scene, camera);
        };
        tick();
      } catch (err) {
        if (!disposed) {
          setStatus("error");
          if (onError) onError(err);
        }
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (resizeObs) resizeObs.disconnect();
      actionRef.current = null;
      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          }
        });
      }
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Bấm vào nhân vật 3D: phát lại từ đầu đoạn vẫy tay.
  const replayWave = () => {
    const action = actionRef.current;
    if (action) {
      action.time = WAVE_START;
    }
  };

  // Góc xoay do sân khấu (DressUpCustomizer) điều khiển qua prop rotY:
  // sân khấu giữ pointer capture nên kéo xoay xử lý ở đó, component
  // chỉ áp góc vào vòng render.
  useEffect(() => {
    rotYRef.current = rotY;
    posXRef.current = posX;
    faceDirRef.current = faceDir;
    motionRef.current = motion;
  }, [rotY, posX, faceDir, motion]);

  return (
    <div
      ref={hostRef}
      onClick={replayWave}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      aria-label="Nhân vật 3D — bấm để vẫy tay, kéo trên sân khấu để xoay"
    >
      {status === "loading" && (
        <div className="flex h-full w-full items-center justify-center px-2 text-center text-[12px] font-bold text-slate-500">
          Đang tải nhân vật 3D…
        </div>
      )}
      {status === "error" && (
        <div className="flex h-full w-full items-center justify-center px-2 text-center text-[12px] font-bold text-rose-500">
          Chưa tải được 3D, bé xem tạm 2D nhé!
        </div>
      )}
    </div>
  );
}
