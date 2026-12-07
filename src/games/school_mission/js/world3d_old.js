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
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 200);
    scene.add(new THREE.HemisphereLight(0xeaf6ff, 0xffe3b3, 1.05));
    const sun = new THREE.DirectionalLight(0xffe9c4, .55);
    sun.position.set(-12, 22, 14);
    scene.add(sun);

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
    const matOf = (hex) => matCache[hex] || (matCache[hex] = new THREE.MeshLambertMaterial({ color: hex }));
    const hexOf = (css) => parseInt(String(css || "").replace("#", ""), 16) || 0xff9f43;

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
    function ground(paint) {
        const S = 768;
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
        const n = trees.length || 1;
        const trunk = new THREE.InstancedMesh(cylG, matOf(0x9c6b40), n);
        const leafA = new THREE.InstancedMesh(sphG, matOf(0x5cc46e), n);
        const leafB = new THREE.InstancedMesh(sphG, matOf(0x86da7f), n);
        const m = new THREE.Matrix4();
        trees.forEach((t, i) => {
            const x = xOf(t[0]), z = zOf(t[1]), s = t[2];
            m.makeScale(.17 * s, 1.25 * s, .17 * s).setPosition(x, .62 * s, z); trunk.setMatrixAt(i, m);
            m.makeScale(1.15 * s, 1 * s, 1.15 * s).setPosition(x, 1.8 * s, z); leafA.setMatrixAt(i, m);
            m.makeScale(.7 * s, .62 * s, .7 * s).setPosition(x - .18 * s, 2.45 * s, z); leafB.setMatrixAt(i, m);
        });
        trunk.instanceMatrix.needsUpdate = true;
        leafA.instanceMatrix.needsUpdate = true;
        leafB.instanceMatrix.needsUpdate = true;
        props.add(trunk, leafA, leafB);
    }

    /* ══════ SÂN TRƯỜNG ══════ */
    function buildOut() {
        scene.background = new THREE.Color(0xa9ddff);
        scene.fog = new THREE.Fog(0xa9ddff, 40, 170);

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#a5e58c"); gr.addColorStop(1, "#7cc964");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            tufts.forEach(([x, y, r]) => {
                cx.fillStyle = r > .5 ? "#79c468" : "#b4eda0";
                cx.fillRect(uX(x, S), uY(y, S), 3, 7);
            });
            // hồ nước (vẽ vào nền: 2D cũng không chặn đi lên hồ)
            cx.fillStyle = "#e3d3ab";
            cx.beginPath(); cx.ellipse(uX(520, S), uY(560, S), 190 / WW * S, 110 / WH * S, 0, 0, 7); cx.fill();
            cx.fillStyle = "#82d2f7";
            cx.beginPath(); cx.ellipse(uX(520, S), uY(560, S), 172 / WW * S, 95 / WH * S, 0, 0, 7); cx.fill();
            // đường ngang + đường dọc (sân mới 3200 x 2000)
            wrect(cx, 0, 934, WW, 152, "#d9c9a6", S);
            wrect(cx, 0, 940, WW, 140, "#f0e5c8", S);
            wrect(cx, 1514, 0, 152, WH, "#d9c9a6", S);
            wrect(cx, 1520, 0, 140, WH, "#f0e5c8", S);
            for (let x = 0; x < WW; x += 80) wrect(cx, x, 1000, 40, 8, "rgba(255,255,255,.85)", S);
            // sân gạch trước cổng trường
            wrect(cx, 1400, 430, 400, 120, "#e8d9b6", S);
            wrect(cx, 1520, 550, 140, 384, "#d6ba8d", S);
            flw.forEach(f => {
                cx.fillStyle = f[2];
                cx.beginPath(); cx.arc(uX(f[0], S), uY(f[1], S), 3.4, 0, 7); cx.fill();
            });
        });

        // Dãy nhà trường: 2 khối ngang + tháp giữa
        const hi = 6.2, dTop = 120, dBot = 430;
        const deep = (dBot - dTop) / W3PX;
        const zc = zOf((dTop + dBot) / 2), zS = zOf(dBot);
        const wing = (x0, x1) => {
            const w = (x1 - x0) / W3PX, x = xOf((x0 + x1) / 2);
            cube(w, hi, deep, 0xf7e6c2, x, hi / 2, zc);
            cube(w + .5, .5, deep + .5, 0xe0655f, x, hi + .25, zc);
            for (let i = 0; i < Math.max(1, Math.floor(w / 1.7)); i++) {
                const wx = x - w / 2 + 1 + i * 1.7;
                cube(1, 1.1, .12, 0xa8dff8, wx, 2.1, zS + .07);
                cube(1, 1.1, .12, 0xa8dff8, wx, 4.2, zS + .07);
            }
        };
        wing(1120, 1500); wing(1700, 2080);

        const tw = (1700 - 1500) / W3PX, tx = xOf(1600);
        cube(tw, 9.4, deep, 0xda785c, tx, 4.7, zc);
        const towerRoof = new THREE.Mesh(coneG, matOf(0x8a5a3b));
        towerRoof.rotation.y = Math.PI / 4;
        const rad = Math.hypot(tw, deep) / 1.25;
        towerRoof.scale.set(rad, 2.6, rad); towerRoof.position.set(tx, 10.7, zc); props.add(towerRoof);
        ball(.8, 0xffffff, tx, 7.4, zS - .1);
        // kim đồng hồ trên tháp (10:10 cho vui mắt) + tâm đồng hồ — mặt cầu
        // lồi ra tới zS+.7 nên kim phải nằm ngay trước mặt đó mới thấy được
        const handH = cube(.09, .48, .05, 0x2c3e66, tx - .13, 7.53, zS + .7);
        handH.rotation.z = -.9;
        const handM = cube(.07, .62, .05, 0x2c3e66, tx + .16, 7.56, zS + .7);
        handM.rotation.z = .95;
        ball(.09, 0x2c3e66, tx, 7.4, zS + .72);
        cube(1.5, .35, .2, 0x2c3e66, tx, 5.6, zS - .05);
        const banner = sign("TRƯỜNG TIỂU HỌC VUI VẺ", "#ffd23f", 46, 512, 112, 1.5);
        banner.position.set(tx, 5.6, zS + .3); banner.userData.y = 5.6; marks.add(banner);
        cube(3.2, .3, 1, 0xcfcfd6, tx, .15, zS + .5);          // bậc thềm
        // Cột cờ trung tâm sân
        const m = new THREE.Mesh(cylG, matOf(0xdddddd));
        m.scale.set(.08, 5.5, .08); m.position.set(xOf(1600), 2.75, zOf(800)); props.add(m);
        cube(2.0, 1.3, .06, 0xe74c3c, xOf(1600) + 1.0, 4.8, zOf(800));

        buildTrees();

        // Đài phun nước lớn bên phải sân
        const basin = new THREE.Mesh(cylG, matOf(0x74b9e8));
        basin.scale.set(1.8, .6, 1.8); basin.position.set(xOf(2780), .3, zOf(760)); props.add(basin);
        const jet = new THREE.Mesh(cylG, matOf(0x8fdcff));
        jet.scale.set(.35, 1.7, .35); jet.position.set(xOf(2780), 1.25, zOf(760)); props.add(jet);

        // Ghế đá + đèn sân
        [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {
            cube(1.5, .16, .45, 0xc7d6e2, xOf(bx), .5, zOf(by));
            cube(.18, .45, .18, 0x8fa8bc, xOf(bx) - .6, .22, zOf(by));
            cube(.18, .45, .18, 0x8fa8bc, xOf(bx) + .6, .22, zOf(by));
        });
        [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {
            const post = new THREE.Mesh(cylG, matOf(0x8fa8bc));
            post.scale.set(.07, 3, .07); post.position.set(xOf(lx), 1.5, zOf(ly)); props.add(post);
            ball(.16, 0xfff176, xOf(lx), 3.05, zOf(ly));
        });

        // Nhà / sân trong sân trường (P trong js/config.js)
        P.forEach((p) => {
            const lock = p.lv && S.lv < p.lv;
            const cx0 = xOf(p.x + p.w / 2);
            if (p.b) {
                const w = p.w / W3PX, bodyTop = p.y + 55, bodyH = p.h - 65;
                const d = bodyH / W3PX, zc2 = zOf(bodyTop + bodyH / 2);
                cube(w, bodyH / W3PX, d, hexOf(p.c), cx0, bodyH / W3PX / 2, zc2);
                const roof = new THREE.Mesh(coneG, matOf(hexOf(p.r || p.c)));
                roof.rotation.y = Math.PI / 4;
                const hr = Math.hypot(w, d) / 1.3;
                roof.scale.set(hr, 1.7, hr); roof.position.set(cx0, bodyH / W3PX + .8, zc2);
                props.add(roof);
                cube(1.1, 2, .18, 0x7a4a2a, cx0, 1, zOf(p.y + p.h - 12));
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
        });

        // khối tường lớp học phía bắc (2D cấm đi vào y < 195)
        cube(WW / W3PX, hi, yWall / W3PX, 0xf3d9b8, 0, hi / 2, zOf(yWall / 2));
        cube(.3, hi, (WH - yWall) / W3PX, 0xe7d3ac, xOf(WW - 6), hi / 2, zOf((WH + yWall) / 2));
        // lan can thấp phía nam để máy quay không bị che
        cube(WW / W3PX, .85, .12, 0xcfe0f5, 0, .42, zOf(WH - 8));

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

        // cầu thang bộ cuối hành lang (vùng 1560..1700 của ZN())
        const sx = xOf(1630), sz = zOf(300);
        for (let i = 0; i < 9; i++)
            cube(3, .26, .6, i % 2 ? 0xd9c49a : 0xe8d5ae, sx, .13 + i * .26, sz + 2 - i * .55);
        cube(3.2, 2.6, .3, 0xb99a6b, sx, 1.3, sz + 2.6);

        // cửa ra sân phía tây
        cube(.3, 2.6, 3, 0x9fd8ff, xOf(12), 1.3, zOf(300));
    }

    /* ══════ LỚP HỌC ══════ */
    function buildRoom(r) {
        const info = RM[r];
        scene.background = new THREE.Color(hexOf(info.f));
        scene.fog = null;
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
        if (z.id.slice(0, 2) === "d_") return "🚪 " + RM[z.id.slice(2)].n;
        if (z.id === "teach") return rk === "lib" ? "📖 Đứng đây để đọc truyện" : "📚 Đứng đây để học";
        const p = P.find(x => x.id === z.id);
        return p ? (p.lv && S.lv < p.lv ? "🔒 Mở ở cấp " + p.lv : p.n) : "⭐ " + z.id;
    }
    function buildMarks() {
        ZN().forEach((z) => {
            const s = sign(zoneText(z), "#fff3c4", 36, 512, 92, .8);
            s.position.set(xOf(z.x + z.w / 2), 1.5, zOf(z.y + z.h / 2));
            s.userData.y = 1.5;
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
        const root = new THREE.Group();
        const body = new THREE.Group(); body.position.y = .62; root.add(body);
        const kid = { root, body, face: 0 };
        kid.legL = limb(0x3b4a7a, .17, .5, .19, -.11, .62, 0, root);
        kid.legR = limb(0x3b4a7a, .17, .5, .19, .11, .62, 0, root);
        cube(.2, .1, .3, 0xffffff, 0, -.5, -.05, kid.legL);
        cube(.2, .1, .3, 0xffffff, 0, -.5, -.05, kid.legR);
        cube(.54, .5, .34, cssHex, 0, .22, 0, body);
        kid.armL = limb(cssHex, .14, .42, .15, -.34, .44, 0, body);
        kid.armR = limb(cssHex, .14, .42, .15, .34, .44, 0, body);
        ball(.08, 0xffe0bd, 0, -.44, 0, kid.armL);
        ball(.08, 0xffe0bd, 0, -.44, 0, kid.armR);
        const head = new THREE.Group(); head.position.y = .7; body.add(head);
        ball(.22, 0xffe0bd, 0, 0, 0, head);
        ball(.23, 0x4a3426, 0, .09, .02, head);
        ball(.035, 0x222244, -.075, .01, -.2, head);
        ball(.035, 0x222244, .075, .01, -.2, head);
        if (hat) { const e = emojiSprite(hat, .5); e.position.set(0, .4, -.02); head.add(e); }
        if (name) {
            const n = sign(name, "#ffffff", 46, 512, 96, .44);
            n.position.set(0, 1.92, 0); root.add(n);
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

        const kid = { root, body, face: 0, isStar: true, baseY: .82, legL, legR, armL, armR };
        if (name) {
            const n = sign(name, "#ffffff", 46, 512, 96, .44);
            n.position.set(0, 1.88, 0); root.add(n);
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
        g2.position.set(x, .42, 0); root.add(g2);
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
        kid.body.position.y = .62 + Math.abs(Math.cos(t)) * .04 * a;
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
    let yaw = 0, yawT = 0, pit = .34, dist = 4.3, drag = 0, dragId = null, dragX = 0, settled = false;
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
        // Màn hình rộng: lệch cả camera lẫn điểm nhìn sang trái một chút để
        // nhân vật + nhãn tên nằm lệch về phía phải, không bị bảng Nhiệm vụ
        // ở góc trái che (hướng nhìn và khoảng cách sau lưng giữ nguyên).
        const off = (typeof W !== "undefined" && W >= 1000) ? .45 : 0;
        const ox = -off * Math.cos(yaw), oz = off * Math.sin(yaw);
        camTarget.set(px + ox, 1.25, pz + oz);
        const cp = Math.cos(pit) * dist;
        camWant.set(px + ox + Math.sin(yaw) * cp, 1.25 + Math.sin(pit) * dist, pz + oz + Math.cos(yaw) * cp);
        if (!settled) { camera.position.copy(camWant); settled = true; }
        else camera.position.lerp(camWant, Math.min(1, dt * 8));
        camera.lookAt(camTarget);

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
