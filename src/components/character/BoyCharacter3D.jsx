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
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { glbUrlsFor } from "../../config/character3d.js";
// Đoạn vẫy tay bắt đầu ở frame 49/96 của clip 4 giây ≈ 2,04 giây.
const WAVE_START = 2.0;

export default function BoyCharacter3D({ slug = "body", rotY = 0, onError }) {
  const hostRef = useRef(null);
  const actionRef = useRef(null);
  const groupRef = useRef(null);
  const rotYRef = useRef(rotY);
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
        scene.add(shadow);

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
        if (!gltf) throw lastErr || new Error("Không tải được mô hình 3D");
        if (disposed) return;

        const modelGroup = new THREE.Group();
        modelGroup.add(gltf.scene);
        scene.add(modelGroup);
        groupRef.current = modelGroup;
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
        const tick = () => {
          if (disposed) return;
          raf = requestAnimationFrame(tick);
          if (mixer) mixer.update(clock.getDelta());
          if (groupRef.current) groupRef.current.rotation.y = rotYRef.current;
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
      groupRef.current = null;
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
  }, [rotY]);

  return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (resizeObs) resizeObs.disconnect();
      actionRef.current = null;
      groupRef.current = null;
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
  // (Nếu vừa kéo xoay thì bỏ qua lần bấm này.)
  const replayWave = () => {
    if (dragRef.current && dragRef.current.moved) return;
    const action = actionRef.current;
    if (action) {
      action.time = WAVE_START;
    }
  };

  // Kéo ngang: xoay nhân vật xem mặt sau.
  const onDragStart = (e) => {
    dragRef.current = { x: e.clientX, moved: false };
  };
  const onDragMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 2) return;
    drag.x = e.clientX;
    drag.moved = true;
    if (groupRef.current) groupRef.current.rotation.y += dx * 0.012;
  };
  const onDragEnd = () => {
    const drag = dragRef.current;
    if (drag && drag.moved) {
      setTimeout(() => { dragRef.current = null; }, 50);
    } else {
      dragRef.current = null;
    }
  };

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
