// ===== WORLD3D: thế giới 3D + camera sau vai (three.js r128, giống Leo Tháp Mây) =====
/* Logic game vẫn chạy trên hệ toạ độ 2D cũ, chỉ thay lớp vẽ:
 *     X3 = (x2 - WW/2) / W3PX,  Z3 = (y2 - WH/2) / W3PX
 * nên blocked(), ZN(), thời khoá biểu, quiz, nhiệm vụ… không phải sửa.
 *
 * startW3() trả null khi không tải được three.js (mạng về chậm / máy chặn WebGL)
 * → js/render.js quay về lối vẽ 2D cũ, game vẫn chơi được. */

var W3 = null;
const W3PX = 45; // 45 pixel bản đồ = 1 mét
/* Mở School_mission.html?...&debug để kiểm tra tọa độ máy quay / nhân vật */
const DEBUG3D = typeof location !== "undefined" && /debug/.test(location.search || "");

function startW3() {
    if (!window.THREE) return null;
    const stage = $("gl");
    if (!stage) return null;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (e) {
        return null; // trình duyệt chặn WebGL
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 240);
    /* Anime 2.5D: ánh sáng mềm, ít tương phản — hemisphere + nắng nhẹ + rim
       lạnh, không bật shadow map (rẻ, chạy êm trên máy phổ thông). */
    scene.add(new THREE.HemisphereLight(0xf4fbff, 0xffe8c8, .62));
    const sun = new THREE.DirectionalLight(0xfff0d2, .42);
    sun.position.set(-10, 20, 10);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xd6ecff, .12);
    rim.position.set(14, 8, -16);
    scene.add(rim);

    const props = new THREE.Group(); scene.add(props);  // nhà, bàn ghế, cây…
    const marks = new THREE.Group(); scene.add(marks);  // biển tên vùng
    const kids = new THREE.Group(); scene.add(kids);    // nhân vật
    const flowerG = new THREE.Group(); scene.add(flowerG);

    /* ── tài nguyên dùng chung (không dispose khi đổi cảnh) ── */
    const boxG = new THREE.BoxGeometry(1, 1, 1);
    const sphG = new THREE.SphereGeometry(1, 12, 8);
    const cylG = new THREE.CylinderGeometry(1, 1, 1, 10);
    const coneG = new THREE.ConeGeometry(1, 1, 4);
    const shared = [boxG, sphG, cylG, coneG];
    const matCache = {};
    /* MeshToonMaterial = cel-shading 2 tông: khối phẳng, viền sáng rõ như
       tranh minh hoạ anime mà vẫn cùng chi phí với MeshLambertMaterial. */
    const matOf = (hex) => matCache[hex] || (matCache[hex] = new THREE.MeshToonMaterial({ color: hex }));
    const hexOf = (css) => parseInt(String(css || "").replace("#", ""), 16) || 0xff9f43;
    const cloudSprites = []; // mây trôi nhẹ ở sân trường (reset mỗi lần đổi cảnh)
    const traffic = [];      // xe chạy trên đường vành đai quanh trường (chỉ ở sân)

    /* ── bản đồ 2D (px) → sân 3D (mét) ── */
    let WW = D.out[0], WH = D.out[1];
    const xOf = (x) => (x - WW / 2) / W3PX;
    const zOf = (y) => (y - WH / 2) / W3PX;
    const uX = (x, S) => (x / WW) * S;
    const uY = (y, S) => (1 - y / WH) * S; // ảnh lật ngược nên trục đứng đảo lại

    function cube(w, h, d, hex, x, y, z, par) {
        const m = new THREE.Mesh(boxG, matOf(hex));
        m.scale.set(w, h, d); m.position.set(x, y, z);
        (par || props).add(m); return m;
    }
    function ball(r, hex, x, y, z, par) {
        const m = new THREE.Mesh(sphG, matOf(hex));
        m.scale.setScalar(r); m.position.set(x, y, z);
        (par || props).add(m); return m;
    }
    function tex(w, h, paint) {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        paint(c.getContext("2d"), w, h);
        return new THREE.CanvasTexture(c);
    }
    function rrect(cx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        cx.beginPath();
        if (cx.roundRect) { cx.roundRect(x, y, w, h, rad); return; }
        cx.moveTo(x + rad, y);
        cx.arcTo(x + w, y, x + w, y + h, rad);
        cx.arcTo(x + w, y + h, x, y + h, rad);
        cx.arcTo(x, y + h, x, y, rad);
        cx.arcTo(x, y, x + w, y, rad);
        cx.closePath();
    }
    /* Tên nhân vật: viên thuốc nhỏ, chữ tự co cho vừa khung nên tên dài như
       "Quản trị hệ thống" vẫn hiện đủ hai đầu mà không phình to. */
    function nameTag(text) {
        const W2 = 512, H2 = 96;
        const t = tex(W2, H2, (cx) => {
            let fs = 40;
            const font = (s) => "800 " + s + "px 'Quicksand', system-ui, sans-serif";
            cx.font = font(fs);
            let tw = cx.measureText(text).width;
            const maxW = W2 - 64;
            if (tw > maxW) {
                fs = Math.max(15, Math.floor(fs * maxW / tw));
                cx.font = font(fs);
                tw = cx.measureText(text).width;
            }
            const padX = Math.max(18, fs * .6);
            const bw = Math.min(W2 - 8, tw + padX * 2), bh = Math.max(40, fs * 1.75);
            rrect(cx, (W2 - bw) / 2, (H2 - bh) / 2, bw, bh, bh / 2);
            cx.fillStyle = "rgba(40,54,84,.72)"; cx.fill();
            cx.lineWidth = 3.5; cx.strokeStyle = "rgba(255,255,255,.6)"; cx.stroke();
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillStyle = "#ffffff"; cx.fillText(text, W2 / 2, H2 / 2 + 1);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(.30 * (W2 / H2), .30, 1); // 1.6m x 0.3m — nhỏ gọn trên đầu nhân vật
        return sp;
    }
    /* Biển chữ: sprite luôn quay về phía máy quay.
       Chữ tự co lại cho vừa bề ngang canvas (tên dài như "Quản trị hệ thống"
       trước đây bị cắt mất hai đầu vì tràn khỏi canvas 256px). */
    function sign(text, hex, fontSize, w, h, size) {
        const t = tex(w, h, (cx) => {
            let fs = fontSize;
            cx.font = "bold " + fs + "px system-ui";
            const tw = cx.measureText(text).width;
            if (tw > w - 20) {
                fs = Math.max(15, Math.floor(fs * (w - 20) / tw));
                cx.font = "bold " + fs + "px system-ui";
            }
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.lineWidth = Math.max(4, Math.round(fs / 6.5)); cx.strokeStyle = "rgba(20,30,60,.65)";
            cx.strokeText(text, w / 2, h / 2);
            cx.fillStyle = hex; cx.fillText(text, w / 2, h / 2);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(size * (w / h), size, 1);
        return sp;
    }
    function emojiSprite(text, size) {
        const t = tex(128, 128, (cx) => {
            cx.font = "96px serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillText(text, 64, 70);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(size, size, 1);
        return sp;
    }
    /* Nền đất vẽ bằng canvas texture — lấy thẳng dữ liệu trang trí 2D (tufts/flw) */
    function ground(paint, S) {
        S = S || 1024;
        const t = tex(S, S, (cx) => paint(cx, S));
        const pg = new THREE.PlaneGeometry(WW / W3PX, WH / W3PX);
        const m = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: t }));
        m.rotation.x = -Math.PI / 2;
        props.add(m);
        return m;
    }
    /* Tô một hình chữ nhật của bản đồ 2D lên canvas nền */
    function wrect(cx, x, y, w, h, hex, S) {
        cx.fillStyle = hex;
        cx.fillRect(uX(x, S), uY(y + h, S), w / WW * S, h / WH * S);
    }

    /* Nền mở rộng cho cảnh trong nhà: khi máy quay lùi ra sau để thấy trọn
       phòng, phần quanh sàn không bị trống (nhìn xuyên xuống bầu trời). */
    function openField(centerHex, edgeHex) {
        const t = tex(256, 256, (cx, w, h) => {
            const gr = cx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
            gr.addColorStop(0, centerHex); gr.addColorStop(.58, centerHex); gr.addColorStop(1, edgeHex);
            cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 190),
            new THREE.MeshBasicMaterial({ map: t }));
        m.rotation.x = -Math.PI / 2; m.position.y = -.12; props.add(m);
    }

    /* Dọn sạch một nhóm khi đổi cảnh: geometry/vật liệu riêng của cảnh vừa rồi
       được giải phóng, chỉ giữ lại hình khối + vật liệu màu dùng chung. */
    function clearGroup(gr) {
        gr.traverse((o) => {
            if (o.isInstancedMesh) o.dispose();
            const m = o.material;
            if (m) {
                if (m.map) m.map.dispose();
                if (m.isSpriteMaterial || m.isMeshBasicMaterial || m.map) m.dispose();
            }
            if (o.geometry && shared.indexOf(o.geometry) < 0) o.geometry.dispose();
        });
        gr.clear();
    }

    /* ══════ CÂY ══════ */
    function buildTrees() {
        // Tán tròn mềm: phần lớn xanh pastel, rải rác vài cây hoa anh đào hồng.
        const greens = [], pinks = [];
        trees.forEach((t, i) => (i % 6 === 3 ? pinks : greens).push(t));
        const addSet = (arr, cA, cB) => {
            if (!arr.length) return;
            const trunk = new THREE.InstancedMesh(cylG, matOf(0xa97b52), arr.length);
            const leafA = new THREE.InstancedMesh(sphG, matOf(cA), arr.length);
            const leafB = new THREE.InstancedMesh(sphG, matOf(cB), arr.length);
            const m = new THREE.Matrix4();
            arr.forEach((t, i) => {
                const x = xOf(t[0]), z = zOf(t[1]), s = t[2];
                m.makeScale(.17 * s, 1.28 * s, .17 * s).setPosition(x, .64 * s, z); trunk.setMatrixAt(i, m);
                m.makeScale(1.02 * s, .9 * s, 1.02 * s).setPosition(x, 1.66 * s, z); leafA.setMatrixAt(i, m);
                m.makeScale(.64 * s, .58 * s, .64 * s).setPosition(x - .17 * s, 2.2 * s, z + .06 * s); leafB.setMatrixAt(i, m);
            });
            trunk.instanceMatrix.needsUpdate = true;
            leafA.instanceMatrix.needsUpdate = true;
            leafB.instanceMatrix.needsUpdate = true;
            props.add(trunk, leafA, leafB);
        };
        addSet(greens, 0x74d17c, 0xa2e69a);
        addSet(pinks, 0xffb3cf, 0xffd6e4);
    }

    /* ══════ BẦU TRỜI ANIME: gradient + mây bông + nắng mềm ══════ */
    function buildSky() {
        const skyTex = tex(64, 256, (cx, w, h) => {
            const gr = cx.createLinearGradient(0, 0, 0, h);
            gr.addColorStop(0, "#6fbfe8");
            gr.addColorStop(.40, "#a4dcff");
            gr.addColorStop(.70, "#cdeeff");
            gr.addColorStop(1, "#e8f8ff");
            cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
        });
        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(155, 20, 12),
            new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })
        );
        props.add(dome);

        const sunTex = tex(128, 128, (cx) => {
            const rg2 = cx.createRadialGradient(64, 64, 3, 64, 64, 63);
            rg2.addColorStop(0, "rgba(255,255,245,1)");
            rg2.addColorStop(.42, "rgba(255,247,196,.92)");
            rg2.addColorStop(1, "rgba(255,239,170,0)");
            cx.fillStyle = rg2; cx.fillRect(0, 0, 128, 128);
        });
        const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false, opacity: .9 }));
        sunSp.position.set(-26, 33, -58); sunSp.scale.set(24, 24, 1);
        props.add(sunSp);

        const cloudTex = tex(256, 128, (cx) => {
            cx.fillStyle = "rgba(255,255,255,.97)";
            [[74, 74, 42], [120, 58, 50], [168, 74, 38], [100, 88, 33], [148, 90, 28]].forEach(([x, y, r]) => {
                cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
            });
        });
        const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: .92 });
        for (let i = 0; i < 7; i++) {
            const s = new THREE.Sprite(cloudMat);
            const sz = 6.5 + Math.random() * 4.5;
            s.position.set(-62 + i * 17 + Math.random() * 9, 21 + Math.random() * 9, -52 + Math.random() * 24);
            s.scale.set(sz * 1.9, sz, 1);
            s.userData.drift = .22 + Math.random() * .3;
            s.userData.wrap = 78;
            props.add(s); cloudSprites.push(s);
        }
    }

    /* ══════ THÀNH PHỐ QUANH TRƯỜNG: đường vành đai + xe + toà nhà ══════ */
    /* Lớp cảnh này nằm ngoài bản đồ chơi (3200×2000) nên không đụng tới va
       chạm, vùng chạm hay dữ liệu nhiệm vụ — chỉ để sân trường có không gian
       mở, thấy phố xá và xe cộ chạy như tranh minh hoạ. */
    function makeCar(hex, bus) {
        const car = new THREE.Group();
        const L = bus ? 4.8 : 2.7, W = bus ? 1.9 : 1.32, H = bus ? 1.35 : .55;
        cube(L, H, W, hex, 0, H / 2 + .28, 0, car);
        if (bus) {
            cube(L * .92, .92, W * .94, 0xfffdf6, 0, H + .72, 0, car);
            cube(L * .88, .38, W * .96, 0x9fd8ff, 0, H + .74, 0, car);
        } else {
            cube(L * .56, .5, W * .92, 0xfffdf6, -.18, H + .36, 0, car);
            cube(L * .48, .34, W * .94, 0x9fd8ff, -.18, H + .38, 0, car);
        }
        [[-L * .31, -W * .47], [L * .31, -W * .47], [-L * .31, W * .47], [L * .31, W * .47]].forEach(([dx, dz]) => {
            const wh = new THREE.Mesh(cylG, matOf(0x333a4a));
            wh.rotation.x = Math.PI / 2;
            wh.scale.set(.16, .1, .16);
            wh.position.set(dx, .17, dz);
            car.add(wh);
        });
        ball(.06, 0xfff6b0, L * .48, .42, -W * .32, car);
        ball(.06, 0xfff6b0, L * .48, .42, W * .32, car);
        ball(.055, 0xff6b6b, -L * .48, .42, -W * .32, car);
        ball(.055, 0xff6b6b, -L * .48, .42, W * .32, car);
        return car;
    }

    function buildCity() {
        traffic.length = 0;

        // nền cỏ nối dài ra ngoài bản đồ
        const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), matOf(0x8bcf72));
        outer.rotation.x = -Math.PI / 2; outer.position.y = -.07; props.add(outer);

        // 4 con đường vành đai: vỉa hè rộng bên dưới, mặt nhựa đè lên
        const slab = (w, d, x, z, hex, y) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matOf(hex));
            m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); props.add(m);
        };
        const roadX = (z) => { slab(262, 16, 0, z, 0xdfe6ee, -.045); slab(252, 10, 0, z, 0x7d8793, -.028); };
        const roadZ = (x) => { slab(16, 262, x, 0, 0xdfe6ee, -.045); slab(10, 252, x, 0, 0x7d8793, -.028); };
        roadX(-34); roadX(40); roadZ(-50); roadZ(50);

        // vạch chia làn
        for (let x = -118; x <= 118; x += 14) {
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, -34);
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, 40);
        }
        for (let z = -118; z <= 118; z += 14) {
            cube(.26, .02, 4.6, 0xf7f3e2, -50, -.012, z);
            cube(.26, .02, 4.6, 0xf7f3e2, 50, -.012, z);
        }

        // toà nhà: 1 texture cửa sổ dùng chung, gom theo màu → InstancedMesh
        const cityTex = tex(256, 512, (cx, w, h) => {
            cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, w, h);
            for (let r = 0; r < 12; r++) {
                for (let c = 0; c < 6; c++) {
                    cx.fillStyle = (r * 7 + c) % 13 === 0 ? "#a9dcf7" : "#d9eaf4";
                    cx.fillRect(12 + c * 40, 14 + r * 40, 26, 22);
                    cx.fillStyle = "rgba(255,255,255,.75)";
                    cx.fillRect(14 + c * 40, 16 + r * 40, 9, 6);
                }
                cx.fillStyle = "rgba(172,194,210,.22)";
                cx.fillRect(0, 39 + r * 40, w, 3);
            }
        });
        const tints = [0xffe3cc, 0xd8ecff, 0xdaf3d2, 0xffe0ea, 0xe6dcff, 0xfff3c9];
        const plan = [];
        for (let i = 0; i < 12; i++)
            plan.push({ x: -92 + i * 16.5, z: -74 - (i % 3) * 9, w: 10 + (i % 3) * 2, d: 10 + ((i + 1) % 3) * 2, h: 14 + ((i * 37) % 19) });
        for (let i = 0; i < 5; i++) {
            plan.push({ x: -72 - (i % 2) * 8, z: -30 + i * 20, w: 10, d: 11, h: 10 + ((i * 7) % 12), rot: (i % 2) * .12 });
            plan.push({ x: 72 + (i % 2) * 8, z: -30 + i * 20, w: 10, d: 11, h: 10 + ((i * 5) % 12), rot: -(i % 2) * .12 });
        }
        for (let i = 0; i < 6; i++)
            plan.push({ x: -68 + i * 27, z: 72 + (i % 2) * 8, w: 13, d: 11, h: 9 + ((i * 9) % 10) });

        tints.forEach((tint, ti) => {
            const arr = plan.filter((b, i) => i % tints.length === ti);
            if (!arr.length) return;
            const im = new THREE.InstancedMesh(boxG, new THREE.MeshToonMaterial({ map: cityTex, color: tint }), arr.length);
            const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0),
                pos = new THREE.Vector3(), scl = new THREE.Vector3();
            arr.forEach((b, i) => {
                q.setFromAxisAngle(up, b.rot || 0);
                pos.set(b.x, b.h / 2, b.z); scl.set(b.w, b.h, b.d);
                mtx.compose(pos, q, scl); im.setMatrixAt(i, mtx);
            });
            im.instanceMatrix.needsUpdate = true;
            props.add(im);
        });

        // vài chi tiết mái cho thành phố đỡ phẳng
        plan.forEach((b, i) => {
            if (i % 4) return;
            cube(b.w * .26, 1.1, b.d * .26, 0xe9eef5, b.x - b.w * .18, b.h + .55, b.z + b.d * .12, props);
            const ant = new THREE.Mesh(cylG, matOf(0xc7d2de));
            ant.scale.set(.06, 2.4, .06); ant.position.set(b.x + b.w * .24, b.h + 1.2, b.z - b.d * .18); props.add(ant);
        });

        // cây xanh + đèn đường dọc vỉa hè
        const bgTree = (x, z, s, pink) => {
            const t = new THREE.Mesh(cylG, matOf(0xa97b52));
            t.scale.set(.14 * s, 1.3 * s, .14 * s); t.position.set(x, .65 * s, z); props.add(t);
            const a = new THREE.Mesh(sphG, matOf(pink ? 0xffb9d3 : 0x7fd184));
            a.scale.set(.95 * s, .82 * s, .95 * s); a.position.set(x, 1.72 * s, z); props.add(a);
            const b2 = new THREE.Mesh(sphG, matOf(pink ? 0xffd3e2 : 0xa8e79b));
            b2.scale.setScalar(.58 * s); b2.position.set(x - .18 * s, 2.18 * s, z + .05 * s); props.add(b2);
        };
        for (let i = 0; i < 8; i++) {
            const x = -104 + i * 29;
            bgTree(x, -26.5, .9 + (i % 3) * .18, i === 2 || i === 6);
            if (Math.abs(x) > 20) bgTree(x + 12, 31.5, .82 + (i % 2) * .2, i === 4);
        }
        for (let x = -98; x <= 98; x += 24) {
            const post = new THREE.Mesh(cylG, matOf(0xbfc9d6));
            post.scale.set(.07, 3.3, .07); post.position.set(x, 1.65, -27.6); props.add(post);
            ball(.16, 0xfff0a8, x, 3.32, -27.6);
        }

        // xe chạy vòng quanh trường (chỉ để ngắm cảnh)
        const carCols = [0xff8a65, 0x64b5f6, 0xffd54f, 0x81c784, 0xba68c8, 0xf06292, 0x4dd0e1];
        const addLane = (axis, fixed, dir, n, busAt) => {
            for (let i = 0; i < n; i++) {
                const bus = i === busAt;
                const car = makeCar(carCols[(i * 3 + (fixed > 0 ? 2 : 0)) % carCols.length], bus);
                const start = -80 + (160 / n) * i;
                if (axis === "x") {
                    car.position.set(start, 0, fixed);
                    car.rotation.y = dir > 0 ? 0 : Math.PI;
                } else {
                    car.position.set(fixed, 0, start);
                    car.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
                }
                props.add(car);
                traffic.push({ car, axis, dir, speed: bus ? 6.2 : 8 + (i % 3) * 1.6, pos: start, min: -80, max: 80 });
            }
        };
        addLane("x", -31.5, 1, 3, -1);
        addLane("x", -36.5, -1, 3, 1);
        addLane("x", 37.5, 1, 2, -1);
        addLane("x", 42.5, -1, 2, -1);
        addLane("z", -52.5, 1, 1, -1);
        addLane("z", -47.5, -1, 1, -1);
        addLane("z", 52.5, -1, 1, -1);
        addLane("z", 47.5, 1, 1, -1);

        // xe đưa đón đậu ngay trước trường (nhìn thấy từ sân)
        const carDropL = makeCar(0xff8a65, false);
        carDropL.position.set(-5.6, 0, -9.9); props.add(carDropL);
        const carDropR = makeCar(0x64b5f6, false);
        carDropR.position.set(5.6, 0, -9.9); props.add(carDropR);

        // hàng rào cây thấp quanh khuôn viên (che mép bản đồ với bãi cỏ ngoài)
        const hw2 = WW / W3PX / 2, hd2 = WH / W3PX / 2;
        cube(WW / W3PX, .85, .55, 0x6fbe62, 0, .42, hd2 - .3, props);
        cube(.55, .85, WH / W3PX, 0x6fbe62, -hw2 + .3, .42, 0, props);
        cube(.55, .85, WH / W3PX, 0x6fbe62, hw2 - .3, .42, 0, props);
    }

    /* ══════ SÂN TRƯỜNG ══════ */
    function buildOut() {
        scene.background = new THREE.Color(0xbfe9ff);
        scene.fog = new THREE.Fog(0xd9f2ff, 42, 150);

        buildSky();
        buildCity();

        ground((cx, S) => {
            // nền cỏ pastel + mảng sáng mềm cho cảm giác màu nước
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#b0e890"); gr.addColorStop(.55, "#8ed474"); gr.addColorStop(1, "#77c463");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.globalAlpha = .4;
            [[280, 340, 150], [980, 1520, 190], [2380, 360, 170], [2960, 1240, 160], [2050, 1650, 190], [600, 1750, 150]].forEach(([x, y, r]) => {
                cx.fillStyle = "#c9efab";
                cx.beginPath(); cx.arc(uX(x, S), uY(y, S), r / WW * S, 0, 7); cx.fill();
            });
            cx.globalAlpha = 1;

            // cỏ & hoa dại
            tufts.forEach(([x, y, r]) => {
                cx.fillStyle = r > .5 ? "#88cf72" : "#c8f0a9";
                cx.beginPath();
                cx.moveTo(uX(x, S), uY(y, S));
                cx.lineTo(uX(x - 3, S), uY(y - 9, S));
                cx.lineTo(uX(x + 1, S), uY(y - 4, S));
                cx.lineTo(uX(x + 4, S), uY(y - 10, S));
                cx.lineTo(uX(x + 5, S), uY(y, S));
                cx.closePath(); cx.fill();
            });

            // hồ sen (vẽ vào nền — 2D cũng không chặn đi lên hồ)
            const px = 520, py = 560;
            cx.fillStyle = "#e6d7ae";
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 190 / WW * S, 110 / WH * S, 0, 0, 7); cx.fill();
            const wg = cx.createRadialGradient(uX(px, S), uY(py, S), 4, uX(px, S), uY(py, S), 175 / WW * S);
            wg.addColorStop(0, "#a8ecff"); wg.addColorStop(1, "#5ec2ef");
            cx.fillStyle = wg;
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 172 / WW * S, 95 / WH * S, 0, 0, 7); cx.fill();
            cx.fillStyle = "rgba(255,255,255,.5)";
            cx.beginPath(); cx.ellipse(uX(px - 60, S), uY(py - 20, S), 46 / WW * S, 12 / WH * S, 0, 0, 7); cx.fill();
            [[-90, 18], [40, 40], [90, -14], [-30, -40]].forEach(([dx, dy]) => {
                cx.fillStyle = "#8ee08a";
                cx.beginPath(); cx.arc(uX(px + dx, S), uY(py + dy, S), 11 / WW * S, 0, 7); cx.fill();
            });

            // đường trục kem: viền + mặt đường
            const path = (x, y, w, h) => {
                wrect(cx, x - 7, y - 7, w + 14, h + 14, "#d6bb8a", S);
                wrect(cx, x, y, w, h, "#f3e2bb", S);
            };
            path(0, 936, WW, 148);
            path(1516, 0, 148, WH);
            for (let x = 16; x < WW; x += 96) wrect(cx, x, 962, 44, 6, "rgba(255,255,255,.7)", S);
            wrect(cx, 0, 936, WW, 4, "rgba(255,255,255,.65)", S);
            wrect(cx, 0, 1080, WW, 4, "rgba(255,255,255,.65)", S);

            // bồn hoa hai bên lối vào trường
            [[1450, 610], [1750, 610]].forEach(([bx, by]) => {
                wrect(cx, bx - 28, by, 56, 300, "rgba(255,220,236,.9)", S);
                wrect(cx, bx - 22, by + 6, 44, 288, "#a9e08c", S);
                for (let k = 0; k < 9; k++) {
                    cx.fillStyle = ["#ffd23f", "#ff8fb1", "#ffffff", "#b28dff"][k % 4];
                    cx.beginPath();
                    cx.arc(uX(bx - 10 + (k % 3) * 10, S), uY(by + 24 + k * 30, S), 4.5 / WW * S + 1, 0, 7);
                    cx.fill();
                }
            });

            // sân gạch trước cổng trường
            wrect(cx, 1380, 430, 440, 140, "#e9d9b7", S);
            cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = 3;
            for (let x = 1380; x <= 1820; x += 55) {
                cx.beginPath();
                cx.moveTo(uX(x, S), uY(430, S)); cx.lineTo(uX(x, S), uY(570, S)); cx.stroke();
            }
            for (let y = 430; y <= 570; y += 46) {
                cx.beginPath();
                cx.moveTo(uX(1380, S), uY(y, S)); cx.lineTo(uX(1820, S), uY(y, S)); cx.stroke();
            }

            // bến đưa đón học sinh trước toà nhà (xe buýt vàng đậu sẵn)
            wrect(cx, 1150, 490, 900, 120, "#ded7c7", S);
            wrect(cx, 1150, 490, 900, 5, "rgba(255,255,255,.6)", S);
            wrect(cx, 1150, 605, 900, 5, "rgba(255,255,255,.6)", S);

            // hoa dại rải khắp sân
            flw.forEach(f => {
                cx.fillStyle = f[2];
                cx.beginPath(); cx.arc(uX(f[0], S), uY(f[1], S), 2.1, 0, 7); cx.fill();
            });
        }, 2048);

        // ── Dãy nhà trường: 2 khối ngang + tháp đồng hồ ──
        const hi = 5.2, dTop = 120, dBot = 430;
        const deep = (dBot - dTop) / W3PX;
        const zc = zOf((dTop + dBot) / 2), zS = zOf(dBot);
        const CREAM = 0xffeccb, TRIM = 0xfffdf5, GLASS = 0xb6e4ff, ROOF = 0xff9a7a;

        const wing = (x0, x1) => {
            const w = (x1 - x0) / W3PX, x = xOf((x0 + x1) / 2);
            cube(w, hi, deep, CREAM, x, hi / 2, zc);
            cube(w + .08, .55, deep + .08, 0xf3d9ae, x, .28, zc);       // chân tường
            cube(w + .7, .42, deep + .7, TRIM, x, hi + .21, zc);         // mái trắng
            cube(w + .92, .3, deep + .92, ROOF, x, hi + .57, zc);        // diềm mái hồng đào
            cube(w + .12, .16, deep + .12, 0xffe0b4, x, 2.7, zc);        // gờ tầng
            const cols = Math.max(2, Math.floor(w / 1.55)), gap = w / cols;
            for (let i = 0; i < cols; i++) {
                const wx = x - w / 2 + gap * (i + .5);
                [1.45, 3.55].forEach((wy) => {
                    cube(1.02, 1.12, .12, TRIM, wx, wy, zS + .04);
                    cube(.8, .9, .07, GLASS, wx, wy, zS + .11);
                    cube(.3, .1, .03, 0xffffff, wx - .16, wy + .27, zS + .15);
                });
                cube(1.04, .18, .26, 0xffb6a4, wx, 1.0, zS + .16);       // bồn hoa dưới cửa sổ
                cube(.9, .1, .18, 0x8fd97a, wx, 1.11, zS + .16);
            }
        };
        wing(1120, 1500); wing(1700, 2080);
        // 2 khối hồi trái/phải thêm chiều sâu
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(1112), (hi + .9) / 2, zc);
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(2088), (hi + .9) / 2, zc);

        const tw = (1700 - 1500) / W3PX, tx = xOf(1600);
        cube(tw + .32, 5.9, deep + .16, 0xffb09a, tx, 2.95, zc);         // thân tháp
        cube(tw + .5, .26, deep + .34, TRIM, tx, 6.04, zc);
        cube(tw + .7, .3, deep + .5, ROOF, tx, 6.24, zc);
        const towerRoof = new THREE.Mesh(coneG, matOf(0xff8f7a));
        towerRoof.rotation.y = Math.PI / 4;
        const rad = Math.hypot(tw + .7, deep + .5) / 1.28;
        towerRoof.scale.set(rad, 1.5, rad);
        towerRoof.position.set(tx, 7.0, zc); props.add(towerRoof);
        ball(.16, 0xffd23f, tx, 7.8, zc);                                // chóp vàng

        // mặt đồng hồ: đĩa tròn viền xanh + kim 10:10
        const face = new THREE.Mesh(cylG, matOf(0x2f5f9e));
        face.rotation.x = Math.PI / 2; face.scale.set(.98, .18, .98);
        face.position.set(tx, 4.85, zS + .36); props.add(face);
        const faceIn = new THREE.Mesh(cylG, matOf(0xfffdf4));
        faceIn.rotation.x = Math.PI / 2; faceIn.scale.set(.82, .2, .82);
        faceIn.position.set(tx, 4.85, zS + .44); props.add(faceIn);
        const handH = cube(.08, .4, .05, 0x2f5f9e, tx - .1, 4.97, zS + .56); handH.rotation.z = -.9;
        const handM = cube(.06, .54, .05, 0x2f5f9e, tx + .13, 4.92, zS + .56); handM.rotation.z = .95;
        ball(.07, 0x2f5f9e, tx, 4.85, zS + .58);
        [[0, .66], [.66, 0], [0, -.66], [-.66, 0]].forEach(([ox, oy]) =>
            cube(.05, .1, .04, 0x9db7d8, tx + ox, 4.85 + oy, zS + .58));

        // bảng tên trường
        cube(5.2, .8, .18, 0xfff7df, tx, 3.85, zS + .2);
        cube(5.4, .1, .22, 0xffd9c2, tx, 4.29, zS + .21);
        const banner = sign("TRƯỜNG TIỂU HỌC VUI VẺ", "#ff9a3c", 62, 640, 112, .86);
        banner.position.set(tx, 3.86, zS + .32); banner.userData.y = 3.86; marks.add(banner);

        // cửa chính + bậc thềm
        cube(3.0, 3.0, .16, TRIM, tx, 1.5, zS + .08);
        cube(2.56, 2.72, .1, 0x9fd8f8, tx, 1.36, zS + .16);
        cube(.1, 2.72, .14, 0xffffff, tx, 1.36, zS + .18);
        ball(.07, 0xffd23f, tx - .28, 1.25, zS + .24);
        ball(.07, 0xffd23f, tx + .28, 1.25, zS + .24);
        cube(4.6, .18, .5, 0xfdf2d9, tx, .09, zS + 2.0);
        cube(4.1, .36, .5, 0xf8e9ca, tx, .18, zS + 1.55);
        cube(3.6, .54, .5, 0xf1dfbd, tx, .27, zS + 1.1);

        // ── cổng trường dễ nhận biết (vùng chạm "school" vẫn y nguyên) ──
        const gz = zOf(505), gxL = xOf(1508), gxR = xOf(1692);
        [gxL, gxR].forEach((px) => {
            cube(.42, 3.2, .42, 0xfff6e4, px, 1.6, gz);
            cube(.62, .28, .62, 0xffc5ae, px, 3.2, gz);
            ball(.2, 0xffe066, px, 3.5, gz);
        });
        cube(4.7, .4, .44, 0xffdcc6, xOf(1600), 3.0, gz);
        cube(4.2, .82, .2, 0xfff8e2, xOf(1600), 3.55, gz + .02);
        // dây cờ tam giác
        for (let i = 0; i < 9; i++) {
            const f = cube(.26, .34, .06, [0xff8fb1, 0xffd23f, 0x7cc9f2, 0x9be07a, 0xc7a1ff][i % 5],
                xOf(1600) - 1.85 + i * .46, 2.62, gz + .06);
            f.rotation.z = Math.PI / 4;
        }
        // vòng sáng chỉ chỗ vào trường
        const glow = new THREE.Mesh(
            new THREE.CircleGeometry(1.55, 28),
            new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .38, depthWrite: false })
        );
        glow.rotation.x = -Math.PI / 2; glow.position.set(xOf(1600), .03, zOf(520));
        props.add(glow);
        // hàng rào cây thấp hai bên sân trường
        [[1385, 500], [1815, 500]].forEach(([hx, hy]) =>
            cube(1.1, .78, 3.6, 0x86d77c, xOf(hx), .39, zOf(hy)));

        // cột cờ đặt lệch phải sân để không che toà nhà/đồng hồ ở chính giữa
        const fx = xOf(1930), fz = zOf(800);
        const pole = new THREE.Mesh(cylG, matOf(0xe8eef7));
        pole.scale.set(.07, 5.6, .07); pole.position.set(fx, 2.8, fz); props.add(pole);
        cube(1.9, 1.2, .05, 0xef5350, fx + .95, 4.75, fz);
        const flagStar = emojiSprite("⭐", .5);
        flagStar.position.set(fx + .95, 4.78, fz + .06); props.add(flagStar);
        ball(.12, 0xffd23f, fx, 5.66, fz);

        buildTrees();

        // đài phun nước pastel bên phải sân
        const fwx = xOf(2780), fwz = zOf(760);
        const basin = new THREE.Mesh(cylG, matOf(0x8ec4e8));
        basin.scale.set(1.9, .5, 1.9); basin.position.set(fwx, .25, fwz); props.add(basin);
        const water = new THREE.Mesh(cylG, matOf(0x8fe0ff));
        water.scale.set(1.58, .4, 1.58); water.position.set(fwx, .44, fwz); props.add(water);
        const mid = new THREE.Mesh(cylG, matOf(0xbcd8ec));
        mid.scale.set(.5, .9, .5); mid.position.set(fwx, .9, fwz); props.add(mid);
        ball(.2, 0xffffff, fwx, 1.62, fwz);

        // ghế đá + đèn sân
        [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {
            cube(1.6, .16, .5, 0xe8eef7, xOf(bx), .5, zOf(by));
            cube(.18, .45, .18, 0x9fc4d8, xOf(bx) - .62, .22, zOf(by));
            cube(.18, .45, .18, 0x9fc4d8, xOf(bx) + .62, .22, zOf(by));
        });
        [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {
            const post = new THREE.Mesh(cylG, matOf(0xb9c9de));
            post.scale.set(.07, 3, .07); post.position.set(xOf(lx), 1.5, zOf(ly)); props.add(post);
            ball(.17, 0xfff1a8, xOf(lx), 3.05, zOf(ly));
        });

        // Nhà / sân trong sân trường (P trong js/config.js)
        P.forEach((p) => {
            const lock = p.lv && S.lv < p.lv;
            const cx0 = xOf(p.x + p.w / 2);
            if (p.b) {
                const w = p.w / W3PX, bodyTop = p.y + 55, bodyH = p.h - 65;
                const d = bodyH / W3PX, zc2 = zOf(bodyTop + bodyH / 2);
                cube(w, bodyH / W3PX, d, hexOf(p.c), cx0, bodyH / W3PX / 2, zc2);
                cube(w + .18, .22, d + .18, 0xfffdf5, cx0, bodyH / W3PX - .35, zc2); // gờ trắng
                const roof = new THREE.Mesh(coneG, matOf(hexOf(p.r || p.c)));
                roof.rotation.y = Math.PI / 4;
                const hr = Math.hypot(w, d) / 1.3;
                roof.scale.set(hr, 1.7, hr); roof.position.set(cx0, bodyH / W3PX + .8, zc2);
                props.add(roof);
                cube(1.1, 2, .18, 0x9c6b45, cx0, 1, zOf(p.y + p.h - 12));
                if (p.id === "can") {
                    [["🍔", .45, .35], ["🥤", .7, .25]].forEach(([e, ox, oy]) => {
                        const s = emojiSprite(e, .9);
                        s.position.set(xOf(p.x + p.w * ox), bodyH / W3PX + 1.2, zOf(bodyTop + bodyH * oy));
                        props.add(s);
                    });
                } else if (p.id === "shop") {
                    const s = emojiSprite("🛍️", .9);
                    s.position.set(xOf(p.x + p.w / 2), bodyH / W3PX + 1.2, zOf(bodyTop + 40));
                    props.add(s);
                }
            } else {
                const w = p.w / W3PX, d = p.h / W3PX, zc2 = zOf(p.y + p.h / 2);
                cube(w, .14, d, lock ? 0x8fa0a0 : hexOf(p.c), cx0, .07, zc2);
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y));
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y + p.h));
                cube(.12, .5, d, 0xffffff, xOf(p.x), .25, zc2);
                cube(.12, .5, d, 0xffffff, xOf(p.x + p.w), .25, zc2);
                if (lock) {
                    const lk = sign("🔒 Mở ở cấp " + p.lv, "#ffffff", 40, 512, 96, 1);
                    lk.position.set(cx0, 1.3, zc2); lk.userData.y = 1.3; marks.add(lk);
                } else if (p.id === "garden") {
                    ["🌷", "🌼", "🌻"].forEach((e, i) => {
                        for (let j = 0; j < 6; j++) {
                            const s = emojiSprite(e, .6);
                            s.position.set(xOf(p.x + 50 + j * 70), .5, zOf(p.y + 80 + i * 80));
                            props.add(s);
                        }
                    });
                } else if (p.id === "pet") {
                    const pet = S.pet || defaultPetState();
                    const sp = PET_SPECIES[pet.species] || PET_SPECIES.dog;
                    const s = emojiSprite(sp.icon, 2.1);
                    s.position.set(xOf(p.x + p.w / 2), 1.15, zOf(p.y + 190)); props.add(s);
                    [["🦴", .16, .62], ["🎾", .82, .56], ["🐾", .28, .28]].forEach(([e, ox, oy]) => {
                        const d2 = emojiSprite(e, .9);
                        d2.position.set(xOf(p.x + p.w * ox), .55, zOf(p.y + p.h * oy)); props.add(d2);
                    });
                    const lv = sign(`${pet.name} · Lv ${pet.level}`, "#fff3c4", 40, 512, 96, .75);
                    lv.position.set(xOf(p.x + p.w / 2), 2.6, zOf(p.y + 60)); lv.userData.y = 2.6; marks.add(lv);
                } else if (p.id === "gym") {
                    [["⚽", .18, .55], ["🏀", .55, .3], ["🏃", .78, .7], ["🥇", .3, .8]].forEach(([e, ox, oy]) => {
                        const s = emojiSprite(e, 1.1);
                        s.position.set(xOf(p.x + p.w * ox), .7, zOf(p.y + p.h * oy)); props.add(s);
                    });
                }
            }
        });
    }

    /* ══════ NHÀ ĂN ══════ */
    function buildCanteen() {
        scene.background = new THREE.Color(0xfff2d8);
        scene.fog = null;
        openField("#f6e6c6", "#fff2d8");
        const wallY = 195, hi = 3.4;

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#fdf3dc"); gr.addColorStop(1, "#efd9b4");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.fillStyle = "rgba(214,170,110,.16)";
            for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {
                if ((i + j) % 2) cx.fillRect(uX(i * 60, S), uY(190 + j * 45, S), 60 / WW * S, 45 / WH * S);
            }
            wrect(cx, 0, 0, WW, wallY, "#f7e3c0", S);
            wrect(cx, 0, wallY - 8, WW, 8, "#8b6b4a", S);
        });

        // Tường sau + tường hai bên
        cube(WW / W3PX, hi, wallY / W3PX, 0xf7e3c0, 0, hi / 2, zOf(wallY / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(66), hi / 2, zOf((WH + wallY) / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(WW - 66), hi / 2, zOf((WH + wallY) / 2));

        // Cửa sổ
        [150, 1250].forEach((wx) => {
            const w = 150 / W3PX, x = xOf(wx);
            cube(w + .2, 2.1, .2, 0xffffff, x, 2.1, zOf(wallY) - .02);
            cube(w, 1.7, .3, 0x9fd8ff, x, 2.1, zOf(wallY) - .12);
        });

        // Biển hiệu
        const menu = sign("🍔 NHÀ ĂN VUI VẺ 🍜", "#ffd23f", 42, 512, 104, 1.1);
        menu.position.set(xOf(700), 2.9, zOf(wallY) - .2); menu.userData.y = 2.9; marks.add(menu);

        // Quầy thức ăn
        cube(760 / W3PX, .95, 70 / W3PX, 0xd98b4a, xOf(700), .48, zOf(235));
        cube(740 / W3PX, .1, 78 / W3PX, 0xfff4d6, xOf(700), 1.0, zOf(235));
        ["🍱", "🍜", "🥪", "🍎", "🥛", "🍰"].forEach((e, i) => {
            const s = emojiSprite(e, .62);
            s.position.set(xOf(400 + i * 120), 1.22, zOf(235)); props.add(s);
        });

        // Tủ kính + bảng thực đơn
        cube(1.9, 2.3, .7, 0xe3f2fd, xOf(155), 1.15, zOf(300));
        cube(2.2, 2.6, .2, 0xfffdf5, xOf(1240), 1.6, zOf(wallY) - .18);
        const menu2 = sign("THỰC ĐƠN\n🍜 🍱 🥪 🥛", "#e65100", 34, 512, 200, .85);
        menu2.position.set(xOf(1240), 1.7, zOf(wallY) - .35); menu2.userData.y = 1.7; marks.add(menu2);

        // Đầu bếp
        const chef = emojiSprite("👩‍🍳", 1.5);
        chef.position.set(xOf(700), 1.2, zOf(150)); props.add(chef);

        // Bàn ăn + ghế
        [[360, 430], [760, 430], [1060, 430], [360, 620], [760, 620], [1060, 620]].forEach(([tx0, ty0], i) => {
            const x = xOf(tx0), z = zOf(ty0);
            cube(2.6, .16, 1.5, 0xc98a4b, x, .8, z);
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z - .5);
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z - .5);
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z + .5);
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z + .5);
            cube(.9, .1, .6, 0x90a4ae, x - 1.9, .55, z);
            cube(.9, .1, .6, 0x90a4ae, x + 1.9, .55, z);
            const food = emojiSprite(i % 2 ? "🍱" : "🍜", .55);
            food.position.set(x, 1.05, z); props.add(food);
        });

        // Cây cảnh
        [[120, 520], [1290, 520], [120, 700], [1290, 700]].forEach(([px, py]) => {
            const s = emojiSprite("🪴", .85);
            s.position.set(xOf(px), .55, zOf(py)); props.add(s);
        });

        // Cửa ra sân
        cube(220 / W3PX, 2.4, .25, 0x9fd8ff, xOf(700), 1.2, zOf(WH - 8));
        const outSign = sign("🚪 Ra sân trường", "#fff3c4", 34, 512, 92, .8);
        outSign.position.set(xOf(700), 1.8, zOf(WH - 30)); outSign.userData.y = 1.8; marks.add(outSign);
    }

    /* ══════ HÀNH LANG ══════ */
    function buildHall(level) {
        scene.background = new THREE.Color(0xe9f1fb);
        scene.fog = null;
        openField("#ddcba8", "#e9f1fb");
        const yWall = 195, hi = 3.4;
        const doors = level === 1
            ? KS.map(k => ({ x: DX[k] + 25, w: 160, hex: hexOf(RM[k].c) }))
            : [{ x: DX.lib + 25, w: 160, hex: hexOf(RM.lib.c) }];

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, uY(420, S), 0, uY(170, S));
            gr.addColorStop(0, "#d9c7a4"); gr.addColorStop(1, "#ecdfc6");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.fillStyle = "rgba(0,0,0,.05)";
            for (let i = 0; i < 29; i++) for (let j = 0; j < 5; j++) {
                if ((i + j) % 2) cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 60 / WH * S);
            }
            wrect(cx, 0, 166, WW, 8, "#8b6b4a", S);
            // thảm chạy dọc hành lang sát tường lớp
            wrect(cx, 0, 210, WW, 26, "#ffd6e4", S);
            wrect(cx, 0, 236, WW, 54, "#bfe3ff", S);
            wrect(cx, 0, 290, WW, 26, "#ffd6e4", S);
        }, 2048);

        // khối tường lớp học phía bắc (2D cấm đi vào y < 195)
        cube(WW / W3PX, hi, yWall / W3PX, 0xf3d9b8, 0, hi / 2, zOf(yWall / 2));
        cube(.3, hi, (WH - yWall) / W3PX, 0xe7d3ac, xOf(WW - 6), hi / 2, zOf((WH + yWall) / 2));
        // tường đầu tây + cửa ra sân (vách kín để hành lang không bị hở)
        const wx = xOf(4);
        cube(.34, hi, (250 - yWall) / W3PX, 0xf6e7c8, wx, hi / 2, zOf((yWall + 250) / 2));
        cube(.34, hi, (WH - 350) / W3PX, 0xf6e7c8, wx, hi / 2, zOf((350 + WH) / 2));
        cube(.34, hi - 2.4, 100 / W3PX, 0xf6e7c8, wx, hi - (hi - 2.4) / 2, zOf(300));
        cube(.3, 2.4, 100 / W3PX, 0x9fd8ff, wx + .04, 1.2, zOf(300));
        // lan can thấp phía nam để máy quay không bị che
        cube(WW / W3PX, .85, .12, 0xcfe0f5, 0, .42, zOf(WH - 8));
        cube(WW / W3PX, .16, .1, 0xd9b98a, 0, .08, zOf(yWall) + .06);

        // cửa lớp dọc tường phía bắc
        let cur = 0;
        doors.forEach((d) => {
            const a = d.x - d.w / 2, b = d.x + d.w / 2;
            if (a > cur) cube((a - cur) / W3PX, hi, .34, 0xf6e7c8, xOf((cur + a) / 2), hi / 2, zOf(yWall));
            const px = xOf(d.x), pz = zOf(yWall), half = d.w / W3PX / 2;
            cube(d.w / W3PX, hi - 2.4, .34, 0xf6e7c8, px, hi - (hi - 2.4) / 2, pz);
            cube(.22, 2.4, .42, d.hex, px - half, 1.2, pz);
            cube(.22, 2.4, .42, d.hex, px + half, 1.2, pz);
            cube(d.w / W3PX * .8, .12, .5, d.hex, px, .06, pz + .35);
            cur = b;
        });
        if (cur < WW) cube((WW - cur) / W3PX, hi, .34, 0xf6e7c8, xOf((cur + WW) / 2), hi / 2, zOf(yWall));

        if (level === 2) {
            // tường tầng 2 có cửa sổ lớn nhìn ra sân
            [140, 340, 1290, 1490].forEach(wx => {
                const w = 130 / W3PX, x = xOf(wx + 65);
                cube(w + .2, 2, .2, 0xffffff, x, 2.1, zOf(yWall) - .02);
                cube(w, 1.6, .3, 0x9fd8ff, x, 2.1, zOf(yWall) - .12);
            });
        } else {
            KS.forEach((k) => {
                const px = xOf(DX[k] + 130), pz = zOf(yWall);
                for (let j = 0; j < 3; j++)
                    cube(1.2, 1.3, .1, [0xe17055, 0xfdcb6e, 0x74b9ff][(KS.indexOf(k) + j) % 3], px + j * .8, 2.1, pz - .06);
            });
        }

        // chậu cây cảnh dọc tường
        [170, 500, 820, 1180, 1500].forEach(x => {
            const s = emojiSprite("🪴", .8);
            s.position.set(xOf(x), .45, zOf(208)); props.add(s);
        });

        // tủ cá nhân (locker) trong các khoảng trống giữa cửa lớp
        [[420, 560], [1100, 1240]].forEach(([a, b]) => {
            const w = (b - a) / W3PX, cx0 = xOf((a + b) / 2), cz0 = zOf(yWall) + .32;
            cube(w, 1.55, .5, 0x8fc7e8, cx0, .78, cz0);
            cube(w + .08, .12, .56, 0xd6ecfb, cx0, 1.6, cz0);
            for (let k = 1; k < 4; k++)
                cube(.05, 1.35, .02, 0xffffff, xOf(a + (b - a) * k / 4), .78, cz0 + .26);
        });

        // cầu thang bộ cuối hành lang (vùng 1560..1700 của ZN())
        const sx = xOf(1630), sz = zOf(300);
        for (let i = 0; i < 9; i++)
            cube(3, .26, .6, i % 2 ? 0xd9c49a : 0xe8d5ae, sx, .13 + i * .26, sz + 2 - i * .55);
        cube(3.2, 2.6, .3, 0xb99a6b, sx, 1.3, sz + 2.6);

        // cửa ra sân phía tây
    }

    /* ══════ LỚP HỌC ══════ */
    function buildRoom(r) {
        const info = RM[r];
        scene.background = new THREE.Color(0xeef4fb);
        scene.fog = null;
        openField(info.f, "#eef4fb");
        const yTop = 280, xL = 60, xR = 940, hi = 3.4;

        ground((cx, S) => {
            cx.fillStyle = info.f; cx.fillRect(0, 0, S, S);
            cx.fillStyle = "rgba(0,0,0,.06)";
            for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) {
                if ((i + j) % 2) cx.fillRect(uX(i * 50, S), uY((j + 1) * 50, S), 50 / WW * S, 50 / WH * S);
            }
            wrect(cx, 0, 128, WW, 14, "#8b6b4a", S);
        });

        // bục giảng: dải cấm đi vào y < 280 làm bệ thấp + tường hậu
        const stageW = (xR - xL) / W3PX, stageZ = zOf(yTop / 2);
        cube(stageW, .34, yTop / W3PX, 0xe6d3ae, xOf((xL + xR) / 2), .17, stageZ);
        cube(stageW, hi, 36 / W3PX, 0xf6efdd, xOf((xL + xR) / 2), hi / 2, zOf(18));

        const bx = xOf(500), bz = zOf(52);
        const boardTex = tex(1024, 320, (cx, w, h) => {
            cx.fillStyle = "#7a5230"; cx.fillRect(0, 0, w, h);
            cx.fillStyle = "#2f5d4a"; cx.fillRect(20, 18, w - 40, h - 36);
            cx.fillStyle = "#fff8e6"; cx.font = "bold 56px system-ui";
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillText(info.e + "  " + info.b, w / 2, h / 2);
        });
        const pg = new THREE.PlaneGeometry(8, 2.4);
        const board = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: boardTex }));
        board.position.set(bx, 2.1, bz + .1); props.add(board);
        cube(6, 2.8, .2, 0x7a5230, bx, 2.1, bz - .05);
        const clock = ball(.55, 0xffffff, xOf(110), 2.4, zOf(60) + .2);
        clock.scale.set(.55, .55, .2);
        [xOf(50), xOf(950)].forEach(x => { const s = emojiSprite(info.e, 1); s.position.set(x, 1.8, zOf(170)); props.add(s); });
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
        win.position.set(xOf(885), 2.2, zOf(64) + .22); props.add(win);
        cube(2.7, 1.9, .12, 0xffffff, xOf(885), 2.2, zOf(64) + .12);

        cube(1.9, .95, 1.05, 0x9c6b3f, xOf(500), .82, zOf(250));       // bàn giáo viên
        const apple = emojiSprite("🍎", .4); apple.position.set(xOf(460), 1.5, zOf(250)); props.add(apple);
        cube(3.5, .3, 1.1, 0x7a4a2a, xOf(500), .15, zOf(577));          // bục dưới (như 2D)

        // tường bao tây/đông + lan can nam
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xL), hi / 2, zOf((WH + yTop) / 2));
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xR), hi / 2, zOf((WH + yTop) / 2));
        cube(stageW, .85, .12, 0xcfe0f5, xOf((xL + xR) / 2), .42, zOf(WH - 6));

        desks.forEach((d) => {
            const x = xOf(d[0] + 45), z = zOf(d[1] + 28);
            cube(2, .12, .85, 0xc68b4e, x, .74, z);
            [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]].forEach(([ox, oz]) =>
                cube(.12, .74, .12, 0x7a5230, x + ox, .37, z + oz));
            cube(.9, .1, .5, 0xffffff, x, .82, z - .1);                 // quyển vở
            cube(.55, .45, .55, 0xd9b382, x, .22, z + .8);               // ghế
        });

        if (r === "lib") {
            [70, 810].forEach(bx0 => {
                const x = xOf(bx0 + 60), z = zOf(220);
                cube(2.7, 3.1, .8, 0x9c6b40, x, 1.55, z);
                for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++)
                    cube(.3, .9, .5, [0xe17055, 0xfdcb6e, 0x74b9ff, 0x55b36a, 0xe07aa8, 0x8f7ae0][(i + j) % 6],
                        x - 1.1 + j * .44, 1 + i * 1.2, z + .18);
            });
        }
    }

    /* ══════ biển vùng — cùng dữ liệu với ZN() ══════ */
    function zoneText(z) {
        if (z.id === "school") return "🏫 Vào trường";
        if (z.id === "out") return "🚪 Ra sân trường";
        if (z.id === "can-out") return "🚪 Ra sân trường";
        if (z.id === "can-food") return "🍔 Gọi món";
        if (z.id === "stairs") return "🪜 Lên tầng 2";
        if (z.id === "down") return "🪜 Xuống tầng 1";
        if (z.id === "exit") return "🚪 Ra hành lang";
        if (z.id.slice(0, 2) === "d_") return "🚪 " + RM[z.id.slice(2)].n;
        if (z.id === "teach") return rk === "lib" ? "📖 Đứng đây để đọc truyện" : "📚 Đứng đây để học";
        const p = P.find(x => x.id === z.id);
        return p ? (p.lv && S.lv < p.lv ? "🔒 Mở ở cấp " + p.lv : p.n) : "⭐ " + z.id;
    }
    function buildMarks() {
        ZN().forEach((z) => {
            // Biển vùng treo cao hơn đầu nhân vật và nhỏ lại để không che mặt.
            const gate = z.id === "school";
            const s = gate
                ? sign(zoneText(z), "#fff8e0", 54, 512, 140, .95)
                : sign(zoneText(z), "#fff6d6", 40, 512, 120, .68);
            let y = gate ? 3.55 : 2.02;
            s.position.set(xOf(z.x + z.w / 2), y, zOf(z.y + z.h / 2) + (gate ? .34 : 0));
            // Cửa ra lớp nằm ngay sát máy quay: dời sang bên trái, sát lan can
            // để không dán lên mặt nhân vật chính.
            if (z.id === "exit") {
                y = 1.55;
                s.position.set(xOf(z.x + 26), y, zOf(z.y + z.h) - .05);
            }
            s.userData.y = y;
            marks.add(s);
        });
    }

    /* ══════ nhân vật ══════ */
    function limb(hex, w, h, d, x, y, z, par) {
        const p = new THREE.Group(); p.position.set(x, y, z); par.add(p);
        const b = new THREE.Mesh(boxG, matOf(hex));
        b.scale.set(w, h, d); b.position.set(0, -h / 2, 0); p.add(b);
        return p;
    }
    function makeKid(cssHex, hat, name) {
        // Học sinh chibi anime: đầu to, mắt to long lanh, áo màu pastel, giày trắng.
        const root = new THREE.Group();
        const body = new THREE.Group(); body.position.y = .6; root.add(body);
        const kid = { root, body, face: 0 };
        kid.legL = limb(0x4a5b8f, .18, .42, .2, -.12, .6, 0, root);
        kid.legR = limb(0x4a5b8f, .18, .42, .2, .12, .6, 0, root);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legL);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legR);
        cube(.58, .5, .38, cssHex, 0, .2, 0, body);
        cube(.58, .1, .39, 0xffffff, 0, -.03, 0, body);          // viền áo
        kid.armL = limb(cssHex, .15, .4, .16, -.36, .42, 0, body);
        kid.armR = limb(cssHex, .15, .4, .16, .36, .42, 0, body);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armL);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armR);
        const head = new THREE.Group(); head.position.y = .78; body.add(head);
        ball(.29, 0xffe2c4, 0, 0, 0, head);
        ball(.295, 0x53382a, 0, .075, .03, head);                 // tóc
        cube(.5, .16, .12, 0x53382a, 0, .19, -.2, head);          // mái
        const eL = ball(.062, 0x2a2350, -.105, 0, -.255, head); eL.scale.set(.062, .085, .035);
        const eR = ball(.062, 0x2a2350, .105, 0, -.255, head); eR.scale.set(.062, .085, .035);
        ball(.022, 0xffffff, -.125, .045, -.285, head);
        ball(.022, 0xffffff, .085, .045, -.285, head);
        const bL = ball(.05, 0xffa6b4, -.185, -.075, -.23, head); bL.scale.set(.055, .032, .02);
        const bR = ball(.05, 0xffa6b4, .185, -.075, -.23, head); bR.scale.set(.055, .032, .02);
        const sm = new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 10, Math.PI), matOf(0x8a2b2b));
        sm.position.set(0, -.11, -.25); sm.rotation.z = Math.PI; head.add(sm);
        if (hat) { const e = emojiSprite(hat, .5); e.position.set(0, .38, -.02); head.add(e); }
        // bóng mềm dưới chân
        const sh = new THREE.Mesh(new THREE.CircleGeometry(.3, 16),
            new THREE.MeshBasicMaterial({ color: 0x2b3a55, transparent: true, opacity: .16, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.y = .012; root.add(sh);
        if (name) {
            const n = nameTag(name);
            n.position.set(0, 2.1, 0); root.add(n);
        }
        return kid;
    }
    /* Nhân vật chính dựng thành model 3D thật (không dùng ảnh billboard):
       ngôi sao vàng đội mũ tốt nghiệp xanh, tay găng trắng, giày xanh, ba lô
       sau lưng — lấy cảm hứng từ public/edu_character.png nhưng là khối 3D
       nên nhìn được mọi góc khi camera xoay. Dùng lại geometry/material dùng
       chung để đổi trang phục/đổi cảnh không rò rỉ bộ nhớ. */
    let starBodyGeo = null;
    function makeStarPlayer(name) {
        const root = new THREE.Group();
        if (!starBodyGeo) {
            const sh = new THREE.Shape();
            for (let i = 0; i < 10; i++) {
                const rad = i % 2 ? .25 : .55;
                const a = Math.PI / 2 + i * Math.PI / 5;
                const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
                if (!i) sh.moveTo(x, y); else sh.lineTo(x, y);
            }
            sh.closePath();
            starBodyGeo = new THREE.ExtrudeGeometry(sh, {
                depth: .2, bevelEnabled: true, bevelSegments: 2, steps: 1,
                bevelSize: .035, bevelThickness: .035, curveSegments: 4
            });
            starBodyGeo.translate(0, 0, -.1);
        }

        const YEL = 0xffcf1a, BLUE = 0x2f5fd0, WHITE = 0xffffff;
        const body = new THREE.Group(); body.position.y = .82; root.add(body);

        // thân: ngôi sao 5 cánh dày, mặt trước quay về -z (hướng di chuyển)
        body.add(new THREE.Mesh(starBodyGeo, matOf(YEL)));

        // ── mặt trước ──
        const faceG = new THREE.Group(); body.add(faceG);
        const eyeL = ball(.06, 0x3a2416, -.15, .04, -.17, faceG);
        eyeL.scale.set(.06, .078, .028);
        const eyeR = ball(.06, 0x3a2416, .15, .04, -.17, faceG);
        eyeR.scale.set(.06, .078, .028);
        ball(.019, WHITE, -.17, .072, -.195, faceG);
        ball(.019, WHITE, .13, .072, -.195, faceG);
        const browL = cube(.09, .022, .022, 0x3a2416, -.15, .135, -.16, faceG);
        browL.rotation.z = .22;
        const browR = cube(.09, .022, .022, 0x3a2416, .15, .135, -.16, faceG);
        browR.rotation.z = -.22;
        const smile = new THREE.Mesh(
            new THREE.TorusGeometry(.085, .017, 8, 14, Math.PI),
            matOf(0x8a2b2b)
        );
        smile.position.set(0, -.06, -.16); smile.rotation.z = Math.PI; faceG.add(smile);
        const ckL = ball(.05, 0xff9aa8, -.31, -.03, -.145, faceG);
        ckL.scale.set(.055, .036, .018);
        const ckR = ball(.05, 0xff9aa8, .31, -.03, -.145, faceG);
        ckR.scale.set(.055, .036, .018);

        // ── mũ tốt nghiệp ──
        const cap = new THREE.Group();
        cap.position.set(0, .46, 0); cap.rotation.set(-.06, .55, .06); body.add(cap);
        const capBase = new THREE.Mesh(cylG, matOf(BLUE));
        capBase.scale.set(.17, .12, .17); cap.add(capBase);
        cube(.46, .05, .46, BLUE, 0, .09, 0, cap);
        ball(.028, 0xa9c4ff, 0, .125, 0, cap);
        const tas = new THREE.Mesh(cylG, matOf(0xffb300));
        tas.scale.set(.012, .17, .012); tas.position.set(.23, -.02, 0); cap.add(tas);
        ball(.032, 0xffb300, .23, .08, 0, cap);
        cube(.05, .07, .04, 0xffb300, .23, -.13, 0, cap);

        // ── tay + găng trắng ──
        const armL = kidArm(body, -.48, -.3, YEL, WHITE);
        const armR = kidArm(body, .48, .3, YEL, WHITE);

        // ── chân + giày ──
        const legL = kidLeg(root, -.16, YEL, BLUE, WHITE);
        const legR = kidLeg(root, .16, YEL, BLUE, WHITE);

        // ── ba lô sau lưng (nhìn thấy khi camera ở phía sau) ──
        cube(.42, .44, .16, BLUE, 0, -.02, .2, body);
        cube(.24, .18, .05, 0xf59a1e, 0, -.12, .29, body);
        cube(.08, .06, .06, YEL, 0, -.12, .32, body);

        const shadow = new THREE.Mesh(
            new THREE.CircleGeometry(.38, 20),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })
        );
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; root.add(shadow);

        const kid = { root, body, face: Math.PI, isStar: true, baseY: .82, legL, legR, armL, armR };
        if (name) {
            // Nhãn tên nhỏ gọn, tự co chữ nên "Quản trị hệ thống" vẫn đủ hai đầu.
            const n = nameTag(name);
            n.position.set(0, 1.76, 0); root.add(n);
        }
        return kid;
    }
    /* Tay: group ở vai, cánh tay vàng + găng trắng; trả group để pose xoay. */
    function kidArm(body, x, tilt, YEL, WHITE) {
        const g2 = new THREE.Group();
        g2.position.set(x, 0, 0); g2.rotation.z = tilt; body.add(g2);
        const arm = new THREE.Mesh(cylG, matOf(YEL));
        arm.scale.set(.062, .26, .062); arm.position.y = -.13; g2.add(arm);
        ball(.085, WHITE, 0, -.28, 0, g2);
        return g2;
    }
    /* Chân: group ở hông, ống chân vàng + giày xanh đế trắng. */
    function kidLeg(root, x, YEL, BLUE, WHITE) {
        const g2 = new THREE.Group();
        g2.position.set(x, .45, 0); root.add(g2);
        const leg = new THREE.Mesh(cylG, matOf(YEL));
        leg.scale.set(.07, .3, .07); leg.position.y = -.15; g2.add(leg);
        cube(.2, .12, .3, BLUE, 0, -.34, -.03, g2);
        cube(.21, .05, .31, WHITE, 0, -.415, -.03, g2);
        return g2;
    }
    function pose(kid, t, mv) {
        const a = Math.min(1, .2 + mv), s = Math.sin(t);
        if (kid.isStar) {
            // nhún theo nhịp bước, thân lắc nhẹ, tay chân đưa qua lại
            kid.body.position.y = kid.baseY + Math.abs(s) * .06 * a;
            kid.body.rotation.z = s * .05 * a;
            kid.body.rotation.y = s * .06 * a;
            kid.legL.rotation.x = s * a * .8; kid.legR.rotation.x = -s * a * .8;
            kid.armL.rotation.x = -s * a * .7; kid.armR.rotation.x = s * a * .7;
            return;
        }
        kid.legL.rotation.x = s * a; kid.legR.rotation.x = -s * a;
        kid.armL.rotation.x = -s * a * .8; kid.armR.rotation.x = s * a * .8;
        kid.body.position.y = .6 + Math.abs(Math.cos(t)) * .04 * a;
    }
    function place(kid, x2, y2, face) {
        kid.root.position.set(xOf(x2), 0, zOf(y2));
        kid.root.rotation.y = face;
    }
    function putKid(o, maker) {
        if (!o._kid) o._kid = maker();
        if (!o._kid.added) { kids.add(o._kid.root); o._kid.added = true; }
        return o._kid;
    }
    function hideKid(o) {
        if (o && o._kid && o._kid.added) { kids.remove(o._kid.root); o._kid.added = false; }
    }

    let player = null, playerKey = "";
    const teacherObj = {};

    function syncKids(force) {
        const key = S.col + "|" + S.hat + "|" + playerName;
        if (!player || key !== playerKey) {
            if (player) kids.remove(player.root);
            player = makeStarPlayer(playerName);
            playerKey = key;
            kids.add(player.root);
        }
        if (!force) return;
        npcs.forEach(n => { n._kid = null; });
        studs.forEach(s => { s._kid = null; });
        teacherObj._kid = null;
    }

    function updateKids() {
        npcs.forEach((n) => {
            if (n.sc !== sc) return hideKid(n);
            const k = putKid(n, () => makeKid(hexOf(n.c), n.h, n.n));
            place(k, n.x, n.y, Math.atan2(-(n.tx - n.x), -(n.ty - n.y)));
            pose(k, tt * 9 + n.x * .1, n.mv);
        });
        if (sc === "room") {
            studs.forEach((s) => {
                if (!s.on) return hideKid(s);
                const k = putKid(s, () => makeKid(hexOf(s.c), "", s.n));
                place(k, s.x, s.y + 34, 0);                  // quay lên bảng
                k.legL.rotation.x = k.legR.rotation.x = 1.2; // ngồi
                k.armL.rotation.x = k.armR.rotation.x = .9;
            });
            const info = RM[rk];
            const t = putKid(teacherObj, () => makeKid(hexOf(info.c), "🎓", info.t));
            place(t, 500, 226, Math.PI);                     // giáo viên quay ra lớp
            t.root.position.y = .34;                         // đứng trên bục giảng
        } else {
            studs.forEach(hideKid);
            hideKid(teacherObj);
        }

        const vx = me.dx || 0, vy = me.dy || 0;
        const spd = Math.hypot(vx, vy);
        if (spd > .04) player.face = Math.atan2(-vx, -vy);
        place(player, me.x, me.y, player.face);
        pose(player, me.t * 1.4 + tt * 4, me.mv);

        // hoa nhiệm vụ 🌸 hiện ngoài sân
        if (sc === "out") {
            flowers.forEach((f) => {
                if (!f._s) { f._s = emojiSprite("🌸", .7); flowerG.add(f._s); }
                f._s.position.set(xOf(f.x), .55 + Math.sin(tt * 3 + f.x) * .08, zOf(f.y));
            });
            for (let i = flowerG.children.length - 1; i >= 0; i--) {
                const c = flowerG.children[i];
                if (flowers.some(f => f._s === c)) continue;
                if (c.material && c.material.map) c.material.map.dispose();
                flowerG.remove(c);
            }
        } else if (flowerG.children.length) {
            flowerG.children.forEach(c => { if (c.material && c.material.map) c.material.map.dispose(); });
            flowerG.clear();
        }
    }

    /* ══════ máy quay sau vai ══════ */
    /* Góc nhìn ngang hơn (pit nhỏ) để thấy bầu trời + toà nhà có đồng hồ phía
       sau; khoảng cách 5m giữ toàn thân mascot trong khung (kể cả mũ, giày). */
    /* Góc máy theo từng cảnh: ngoài sân thấp & gần để mascot to, rõ nét;
       trong nhà cao & lùi xa để nhìn trọn không gian hành lang/lớp/nhà ăn
       thay vì bị bóp chặt vào một góc phòng. */
    const VIEWS = {
        out: { dist: 6.1, pit: .02, ty: 1.2 },
        hall: { dist: 8.2, pit: .33, ty: 1.3 },
        hall2: { dist: 8.2, pit: .33, ty: 1.3 },
        room: { dist: 9.2, pit: .42, ty: 1.2 },
        can: { dist: 10.2, pit: .4, ty: 1.3 },
    };
    let yaw = 0, yawT = 0, pit = .12, dist = 5.7, camTy = 1.2, drag = 0, dragId = null, dragX = 0, settled = false;
    stage.addEventListener("pointerdown", (e) => {
        if (open_ || e.button) return;
        dragId = e.pointerId; dragX = e.clientX;
        try { stage.setPointerCapture(dragId); } catch (err) { }
    });
    stage.addEventListener("pointermove", (e) => {
        if (e.pointerId !== dragId) return;
        yawT -= (e.clientX - dragX) * .006; dragX = e.clientX; drag = 1.2;
    });
    const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    function resize() {
        const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
        renderer.setSize(w, h);
        camera.aspect = w / h; camera.fov = w < h ? 68 : 58;
        camera.updateProjectionMatrix();
    }
    addEventListener("resize", resize);
    resize();

    /* ══════ đổi cảnh ══════ */
    function enter() {
        WW = D[sc][0]; WH = D[sc][1];
        clearGroup(props); clearGroup(marks); clearGroup(flowerG); clearGroup(kids);
        cloudSprites.length = 0;
        traffic.length = 0;
        if (sc === "out") buildOut();
        else if (sc === "can") buildCanteen();
        else if (sc === "hall") buildHall(1);
        else if (sc === "hall2") buildHall(2);
        else buildRoom(rk);
        buildMarks();
        player = null; playerKey = "";
        npcs.forEach(n => { n._kid = null; });
        studs.forEach(s => { s._kid = null; });
        teacherObj._kid = null;
        flowers.forEach(f => { f._s = null; });
        settled = false; yawT = yaw;
        syncKids(true);
    }

    const camTarget = new THREE.Vector3();
    const camWant = new THREE.Vector3();
    function frame(dt) {
        syncKids(false);   // bé đổi áo/mũ trong Cửa hàng là tạo hình đổi theo
        updateKids();

        const spd = Math.hypot(me.dx || 0, me.dy || 0);
        if (spd > .08 && !dragId) yawT = Math.atan2(-(me.dx || 0), -(me.dy || 0));
        drag = Math.max(0, drag - dt);
        const ease = drag || dragId ? 10 : (spd > .08 ? 3.2 : 1.1);
        yaw += Math.atan2(Math.sin(yawT - yaw), Math.cos(yawT - yaw)) * Math.min(1, dt * ease);

        const px = xOf(me.x), pz = zOf(me.y);
        // Máy quay êm dần sang góc nhìn của cảnh mới (sân ↔ trong nhà).
        const view = VIEWS[sc] || VIEWS.out;
        const easeCam = settled ? Math.min(1, dt * 3.4) : 1;
        dist += (view.dist - dist) * easeCam;
        pit += (view.pit - pit) * easeCam;
        camTy += (view.ty - camTy) * easeCam;

        // Nhân vật đứng giữa khung; thêm chút khoảng lùi cho màn hình hẹp để
        // nhãn tên hai bên không bị cắt.
        const aspect = (typeof W !== "undefined" && H > 0) ? W / H : 1.7;
        const fit = aspect < 1.5 ? 1 + (1.5 - aspect) * .22 : 1;
        const D = dist * fit;
        camTarget.set(px, camTy, pz);
        const cp = Math.cos(pit) * D;
        camWant.set(px + Math.sin(yaw) * cp, camTy + Math.sin(pit) * D, pz + Math.cos(yaw) * cp);
        if (!settled) { camera.position.copy(camWant); settled = true; }
        else camera.position.lerp(camWant, Math.min(1, dt * 8));
        camera.lookAt(camTarget);

        // xe cộ chạy trên đường vành đai (chỉ có ở sân trường)
        if (traffic.length && sc === "out") {
            traffic.forEach((t) => {
                t.pos += t.speed * t.dir * dt;
                if (t.pos > t.max) t.pos = t.min;
                else if (t.pos < t.min) t.pos = t.max;
                if (t.axis === "x") t.car.position.x = t.pos;
                else t.car.position.z = t.pos;
            });
        }

        // mây trôi rất chậm ở sân trường
        if (cloudSprites.length && sc === "out") {
            cloudSprites.forEach((c) => {
                c.position.x += (c.userData.drift || .25) * dt;
                if (c.position.x > (c.userData.wrap || 78)) c.position.x = -(c.userData.wrap || 78);
            });
        }

        marks.children.forEach((m, i) => {
            m.position.y = (m.userData.y || 1.5) + Math.sin(tt * 2 + i) * .06;
        });
        renderer.render(scene, camera);
    }

    /* ══════ lớp vẽ 2D phủ trên: chữ +x, đồng hồ hái hoa, tối màn ══════ */
    const pv = new THREE.Vector3();
    function project(x2, y2, up) {
        pv.set(xOf(x2), up || 0, zOf(y2));
        pv.project(camera);
        if (pv.z > 1) return null;
        return { x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H };
    }
    function overlay() {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        ft.forEach((f) => {
            const p = project(f.x, f.y, 1.7);
            if (!p) return;
            g.globalAlpha = Math.min(1, f.t);
            tx(f.s, p.x, p.y - (1.4 - f.t) * 40, 18, "#ffd23f", "rgba(0,0,0,.7)");
            g.globalAlpha = 1;
        });
        // Chỉ đường nhiệm vụ (QG do js/world.js tính mỗi khung): chiếu điểm
        // cần tới lên màn hình — trong khung thì vẽ ▼ nhún + nhãn, ngoài
        // khung thì vẽ mũi tên cam ở mép màn hình chỉ hướng.
        if (typeof QG !== "undefined" && QG) {
            const bob = Math.sin(tt * 4) * 8;
            const p = project(QG.x, QG.y, 1.1);
            if (p && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40) {
                g.font = "900 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
                g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.45)";
                g.strokeText("▼", p.x, p.y - 30 + bob);
                g.fillStyle = "#ffb300"; g.fillText("▼", p.x, p.y - 30 + bob);
                tx(QG.label, p.x, p.y - 68 + bob, 15, "#fff", "rgba(0,0,0,.65)");
            } else {
                const c = project(me.x, me.y, 1) || { x: W / 2, y: H / 2 };
                const gx = p ? p.x : (c.x + (QG.x >= me.x ? 320 : -320));
                const gy = p ? p.y : (c.y + 320);
                const ang = Math.atan2(gy - c.y, gx - c.x);
                const ex = Math.max(46, Math.min(W - 46, gx)), ey = Math.max(100, Math.min(H - 46, gy));
                g.save(); g.translate(ex, ey); g.rotate(ang);
                g.fillStyle = "#ff9800"; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill();
                g.fillStyle = "#fff"; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.closePath(); g.fill();
                g.restore();
            }
        }
        if (ftime > 0) tx("⏱ " + Math.ceil(ftime) + "s  🌸 còn " + flowers.length, W / 2, 90, 20, "#fff", "rgba(0,0,0,.6)");
        const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .75);
        v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(40,30,80,.16)");
        g.fillStyle = v; g.fillRect(0, 0, W, H);
        if (fade > 0) { g.fillStyle = "rgba(0,0,0," + fade + ")"; g.fillRect(0, 0, W, H); }
    }

    enter();
    if (DEBUG3D) window.__w3 = {
        scene, camera, props, marks, kids, renderer,
        get player() { return player; }, get yaw() { return yaw; }, get pit() { return pit; },
        get dist() { return dist; }, get world() { return [WW, WH]; }, xOf, zOf,
    };
    return { yaw: () => yaw, frame, overlay, enter, get ok() { return true; } };
}
