// ===== WORLD3D: thế giới 2.5D phẳng + camera sau vai (three.js r128) =====
/* Logic game vẫn chạy trên hệ toạ độ 2D cũ, chỉ thay lớp vẽ:
 *     X3 = (x2 - WW/2) / W3PX,  Z3 = (y2 - WH/2) / W3PX
 * nên blocked(), ZN(), thời khoá biểu, quiz, nhiệm vụ… không phải sửa.
 *
 * 2.5D: OrthographicCamera + auto-fit cho từng cảnh → thấy trọn phòng,
 * hành lang, nhà ăn mà không bị "bóp" như perspective cũ. */

var W3 = null;
const W3PX = 45;
const DEBUG3D = typeof location !== "undefined" && /debug/.test(location.search || "");

function startW3() {
    if (!window.THREE) return null;
    const stage = $("gl");
    if (!stage) return null;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (e) {
        return null;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400);
    let orthoH = 8.5;

    /* Ánh sáng phẳng, tương phản thấp — tranh minh hoạ pastel. */
    scene.add(new THREE.HemisphereLight(0xf8fbff, 0xffe8c8, .75));
    const sun = new THREE.DirectionalLight(0xfff4d9, .28);
    sun.position.set(-10, 20, 10);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xd6ecff, .14);
    rim.position.set(14, 8, -16);
    scene.add(rim);

    const props = new THREE.Group(); scene.add(props);
    const marks = new THREE.Group(); scene.add(marks);
    const kids = new THREE.Group(); scene.add(kids);
    const flowerG = new THREE.Group(); scene.add(flowerG);

    const boxG = new THREE.BoxGeometry(1, 1, 1);
    const sphG = new THREE.SphereGeometry(1, 12, 8);
    const cylG = new THREE.CylinderGeometry(1, 1, 1, 10);
    const coneG = new THREE.ConeGeometry(1, 1, 4);
    const shared = [boxG, sphG, cylG, coneG];
    const matCache = {};
    const matOf = (hex) => matCache[hex] || (matCache[hex] = new THREE.MeshToonMaterial({ color: hex }));
    const hexOf = (css) => parseInt(String(css || "").replace("#", ""), 16) || 0xff9f43;
    const traffic = [];

    let WW = D.out[0], WH = D.out[1];
    const xOf = (x) => (x - WW / 2) / W3PX;
    const zOf = (y) => (y - WH / 2) / W3PX;
    const uX = (x, S) => (x / WW) * S;
    const uY = (y, S) => (1 - y / WH) * S;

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
            cx.shadowColor = "rgba(0,0,0,.35)";
            cx.shadowBlur = 10; cx.shadowOffsetY = 3;
            rrect(cx, (W2 - bw) / 2, (H2 - bh) / 2, bw, bh, bh / 2);
            cx.fillStyle = "rgba(30,44,74,.9)"; cx.fill();
            cx.shadowColor = "transparent"; cx.shadowBlur = 0; cx.shadowOffsetY = 0;
            cx.lineWidth = 3.5; cx.strokeStyle = "rgba(255,255,255,.7)"; cx.stroke();
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillStyle = "#ffffff"; cx.fillText(text, W2 / 2, H2 / 2 + 1);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(.30 * (W2 / H2), .30, 1);
        return sp;
    }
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
            cx.shadowColor = "rgba(0,0,0,.3)"; cx.shadowBlur = 6; cx.shadowOffsetY = 2;
            cx.lineWidth = Math.max(4, Math.round(fs / 6.5)); cx.strokeStyle = "rgba(20,30,60,.65)";
            cx.strokeText(text, w / 2, h / 2);
            cx.shadowColor = "transparent"; cx.shadowBlur = 0; cx.shadowOffsetY = 0;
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
    function ground(paint, S) {
        S = S || 1024;
        const t = tex(S, S, (cx) => paint(cx, S));
        const pg = new THREE.PlaneGeometry(WW / W3PX, WH / W3PX);
        const m = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: t }));
        m.rotation.x = -Math.PI / 2;
        props.add(m);
        return m;
    }
    function wrect(cx, x, y, w, h, hex, S) {
        cx.fillStyle = hex;
        cx.fillRect(uX(x, S), uY(y + h, S), w / WW * S, h / WH * S);
    }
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
        addSet(greens, 0x7ed687, 0xabe89f);
        addSet(pinks, 0xffbdd6, 0xffdcea);
    }

    /* ══════ BẦU TRỜI 2D ══════ */
    function buildSky() {
        const skyTex = tex(1024, 1024, (cx, w, h) => {
            const gr = cx.createLinearGradient(0, 0, 0, h);
            gr.addColorStop(0, "#7dcbee");
            gr.addColorStop(.45, "#b3e2ff");
            gr.addColorStop(.75, "#dbf1ff");
            gr.addColorStop(1, "#f0faff");
            cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
            const puff = (x, y, s, alpha) => {
                cx.fillStyle = "rgba(255,255,255," + alpha + ")";
                [[0, 0, 1], [.7, .1, .85], [-.7, .12, .8], [.3, -.35, .7], [-.35, -.3, .75]]
                    .forEach(([ox, oy, r]) => {
                        cx.beginPath();
                        cx.arc(x + ox * s, y + oy * s, s * r * .5, 0, 7);
                        cx.fill();
                    });
            };
            puff(180, 210, 110, .78);
            puff(820, 170, 130, .72);
            puff(520, 300, 90, .55);
            const sunR = cx.createRadialGradient(870, 120, 5, 870, 120, 160);
            sunR.addColorStop(0, "rgba(255,251,220,.85)");
            sunR.addColorStop(.5, "rgba(255,243,190,.35)");
            sunR.addColorStop(1, "rgba(255,239,170,0)");
            cx.fillStyle = sunR; cx.fillRect(0, 0, w, h);
        });
        scene.background = skyTex;
    }

    /* ══════ THÀNH PHỐ ══════ */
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
        const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), matOf(0x8bcf72));
        outer.rotation.x = -Math.PI / 2; outer.position.y = -.07; props.add(outer);

        const slab = (w, d, x, z, hex, y) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matOf(hex));
            m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); props.add(m);
        };
        const roadX = (z) => { slab(262, 16, 0, z, 0xdfe6ee, -.045); slab(252, 10, 0, z, 0x7d8793, -.028); };
        const roadZ = (x) => { slab(16, 262, x, 0, 0xdfe6ee, -.045); slab(10, 252, x, 0, 0x7d8793, -.028); };
        roadX(-34); roadX(40); roadZ(-50); roadZ(50);

        for (let x = -118; x <= 118; x += 14) {
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, -34);
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, 40);
        }
        for (let z = -118; z <= 118; z += 14) {
            cube(.26, .02, 4.6, 0xf7f3e2, -50, -.012, z);
            cube(.26, .02, 4.6, 0xf7f3e2, 50, -.012, z);
        }

        const cityTex = tex(256, 512, (cx, w, h) => {
            cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, w, h);
            for (let r = 0; r < 12; r++) {
                for (let c = 0; c < 6; c++) {
                    cx.fillStyle = (r * 7 + c) % 13 === 0 ? "#c4e5f7" : "#e6f0f6";
                    cx.fillRect(12 + c * 40, 14 + r * 40, 26, 22);
                    cx.fillStyle = "rgba(255,255,255,.75)";
                    cx.fillRect(14 + c * 40, 16 + r * 40, 9, 6);
                }
                cx.fillStyle = "rgba(200,216,228,.18)";
                cx.fillRect(0, 39 + r * 40, w, 3);
            }
        });
        const tints = [0xffeedd, 0xe3efff, 0xe5f5dd, 0xffe8ee, 0xefe6ff, 0xfff6d6];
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

        plan.forEach((b, i) => {
            if (i % 4) return;
            cube(b.w * .26, 1.1, b.d * .26, 0xe9eef5, b.x - b.w * .18, b.h + .55, b.z + b.d * .12, props);
            const ant = new THREE.Mesh(cylG, matOf(0xc7d2de));
            ant.scale.set(.06, 2.4, .06); ant.position.set(b.x + b.w * .24, b.h + 1.2, b.z - b.d * .18); props.add(ant);
        });

        const bgTree = (x, z, s, pink) => {
            const t = new THREE.Mesh(cylG, matOf(0xa97b52));
            t.scale.set(.14 * s, 1.3 * s, .14 * s); t.position.set(x, .65 * s, z); props.add(t);
            const a = new THREE.Mesh(sphG, matOf(pink ? 0xffbdd6 : 0x8ad990));
            a.scale.set(.95 * s, .82 * s, .95 * s); a.position.set(x, 1.72 * s, z); props.add(a);
            const b2 = new THREE.Mesh(sphG, matOf(pink ? 0xffd9e7 : 0xb2ebb0));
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

        const carDropL = makeCar(0xff8a65, false);
        carDropL.position.set(-5.6, 0, -9.9); props.add(carDropL);
        const carDropR = makeCar(0x64b5f6, false);
        carDropR.position.set(5.6, 0, -9.9); props.add(carDropR);

        const hw2 = WW / W3PX / 2, hd2 = WH / W3PX / 2;
        cube(WW / W3PX, .85, .55, 0x7ecb74, 0, .42, hd2 - .3, props);
        cube(.55, .85, WH / W3PX, 0x7ecb74, -hw2 + .3, .42, 0, props);
        cube(.55, .85, WH / W3PX, 0x7ecb74, hw2 - .3, .42, 0, props);
    }

    /* ══════ SÂN TRƯỜNG ══════ */
    function buildOut() {
        scene.fog = new THREE.Fog(0xe6f5ff, 90, 260);
        buildSky();
        buildCity();

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#b8eca0"); gr.addColorStop(.55, "#9ada81"); gr.addColorStop(1, "#82cc70");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.globalAlpha = .4;
            [[280, 340, 150], [980, 1520, 190], [2380, 360, 170], [2960, 1240, 160], [2050, 1650, 190], [600, 1750, 150]].forEach(([x, y, r]) => {
                cx.fillStyle = "#d2f2b4";
                cx.beginPath(); cx.arc(uX(x, S), uY(y, S), r / WW * S, 0, 7); cx.fill();
            });
            cx.globalAlpha = 1;

            tufts.forEach(([x, y, r]) => {
                cx.fillStyle = r > .5 ? "#94d97c" : "#cff2b1";
                cx.beginPath();
                cx.moveTo(uX(x, S), uY(y, S));
                cx.lineTo(uX(x - 3, S), uY(y - 9, S));
                cx.lineTo(uX(x + 1, S), uY(y - 4, S));
                cx.lineTo(uX(x + 4, S), uY(y - 10, S));
                cx.lineTo(uX(x + 5, S), uY(y, S));
                cx.closePath(); cx.fill();
            });

            const px = 520, py = 560;
            cx.fillStyle = "#e6d7ae";
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 190 / WW * S, 110 / WH * S, 0, 0, 7); cx.fill();
            const wg = cx.createRadialGradient(uX(px, S), uY(py, S), 4, uX(px, S), uY(py, S), 175 / WW * S);
            wg.addColorStop(0, "#b4efff"); wg.addColorStop(1, "#6ecaf2");
            cx.fillStyle = wg;
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 172 / WW * S, 95 / WH * S, 0, 0, 7); cx.fill();
            cx.fillStyle = "rgba(255,255,255,.5)";
            cx.beginPath(); cx.ellipse(uX(px - 60, S), uY(py - 20, S), 46 / WW * S, 12 / WH * S, 0, 0, 7); cx.fill();
            [[-90, 18], [40, 40], [90, -14], [-30, -40]].forEach(([dx, dy]) => {
                cx.fillStyle = "#98e594";
                cx.beginPath(); cx.arc(uX(px + dx, S), uY(py + dy, S), 11 / WW * S, 0, 7); cx.fill();
            });

            const path = (x, y, w, h) => {
                wrect(cx, x - 7, y - 7, w + 14, h + 14, "#d6bb8a", S);
                wrect(cx, x, y, w, h, "#f3e2bb", S);
            };
            path(0, 936, WW, 148);
            path(1516, 0, 148, WH);
            for (let x = 16; x < WW; x += 96) wrect(cx, x, 962, 44, 6, "rgba(255,255,255,.7)", S);
            wrect(cx, 0, 936, WW, 4, "rgba(255,255,255,.65)", S);
            wrect(cx, 0, 1080, WW, 4, "rgba(255,255,255,.65)", S);

            [[1450, 610], [1750, 610]].forEach(([bx, by]) => {
                wrect(cx, bx - 28, by, 56, 300, "rgba(255,225,238,.9)", S);
                wrect(cx, bx - 22, by + 6, 44, 288, "#b1e696", S);
                for (let k = 0; k < 9; k++) {
                    cx.fillStyle = ["#ffd23f", "#ff9fbf", "#ffffff", "#bda0ff"][k % 4];
                    cx.beginPath();
                    cx.arc(uX(bx - 10 + (k % 3) * 10, S), uY(by + 24 + k * 30, S), 4.5 / WW * S + 1, 0, 7);
                    cx.fill();
                }
            });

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

            wrect(cx, 1150, 490, 900, 120, "#ded7c7", S);
            wrect(cx, 1150, 490, 900, 5, "rgba(255,255,255,.6)", S);
            wrect(cx, 1150, 605, 900, 5, "rgba(255,255,255,.6)", S);

            flw.forEach(f => {
                cx.fillStyle = f[2];
                cx.beginPath(); cx.arc(uX(f[0], S), uY(f[1], S), 2.1, 0, 7); cx.fill();
            });
        }, 2048);

        const hi = 5.2, dTop = 120, dBot = 430;
        const deep = (dBot - dTop) / W3PX;
        const zc = zOf((dTop + dBot) / 2), zS = zOf(dBot);
        const CREAM = 0xfff0d4, TRIM = 0xfffdf5, GLASS = 0xb8e5ff, ROOF = 0xffa892;

        const wing = (x0, x1) => {
            const w = (x1 - x0) / W3PX, x = xOf((x0 + x1) / 2);
            cube(w, hi, deep, CREAM, x, hi / 2, zc);
            cube(w + .08, .55, deep + .08, 0xf3d9ae, x, .28, zc);
            cube(w + .7, .42, deep + .7, TRIM, x, hi + .21, zc);
            cube(w + .92, .3, deep + .92, ROOF, x, hi + .57, zc);
            cube(w + .12, .16, deep + .12, 0xffe0b4, x, 2.7, zc);
            const cols = Math.max(2, Math.floor(w / 1.55)), gap = w / cols;
            for (let i = 0; i < cols; i++) {
                const wx = x - w / 2 + gap * (i + .5);
                [1.45, 3.55].forEach((wy) => {
                    cube(1.02, 1.12, .12, TRIM, wx, wy, zS + .04);
                    cube(.8, .9, .07, GLASS, wx, wy, zS + .11);
                    cube(.3, .1, .03, 0xffffff, wx - .16, wy + .27, zS + .15);
                });
                cube(1.04, .18, .26, 0xffb6a4, wx, 1.0, zS + .16);
                cube(.9, .1, .18, 0x96dc82, wx, 1.11, zS + .16);
            }
        };
        wing(1120, 1500); wing(1700, 2080);
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(1112), (hi + .9) / 2, zc);
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(2088), (hi + .9) / 2, zc);

        const tw = (1700 - 1500) / W3PX, tx = xOf(1600);
        cube(tw + .32, 5.9, deep + .16, 0xffb8a4, tx, 2.95, zc);
        cube(tw + .5, .26, deep + .34, TRIM, tx, 6.04, zc);
        cube(tw + .7, .3, deep + .5, ROOF, tx, 6.24, zc);
        const towerRoof = new THREE.Mesh(coneG, matOf(0xff9d88));
        towerRoof.rotation.y = Math.PI / 4;
        const rad = Math.hypot(tw + .7, deep + .5) / 1.28;
        towerRoof.scale.set(rad, 1.5, rad);
        towerRoof.position.set(tx, 7.0, zc); props.add(towerRoof);
        ball(.16, 0xffd23f, tx, 7.8, zc);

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

        cube(5.2, .8, .18, 0xfff7df, tx, 3.85, zS + .2);
        cube(5.4, .1, .22, 0xffd9c2, tx, 4.29, zS + .21);
        const banner = sign("TRƯỜNG TIỂU HỌC VUI VẺ", "#ff9a3c", 62, 640, 112, .86);
        banner.position.set(tx, 3.86, zS + .32); banner.userData.y = 3.86; marks.add(banner);

        cube(3.0, 3.0, .16, TRIM, tx, 1.5, zS + .08);
        cube(2.56, 2.72, .1, 0x9fd8f8, tx, 1.36, zS + .16);
        cube(.1, 2.72, .14, 0xffffff, tx, 1.36, zS + .18);
        ball(.07, 0xffd23f, tx - .28, 1.25, zS + .24);
        ball(.07, 0xffd23f, tx + .28, 1.25, zS + .24);
        cube(4.6, .18, .5, 0xfdf2d9, tx, .09, zS + 2.0);
        cube(4.1, .36, .5, 0xf8e9ca, tx, .18, zS + 1.55);
        cube(3.6, .54, .5, 0xf1dfbd, tx, .27, zS + 1.1);

        const gz = zOf(505), gxL = xOf(1508), gxR = xOf(1692);
        [gxL, gxR].forEach((px) => {
            cube(.42, 3.2, .42, 0xfff6e4, px, 1.6, gz);
            cube(.62, .28, .62, 0xffc5ae, px, 3.2, gz);
            ball(.2, 0xffe066, px, 3.5, gz);
        });
        cube(4.7, .4, .44, 0xffdcc6, xOf(1600), 3.0, gz);
        cube(4.2, .82, .2, 0xfff8e2, xOf(1600), 3.55, gz + .02);
        for (let i = 0; i < 9; i++) {
            const f = cube(.26, .34, .06, [0xff9fbf, 0xffd23f, 0x82ccf5, 0xa3e585, 0xcdaaff][i % 5],
                xOf(1600) - 1.85 + i * .46, 2.62, gz + .06);
            f.rotation.z = Math.PI / 4;
        }
        const glow = new THREE.Mesh(
            new THREE.CircleGeometry(1.55, 28),
            new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .38, depthWrite: false })
        );
        glow.rotation.x = -Math.PI / 2; glow.position.set(xOf(1600), .03, zOf(520));
        props.add(glow);
        [[1385, 500], [1815, 500]].forEach(([hx, hy]) =>
            cube(1.1, .78, 3.6, 0x90dd85, xOf(hx), .39, zOf(hy)));

        const fx = xOf(1930), fz = zOf(800);
        const pole = new THREE.Mesh(cylG, matOf(0xe8eef7));
        pole.scale.set(.07, 5.6, .07); pole.position.set(fx, 2.8, fz); props.add(pole);
        cube(1.9, 1.2, .05, 0xef5350, fx + .95, 4.75, fz);
        const flagStar = emojiSprite("⭐", .5);
        flagStar.position.set(fx + .95, 4.78, fz + .06); props.add(flagStar);
        ball(.12, 0xffd23f, fx, 5.66, fz);

        buildTrees();

        const fwx = xOf(2780), fwz = zOf(760);
        const basin = new THREE.Mesh(cylG, matOf(0x9bcdec));
        basin.scale.set(1.9, .5, 1.9); basin.position.set(fwx, .25, fwz); props.add(basin);
        const water = new THREE.Mesh(cylG, matOf(0xa0e5ff));
        water.scale.set(1.58, .4, 1.58); water.position.set(fwx, .44, fwz); props.add(water);
        const mid = new THREE.Mesh(cylG, matOf(0xc6deef));
        mid.scale.set(.5, .9, .5); mid.position.set(fwx, .9, fwz); props.add(mid);
        ball(.2, 0xffffff, fwx, 1.62, fwz);

        [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {
            cube(1.6, .16, .5, 0xe8eef7, xOf(bx), .5, zOf(by));
            cube(.18, .45, .18, 0xa8cbd9, xOf(bx) - .62, .22, zOf(by));
            cube(.18, .45, .18, 0xa8cbd9, xOf(bx) + .62, .22, zOf(by));
        });
        [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {
            const post = new THREE.Mesh(cylG, matOf(0xc2cfe2));
            post.scale.set(.07, 3, .07); post.position.set(xOf(lx), 1.5, zOf(ly)); props.add(post);
            ball(.17, 0xfff1a8, xOf(lx), 3.05, zOf(ly));
        });

        P.forEach((p) => {
            const lock = p.lv && S.lv < p.lv;
            const cx0 = xOf(p.x + p.w / 2);
            if (p.b) {
                const w = p.w / W3PX, bodyTop = p.y + 55, bodyH = p.h - 65;
                const d = bodyH / W3PX, zc2 = zOf(bodyTop + bodyH / 2);
                cube(w, bodyH / W3PX, d, hexOf(p.c), cx0, bodyH / W3PX / 2, zc2);
                cube(w + .18, .22, d + .18, 0xfffdf5, cx0, bodyH / W3PX - .35, zc2);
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

        cube(WW / W3PX, hi, wallY / W3PX, 0xf7e3c0, 0, hi / 2, zOf(wallY / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(66), hi / 2, zOf((WH + wallY) / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(WW - 66), hi / 2, zOf((WH + wallY) / 2));

        [150, 1250].forEach((wx) => {
            const w = 150 / W3PX, x = xOf(wx);
            cube(w + .2, 2.1, .2, 0xffffff, x, 2.1, zOf(wallY) - .02);
            cube(w, 1.7, .3, 0x9fd8ff, x, 2.1, zOf(wallY) - .12);
        });

        const menu = sign("🍔 NHÀ ĂN VUI VẺ 🍜", "#ffd23f", 42, 512, 104, 1.1);
        menu.position.set(xOf(700), 2.9, zOf(wallY) - .2); menu.userData.y = 2.9; marks.add(menu);

        cube(760 / W3PX, .95, 70 / W3PX, 0xd98b4a, xOf(700), .48, zOf(235));
        cube(740 / W3PX, .1, 78 / W3PX, 0xfff4d6, xOf(700), 1.0, zOf(235));
        ["🍱", "🍜", "🥪", "🍎", "🥛", "🍰"].forEach((e, i) => {
            const s = emojiSprite(e, .62);
            s.position.set(xOf(400 + i * 120), 1.22, zOf(235)); props.add(s);
        });

        cube(1.9, 2.3, .7, 0xe3f2fd, xOf(155), 1.15, zOf(300));
        cube(2.2, 2.6, .2, 0xfffdf5, xOf(1240), 1.6, zOf(wallY) - .18);
        const menu2 = sign("THỰC ĐƠN\n🍜 🍱 🥪 🥛", "#e65100", 34, 512, 200, .85);
        menu2.position.set(xOf(1240), 1.7, zOf(wallY) - .35); menu2.userData.y = 1.7; marks.add(menu2);

        const chef = emojiSprite("👩‍🍳", 1.5);
        chef.position.set(xOf(700), 1.2, zOf(150)); props.add(chef);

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

        [[120, 520], [1290, 520], [120, 700], [1290, 700]].forEach(([px, py]) => {
            const s = emojiSprite("🪴", .85);
            s.position.set(xOf(px), .55, zOf(py)); props.add(s);
        });

        cube(220 / W3PX, 2.4, .25, 0x9fd8ff, xOf(700), 1.2, zOf(WH - 8));
        const outSign = sign("🚪 Ra sân trường", "#fff3c4", 34, 512, 92, .8);
        outSign.position.set(xOf(700), 1.8, zOf(WH - 30)); outSign.userData.y = 1.8; marks.add(outSign);
    }

    /* ══════ HÀNH LANG ══════ */
    function buildHall(level) {
        /* ═══ SẢNH THÔNG TẦNG KIỂU TRƯỜNG THẬT (Nguyên chốt 07/12 đợt 3, theo
           ảnh mẫu trường học): sảnh 3400×1100 — giữa là khoảng sân trong
           rộng, HAI DÃY PHÒNG ở cả hai phía: dãy BẮC (4 lớp KS tầng 1 + thư
           viện và Lớp 2A/1B tầng 2) và dãy NAM (Âm nhạc, Tin học, Mỹ thuật,
           Phòng Giáo viên tầng 1 + Lớp 3A/3B tầng 2); BAN CÔNG tầng 2 chạy
           dọc CẢ HAI dãy nhìn xuống sảnh; BỐN CẦU THANG ở hai đầu × hai
           dãy; CỔNG CHÍNH ở giữa mặt nam + cửa tây ra sân; vườn hoa dài
           giữa sảnh. Camera bám theo bé + kéo ngang xoay, kéo dọc nghiêng
           (trực diện tầng dưới / từ trên cao) ở frame(). ═══ */
        scene.background = new THREE.Color(0xf3e9d2);
        scene.fog = null;
        openField("#e9dfc9", "#f3e9d2");
        const yWall = 195, yWallS = WH - 195, F2 = 2.34, TOP = 5.5, BALC = 330, BALCS = WH - 330;

        // Sàn sảnh: gạch bóng màu kem + ô điểm xanh xám + dải chân tường hai phía
        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, uY(420, S), 0, uY(170, S));
            gr.addColorStop(0, "#ddd2b8"); gr.addColorStop(1, "#f4ecd9");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            for (let i = 0; i < Math.ceil(WW / 60) + 1; i++) for (let j = 0; j < Math.ceil(WH / 60) + 1; j++) {
                if ((i * 7 + j * 3) % 5 === 0) { cx.fillStyle = "rgba(140,165,210,.35)"; cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 60 / WH * S); }
                cx.fillStyle = "rgba(120,100,70,.10)";
                cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 2);
                cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 2, 60 / WH * S);
            }
            cx.fillStyle = "rgba(255,255,255,.20)"; cx.fillRect(0, uY(300, S), S, 26 / WH * S);
            wrect(cx, 0, 166, WW, 8, "#8b6b4a", S);
            wrect(cx, 0, 210, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, 236, WW, 54, "#fdf6e3", S);
            wrect(cx, 0, 290, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 316, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 290, WW, 54, "#fdf6e3", S);
            wrect(cx, 0, WH - 236, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 174, WW, 8, "#8b6b4a", S);
            wrect(cx, 1100, 600, 1200, 90, "#e6d9bd", S);
        }, 2048);

        // Khối thân trường phía sau tường bắc + phía sau tường nam + mái viền
        cube(WW / W3PX, TOP, yWall / W3PX, 0xf3e3c2, 0, TOP / 2, zOf(yWall / 2));
        cube(WW / W3PX, .2, yWall / W3PX + .8, 0xd9b98a, 0, TOP + .1, zOf(yWall / 2));
        cube(WW / W3PX, .34, .55, 0xd9b98a, 0, TOP + .3, zOf(yWall) + .1);
        // (Phía nam KHÔNG dựng khối thân trường: camera mặc định ở phía
        // nam — khối đặc cao 5.5 sẽ che hết nội thất, đúng bài học diorama
        // "phía gần để thấp/mở, phía xa mới dựng khối".)

        // ── Tường bắc TẦNG 1: các đoạn tường + cửa thật của 4 lớp (KS) ──
        const doors1 = KS.map(k => ({ x: DX[k] + 25, w: 160, hex: hexOf(RM[k].c), label: RM[k].e + " " + RM[k].n }));
        let cur = 0;
        doors1.forEach((d) => {
            const a = d.x - d.w / 2, b = d.x + d.w / 2;
            if (a > cur) cube((a - cur) / W3PX, F2, .34, 0xf8ecd2, xOf((cur + a) / 2), F2 / 2, zOf(yWall));
            const px = xOf(d.x), pz = zOf(yWall), half = d.w / W3PX / 2;
            cube(.22, F2, .42, d.hex, px - half, F2 / 2, pz);
            cube(.22, F2, .42, d.hex, px + half, F2 / 2, pz);
            cube(d.w / W3PX * .8, .12, .5, d.hex, px, .06, pz + .35);
            const s = sign(d.label, "#fff6d6", 40, 512, 110, .72);
            s.position.set(px, F2 - .42, pz + .42); props.add(s);
            cur = b;
        });
        if (cur < WW) cube((WW - cur) / W3PX, F2, .34, 0xf8ecd2, xOf((cur + WW) / 2), F2 / 2, zOf(yWall));

        // ── Ban công BẮC tầng 2: sàn + cột đỡ + lan can dọc mép nam ──
        const slabW = (3165 - 235) / W3PX, slabCx = xOf(1700);
        cube(slabW, .28, (BALC - yWall) / W3PX, 0xead9b8, slabCx, F2 - .14, zOf((yWall + BALC) / 2));
        cube(slabW, .36, .12, 0xd9b98a, slabCx, F2 - .18, zOf(BALC) + .05);
        [360, 850, 1340, 1830, 2320, 2810].forEach(x => cube(.24, F2, .24, 0xf3e3c2, xOf(x), F2 / 2, zOf(BALC) - .12));
        for (let x = 250; x <= 3150; x += 65) cube(.07, .78, .07, 0x8fb6dd, xOf(x), F2 + .39, zOf(BALC));
        cube(slabW, .09, .13, 0x6ea8d8, slabCx, F2 + .8, zOf(BALC));
        cube(slabW, .06, .09, 0x8fb6dd, slabCx, F2 + .42, zOf(BALC));

        // ── Tường bắc TẦNG 2: cửa thư viện (thật) + Lớp 2A/1B + cửa sổ ──
        cube(WW / W3PX, TOP - F2, .3, 0xf8ecd2, 0, (F2 + TOP) / 2, zOf(yWall));
        function surfaceDoor(x, hex, label) {
            const px = xOf(x), pz = zOf(yWall) + .22;
            cube(3.56, 2.5, .14, 0xffffff, px, F2 + 1.25, pz - .03);
            cube(3.3, 2.36, .16, hex, px, F2 + 1.18, pz);
            cube(.08, 2.36, .18, 0xffffff, px, F2 + 1.18, pz + .01);
            const s = sign(label, "#fff6d6", 40, 512, 110, .8);
            s.position.set(px, F2 + 2.82, pz + .12); props.add(s);
        }
        surfaceDoor(DX.lib + 25, hexOf(RM.lib.c), "📚 Thư viện");
        surfaceDoor(700, 0x74b9ff, "Lớp 2A");
        surfaceDoor(2700, 0x55b36a, "Lớp 1B");
        [250, 1200, 2200, 3100].forEach(x => {
            cube(2.2, 1.7, .14, 0xffffff, xOf(x), F2 + 1.85, zOf(yWall) + .17);
            cube(2.0, 1.5, .18, 0x9fd8ff, xOf(x), F2 + 1.85, zOf(yWall) + .18);
        });

        // ── Ban công NAM tầng 2 (gương của ban công bắc qua tâm sảnh) ──
        cube(slabW, .28, (845 - BALCS) / W3PX, 0xead9b8, slabCx, F2 - .14, zOf((BALCS + 845) / 2));
        cube(slabW, .36, .12, 0xd9b98a, slabCx, F2 - .18, zOf(BALCS) - .05);
        [360, 850, 1340, 1830, 2320, 2810].forEach(x => cube(.24, F2, .24, 0xf3e3c2, xOf(x), F2 / 2, zOf(BALCS) + .12));
        for (let x = 250; x <= 3150; x += 65) cube(.07, .78, .07, 0x8fb6dd, xOf(x), F2 + .39, zOf(BALCS));
        cube(slabW, .09, .13, 0x6ea8d8, slabCx, F2 + .8, zOf(BALCS));
        cube(slabW, .06, .09, 0x8fb6dd, slabCx, F2 + .42, zOf(BALCS));

        // ── Mép nam TẦNG 2: lan can thấp + khung cửa Lớp 3A/3B dựng trên
        // ban công + ô cửa sổ mảnh — KHÔNG tường đặc (sẽ che tầng 1 dãy
        // nam khỏi camera phía nam, xem ghi chú ở khối thân trường). ──
        cube(WW / W3PX, .4, .24, 0xf8ecd2, 0, F2 + .2, zOf(845));
        function balconyDoorS(x, hex, label) {
            const px = xOf(x), pz = zOf(838);
            cube(.2, 2.3, .26, hex, px - 1.85, F2 + 1.15, pz);
            cube(.2, 2.3, .26, hex, px + 1.85, F2 + 1.15, pz);
            cube(3.9, .22, .26, hex, px, F2 + 2.4, pz);
            cube(3.3, 2.3, .12, hex, px, F2 + 1.15, pz);
            const sd = sign(label, "#fff6d6", 40, 512, 110, .8);
            sd.position.set(px, F2 + 2.85, pz - .3); props.add(sd);
        }
        balconyDoorS(900, 0xff9f43, "Lớp 3A");
        balconyDoorS(2500, 0xa55eea, "Lớp 3B");
        [400, 1500, 2000, 3000].forEach(x => {
            cube(1.7, 1.4, .1, 0xffffff, xOf(x), F2 + 1.8, zOf(838));
            cube(1.5, 1.2, .12, 0x9fd8ff, xOf(x), F2 + 1.8, zOf(838) - .01);
        });

        // ── Băng rôn lớn treo ở mặt trước CẢ HAI ban công, giữa sảnh ──
        const bannerTex = tex(1024, 256, (cx, w, h) => {
            cx.fillStyle = "#fff8ea"; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = "#7fb2e5"; cx.lineWidth = 12;
            cx.strokeRect(14, 14, w - 28, h - 28);
            cx.fillStyle = "#ffd166"; cx.font = "44px serif"; cx.textAlign = "center";
            cx.fillText("⭐", 70, 66); cx.fillText("⭐", w - 70, 66);
            cx.fillStyle = "#2f5aa8"; cx.font = "800 84px 'Quicksand', system-ui, sans-serif";
            cx.fillText("🎓 TRƯỜNG TIỂU HỌC", w / 2, 118);
            cx.fillStyle = "#5b7fb8"; cx.font = "italic 600 46px 'Quicksand', system-ui, sans-serif";
            cx.fillText("Học tốt · Rèn luyện tốt · Vươn tới tương lai", w / 2, 196);
        });
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.35),
            new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true }));
        banner.position.set(xOf(1700), F2 + 1.3, zOf(BALC) + .2);
        props.add(banner);
        const banner2 = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.35),
            new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true }));
        banner2.position.set(xOf(1700), F2 + 1.3, zOf(BALCS) - .2);
        banner2.rotation.y = Math.PI;
        props.add(banner2);

        // ── Bảng tin đứng tự do ở phía tây sảnh ──
        const boardTex = tex(512, 288, (cx, w, h) => {
            cx.fillStyle = "#7fb2e5"; cx.fillRect(0, 0, w, h);
            cx.fillStyle = "#fdfdf5"; cx.fillRect(14, 58, w - 28, h - 72);
            cx.fillStyle = "#20507e"; cx.font = "800 40px 'Quicksand', system-ui, sans-serif";
            cx.textAlign = "center"; cx.fillText("📌 BẢNG TIN", w / 2, 44);
            const cols = ["#e17055", "#74b9ff", "#55b36a", "#f59a1e"];
            for (let i = 0; i < 4; i++) {
                const px = 30 + i * 118, py = 78 + (i % 2) * 92;
                cx.fillStyle = "#ffffff"; cx.fillRect(px, py, 100, 78);
                cx.fillStyle = cols[i]; cx.fillRect(px, py, 100, 18);
                cx.fillStyle = "rgba(40,50,70,.45)";
                for (let r2 = 0; r2 < 3; r2++) cx.fillRect(px + 10, py + 30 + r2 * 14, 80, 5);
            }
        });
        const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9),
            new THREE.MeshBasicMaterial({ map: boardTex, transparent: true }));
        board.position.set(xOf(420), 1.25, zOf(500));
        props.add(board);
        cube(.12, 1.2, .12, 0x8b6b4a, xOf(420) - 1.4, .6, zOf(500));
        cube(.12, 1.2, .12, 0x8b6b4a, xOf(420) + 1.4, .6, zOf(500));
        const boardSign = sign("📌 Bảng tin", "#fff6d6", 40, 512, 110, .66);
        boardSign.position.set(xOf(420), 2.5, zOf(500)); props.add(boardSign);

        // ── Vườn hoa dài giữa sảnh (3 bồn nối nhau) + cây + khẩu hiệu ──
        [1150, 1550, 1950].forEach((gx) => {
            const planX = xOf(gx + 175), planZ = zOf(640);
            cube(7.8, .5, 1.25, 0xe3dac6, planX, .25, planZ);
            cube(7.6, .18, 1.05, 0x77b06a, planX, .56, planZ);
        });
        [[1250, "🌷", .62, .95], [1500, "🌼", .62, .95], [1700, "🌳", 1.5, 1.5], [1900, "🌻", .62, .95], [2150, "🌷", .62, .95]].forEach(([x, e, sz, sy]) => {
            const s = emojiSprite(e, sz);
            s.position.set(xOf(x), sy, zOf(640)); props.add(s);
        });
        const motto = sign("💖 Cùng nhau học tập thật tốt!", "#fff6d6", 40, 640, 110, .8);
        motto.position.set(xOf(1700), 1.62, zOf(640) + .1);
        props.add(motto);

        // ── Ghế băng + cây xanh ở cả hai dãy, cả hai tầng ──
        [[480, 800, zOf(yWall) + .32], [2580, 2900, zOf(yWall) + .32],
         [480, 800, zOf(yWallS) - .32], [2580, 2900, zOf(yWallS) - .32]].forEach(([a, b, cz0]) => {
            const w = (b - a) / W3PX, cx0 = xOf((a + b) / 2);
            cube(w, 1.55, .5, 0x8fc7e8, cx0, .78, cz0);
            cube(w + .08, .12, .56, 0xd6ecfb, cx0, 1.6, cz0);
            for (let k = 1; k < 4; k++)
                cube(.05, 1.35, .02, 0xffffff, xOf(a + (b - a) * k / 4), .78, cz0 + (cz0 < 0 ? .26 : -.26));
        });
        [250, 900, 1700, 2500, 3250].forEach(x => {
            const s = emojiSprite("🪴", .8);
            s.position.set(xOf(x), .45, zOf(208)); props.add(s);
        });
        [250, 900, 2600, 3250].forEach(x => {
            const s = emojiSprite("🪴", .8);
            s.position.set(xOf(x), .45, zOf(892)); props.add(s);
        });
        [[600, 222], [2800, 222], [600, 878], [2800, 878]].forEach(([x, y]) => {
            const s = emojiSprite("🪴", .75);
            s.position.set(xOf(x), F2 + .5, zOf(y)); props.add(s);
        });

        // ── Tường đông (liền 2 tầng) + tường tây (chừa cửa ra sân) ──
        cube(.3, TOP, (WH - yWall) / W3PX, 0xe9d9b8, xOf(WW - 6), TOP / 2, zOf((WH + yWall) / 2));
        const wx = xOf(4);
        cube(.34, TOP, (250 - yWall) / W3PX, 0xf8ecd2, wx, TOP / 2, zOf((yWall + 250) / 2));
        cube(.34, TOP, (WH - 350) / W3PX, 0xf8ecd2, wx, TOP / 2, zOf((350 + WH) / 2));
        cube(.34, TOP - 2.4, 100 / W3PX, 0xf8ecd2, wx, (TOP + 2.4) / 2, zOf(300));
        cube(.3, 2.4, 100 / W3PX, 0x9fd8ff, wx + .04, 1.2, zOf(300));

        // ── Mặt NAM tầng 1: tường thấp kiểu diorama + 4 cửa phòng (KSS:
        //    Âm nhạc, Tin học, Mỹ thuật, Giáo viên) + CỔNG CHÍNH ở giữa ──
        const yS = yWallS;
        [[0, 545], [705, 1095], [1255, 1560], [1840, 2195], [2355, 2745], [2905, WW]].forEach(([a, b]) => {
            const wpx = (b - a) / W3PX, cxp = xOf((a + b) / 2);
            cube(wpx, 1.05, .14, 0xf3e3c2, cxp, .52, zOf(yS));
            cube(wpx, .09, .2, 0xd9b98a, cxp, 1.09, zOf(yS));
        });
        function southDoor(cxPx, hex, label) {
            const px = xOf(cxPx), pz = zOf(yS);
            cube(.22, 2.3, .3, hex, px - 1.85, 1.15, pz);
            cube(.22, 2.3, .3, hex, px + 1.85, 1.15, pz);
            cube(3.95, .24, .3, hex, px, 2.42, pz);
            cube(3.3, 1.95, .16, hex, px, .98, pz);
            cube(.07, 1.95, .18, 0xffffff, px, .98, pz + .01);
            const sd = sign(label, "#fff6d6", 40, 512, 110, .72);
            sd.position.set(px, 2.85, pz - .3); sd.rotation.y = Math.PI; props.add(sd);
        }
        KSS.forEach(k => southDoor(DXS[k] + 25, hexOf(RM[k].c), RM[k].e + " " + RM[k].n));
        const ePx = xOf(1700), ePz = zOf(yS);
        cube(.34, 2.9, .4, 0xf8ecd2, ePx - 2.9, 1.45, ePz);
        cube(.34, 2.9, .4, 0xf8ecd2, ePx + 2.9, 1.45, ePz);
        cube(6.1, .34, .42, 0xd9b98a, ePx, 3.05, ePz);
        const eSign = sign("🚪 Cổng chính · Ra sân trường", "#fff3c4", 36, 640, 110, .8);
        eSign.position.set(ePx, 2.5, ePz - .3); eSign.rotation.y = Math.PI; props.add(eSign);
        cube(4.6, .05, 1.5, 0xd96a5a, ePx, .03, zOf(855));
        [1520, 1880].forEach(x => {
            const s2 = emojiSprite("🪴", .85);
            s2.position.set(xOf(x), .5, zOf(880)); props.add(s2);
        });
        cube(WW / W3PX, .16, .1, 0xd9b98a, 0, .08, zOf(yWall) + .06);
        cube(WW / W3PX, .16, .1, 0xd9b98a, 0, .08, zOf(yWallS) - .06);

        // ── BỐN CẦU THANG ở hai đầu × hai dãy. dir=1: dãy BẮC (chân y≈398,
        // đỉnh y≈208); dir=-1: dãy NAM (chân y≈702, đỉnh y≈892) — gương qua
        // tâm sảnh. Khớp logic js/world.js (STAIRS). ──
        function buildStairs(cxPx, railSides, dir) {
            const sx = xOf(cxPx), steps = 10, rise = F2 / steps, runPx = (398 - 208) / steps;
            const zy = (i) => dir > 0 ? 398 - i * runPx - runPx / 2 : 702 + i * runPx + runPx / 2;
            for (let i = 0; i < steps; i++) {
                const topY = (i + 1) * rise;
                cube(3.1, topY, runPx / W3PX + .06, i % 2 ? 0xdcc7a2 : 0xe9dab9,
                    sx, topY / 2, zOf(zy(i)));
                cube(3.14, .07, .1, 0x9db8dd, sx, topY - .035, zOf(dir > 0 ? 398 - i * runPx - 2 : 702 + i * runPx + 2));
            }
            cube(3.1, F2, (208 - 192) / W3PX + .1, 0xe9dab9, sx, F2 / 2, zOf(dir > 0 ? 200 : 900));
            railSides.forEach(side => {
                for (let i = 0; i < steps; i++) {
                    const topY = (i + 1) * rise;
                    if (i % 2 === 0) cube(.09, .8, .09, 0x8fb6dd, sx + side * 1.6, topY + .4, zOf(zy(i)));
                    cube(.11, .11, runPx / W3PX + .1, 0x6ea8d8, sx + side * 1.6, topY + .82, zOf(zy(i)));
                }
                cube(.09, .8, .09, 0x8fb6dd, sx + side * 1.6, F2 + .76, zOf(dir > 0 ? 200 : 900));
            });
            const s = sign("🪜 Cầu thang", "#fff6d6", 40, 512, 120, .68);
            s.position.set(sx, F2 + 1.3, zOf(dir > 0 ? 300 : 800));
            props.add(s);
        }
        buildStairs(165, [-1, 1], 1);   // tây → ban công bắc
        buildStairs(3235, [-1], 1);     // đông → ban công bắc (phía đông là tường)
        buildStairs(165, [-1, 1], -1);  // tây → ban công nam
        buildStairs(3235, [-1], -1);    // đông → ban công nam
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

        cube(1.9, .95, 1.05, 0x9c6b3f, xOf(500), .82, zOf(250));
        const apple = emojiSprite("🍎", .4); apple.position.set(xOf(460), 1.5, zOf(250)); props.add(apple);
        cube(3.5, .3, 1.1, 0x7a4a2a, xOf(500), .15, zOf(577));

        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xL), hi / 2, zOf((WH + yTop) / 2));
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xR), hi / 2, zOf((WH + yTop) / 2));
        cube(stageW, .85, .12, 0xcfe0f5, xOf((xL + xR) / 2), .42, zOf(WH - 6));

        desks.forEach((d) => {
            const x = xOf(d[0] + 45), z = zOf(d[1] + 28);
            cube(2, .12, .85, 0xc68b4e, x, .74, z);
            [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]].forEach(([ox, oz]) =>
                cube(.12, .74, .12, 0x7a5230, x + ox, .37, z + oz));
            cube(.9, .1, .5, 0xffffff, x, .82, z - .1);
            cube(.55, .45, .55, 0xd9b382, x, .22, z + .8);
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

    /* ══════ biển vùng ══════ */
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
            const gate = z.id === "school";
            const s = gate
                ? sign(zoneText(z), "#fff8e0", 54, 512, 140, .95)
                : sign(zoneText(z), "#fff6d6", 40, 512, 120, .68);
            let y = gate ? 3.55 : 2.02;
            s.position.set(xOf(z.x + z.w / 2), y, zOf(z.y + z.h / 2) + (gate ? .34 : 0));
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
        const root = new THREE.Group();
        const body = new THREE.Group(); body.position.y = .6; root.add(body);
        const kid = { root, body, face: 0 };
        kid.legL = limb(0x4a5b8f, .18, .42, .2, -.12, .6, 0, root);
        kid.legR = limb(0x4a5b8f, .18, .42, .2, .12, .6, 0, root);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legL);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legR);
        cube(.58, .5, .38, cssHex, 0, .2, 0, body);
        cube(.58, .1, .39, 0xffffff, 0, -.03, 0, body);
        kid.armL = limb(cssHex, .15, .4, .16, -.36, .42, 0, body);
        kid.armR = limb(cssHex, .15, .4, .16, .36, .42, 0, body);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armL);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armR);
        const head = new THREE.Group(); head.position.y = .78; body.add(head);
        ball(.29, 0xffe2c4, 0, 0, 0, head);
        ball(.295, 0x53382a, 0, .075, .03, head);
        cube(.5, .16, .12, 0x53382a, 0, .19, -.2, head);
        const eL = ball(.062, 0x2a2350, -.105, 0, -.255, head); eL.scale.set(.062, .085, .035);
        const eR = ball(.062, 0x2a2350, .105, 0, -.255, head); eR.scale.set(.062, .085, .035);
        ball(.022, 0xffffff, -.125, .045, -.285, head);
        ball(.022, 0xffffff, .085, .045, -.285, head);
        const bL = ball(.05, 0xffa6b4, -.185, -.075, -.23, head); bL.scale.set(.055, .032, .02);
        const bR = ball(.05, 0xffa6b4, .185, -.075, -.23, head); bR.scale.set(.055, .032, .02);
        const sm = new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 10, Math.PI), matOf(0x8a2b2b));
        sm.position.set(0, -.11, -.25); sm.rotation.z = Math.PI; head.add(sm);
        if (hat) { const e = emojiSprite(hat, .5); e.position.set(0, .38, -.02); head.add(e); }
        const sh = new THREE.Mesh(new THREE.CircleGeometry(.36, 20),
            new THREE.MeshBasicMaterial({ color: 0x1b2b44, transparent: true, opacity: .26, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.y = .014; root.add(sh);
        if (name) {
            const n = nameTag(name);
            n.position.set(0, 2.1, 0); root.add(n);
        }
        return kid;
    }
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

        body.add(new THREE.Mesh(starBodyGeo, matOf(YEL)));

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

        const armL = kidArm(body, -.48, -.3, YEL, WHITE);
        const armR = kidArm(body, .48, .3, YEL, WHITE);

        const legL = kidLeg(root, -.16, YEL, BLUE, WHITE);
        const legR = kidLeg(root, .16, YEL, BLUE, WHITE);

        cube(.42, .44, .16, BLUE, 0, -.02, .2, body);
        cube(.24, .18, .05, 0xf59a1e, 0, -.12, .29, body);
        cube(.08, .06, .06, YEL, 0, -.12, .32, body);

        const shadow = new THREE.Mesh(
            new THREE.CircleGeometry(.42, 24),
            new THREE.MeshBasicMaterial({ color: 0x1b2b44, transparent: true, opacity: .28, depthWrite: false })
        );
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = .02; root.add(shadow);

        const kid = { root, body, face: Math.PI, isStar: true, baseY: .82, legL, legR, armL, armR };
        if (name) {
            const n = nameTag(name);
            n.position.set(0, 1.76, 0); root.add(n);
        }
        return kid;
    }
    function kidArm(body, x, tilt, YEL, WHITE) {
        const g2 = new THREE.Group();
        g2.position.set(x, 0, 0); g2.rotation.z = tilt; body.add(g2);
        const arm = new THREE.Mesh(cylG, matOf(YEL));
        arm.scale.set(.062, .26, .062); arm.position.y = -.13; g2.add(arm);
        ball(.085, WHITE, 0, -.28, 0, g2);
        return g2;
    }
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
                place(k, s.x, s.y + 34, 0);
                k.legL.rotation.x = k.legR.rotation.x = 1.2;
                k.armL.rotation.x = k.armR.rotation.x = .9;
            });
            const info = RM[rk];
            const t = putKid(teacherObj, () => makeKid(hexOf(info.c), "🎓", info.t));
            place(t, 500, 226, Math.PI);
            t.root.position.y = .34;
        } else {
            studs.forEach(hideKid);
            hideKid(teacherObj);
        }

        const vx = me.dx || 0, vy = me.dy || 0;
        const spd = Math.hypot(vx, vy);
        if (spd > .04) player.face = Math.atan2(-vx, -vy);
        place(player, me.x, me.y, player.face);
        // Đang leo cầu thang: nâng nhân vật theo từng bậc (khớp 9 bậc 3D)
        player.root.position.y = (me.h ? Math.round(me.h * 9) / 9 : 0) * 2.34;
        pose(player, me.t * 1.4 + tt * 4, me.mv);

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

    /* ══════ MÁY QUAY 2.5D — tự fit theo kích thước cảnh ══════
     * zoom = orthoH — số mét dọc màn hình. Càng lớn càng "xa" (thấy rộng).
     * pit  = độ chúi xuống. Thấp → thấy sâu hơn (tường cao hơn, sàn đỡ bẹp).
     * ty   = độ cao điểm nhìn — thấp để chừa chỗ phía trên cho tường/bảng. */

    /* Fit tự động theo kích thước bản đồ của cảnh hiện tại.
       - Hành lang/nhà ăn: rất rộng nhưng nông → ưu tiên thấy chiều rộng vừa
         phải (khoảng 60% chiều dài, đủ thấy 2–3 cửa) + tường đầy đủ.
       - Lớp học: hẹp hơn, sâu vừa → fit ~90% chiều rộng để thấy toàn phòng. */
    function autoFitInterior() {
        const mapW = WW / W3PX;              // chiều rộng thế giới (mét)
        const mapD = WH / W3PX;              // chiều sâu thế giới (mét)
        const aspect = (typeof W !== "undefined" && H > 0) ? W / H : 1.7;
        const p = .34;                        // pit giả định cho tính toán
        const wallH = 5.2;

        // Cần bao nhiêu chiều cao màn hình để thấy tường phía sau?
        // Character ở giữa (target), tường ở z = -mapD/2 so với target.
        // Trên màn hình: tường cao = mapD/2 * sin(p) + wallH * cos(p)
        const neededAbove = (mapD / 2) * Math.sin(p) + wallH * Math.cos(p);
        const neededBelow = 3;               // dưới chân character ~3m
        const depthFit = (neededAbove + neededBelow) * 2;

        // Chiều rộng: hành lang (mapW > 24) chỉ cần 60%, phòng nhỏ cần 90%.
        const widthFrac = mapW > 24 ? .60 : .90;
        const widthFit = (mapW * widthFrac) / aspect;

        return Math.max(depthFit, widthFit) * 1.08;
    }

    /* ═══ CAMERA ISOMETRIC BÁM THEO BÉ cho sảnh trường (hall/hall2):
       góc chéo từ trên cao như ảnh mẫu, thấy cả 2 tầng cùng lúc — nhưng
       tâm máy BÁM THEO bé + nhìn trước theo hướng đi (đi xuống là thấy
       phía dưới, đi lên là thấy phía trên). Bé KÉO CHUỘT: ngang = xoay
       quanh sảnh, dọc = nghiêng máy (kéo lên → nhìn trực diện tầng dưới,
       kéo xuống → nhìn từ trên cao). Điều khiển vẫn khớp màn hình vì
       world.js xoay input theo
       W3.yaw() — nay trả góc yaw THẬT (mặc định ISO_YAW khi vào sảnh). */
    const ISO_YAW = -0.42, ISO_PIT = 0.60;
    function isoFit() {
        const aspect = (typeof W !== "undefined" && H > 0) ? W / H : 1.7;
        const fit = aspect < 1 ? Math.min(1.5, 0.9 / aspect) : 1; // khớp hệ số trong updateFrustum
        const needW = (WW / W3PX) * 1.05 / (aspect * fit);
        const needH = ((WH / W3PX) * Math.sin(ISO_PIT) + 7.6 * Math.cos(ISO_PIT)) * 1.1;
        return Math.max(needW, needH);
    }

    const VIEWS = {
        out:   { zoom: 8.5,  pit: .35, ty: 1.35 },
        hall:  { zoom: 18.0, pit: .34, ty: 1.00 },
        hall2: { zoom: 18.0, pit: .34, ty: 1.00 },
        room:  { zoom: 18.0, pit: .36, ty: 1.00 },
        can:   { zoom: 19.0, pit: .34, ty: 1.00 },
    };

    let yaw = 0, yawT = 0, pit = .12, pitT = .12, drag = 0, dragId = null, dragX = 0, dragY = 0, settled = false;
    let camTy0 = 1.35;

    stage.addEventListener("pointerdown", (e) => {
        if (open_ || e.button) return;
        dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY;
        try { stage.setPointerCapture(dragId); } catch (err) { }
    });
    stage.addEventListener("pointermove", (e) => {
        if (e.pointerId !== dragId) return;
        yawT -= (e.clientX - dragX) * .006; dragX = e.clientX; drag = 1.2;
        // Sảnh: kéo DỌC = nghiêng máy — kéo LÊN: hạ máy xuống nhìn TRỰC DIỆN
        // tầng dưới; kéo XUỐNG: nâng máy nhìn từ trên cao xuống.
        if (sc === "hall" || sc === "hall2") pitT = Math.max(.08, Math.min(1.35, pitT + (e.clientY - dragY) * .005));
        dragY = e.clientY;
    });
    const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    function updateFrustum() {
        const w = Math.max(1, innerWidth);
        const h = Math.max(1, innerHeight);
        const aspect = w / h;
        const fit = aspect < 1 ? Math.min(1.5, 0.9 / aspect) : 1;
        const hh = orthoH * fit;
        camera.left   = -hh * aspect / 2;
        camera.right  =  hh * aspect / 2;
        camera.top    =  hh / 2;
        camera.bottom = -hh / 2;
        camera.updateProjectionMatrix();
    }
    function resize() {
        renderer.setSize(Math.max(1, innerWidth), Math.max(1, innerHeight));
        updateFrustum();
    }
    addEventListener("resize", resize);
    resize();

    /* ══════ đổi cảnh ══════ */
    function enter() {
        if (scene.background && scene.background.isTexture) {
            scene.background.dispose();
            scene.background = null;
        }
        WW = D[sc][0]; WH = D[sc][1];
        clearGroup(props); clearGroup(marks); clearGroup(flowerG); clearGroup(kids);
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
        if (sc === "hall" || sc === "hall2") { yaw = yawT = ISO_YAW; pitT = ISO_PIT; }
        syncKids(true);
    }

    const camTarget = new THREE.Vector3();
    const camWant = new THREE.Vector3();
    const CAM_D = 30;

    function frame(dt) {
        syncKids(false);
        updateKids();

        const iso = sc === "hall" || sc === "hall2";
        const spd = Math.hypot(me.dx || 0, me.dy || 0);
        // Sảnh: KHÔNG tự xoay theo hướng đi — giữ góc bé đã chọn (kéo chuột).
        if (!iso && spd > .08 && !dragId) yawT = Math.atan2(-(me.dx || 0), -(me.dy || 0));
        drag = Math.max(0, drag - dt);
        const ease = drag || dragId ? 10 : (spd > .08 ? 3.2 : 1.1);
        yaw += Math.atan2(Math.sin(yawT - yaw), Math.cos(yawT - yaw)) * Math.min(1, dt * ease);

        const px = xOf(me.x), pz = zOf(me.y);
        const view = VIEWS[sc] || VIEWS.out;

        // ── AUTO-FIT cho cảnh trong nhà: tính lại zoom mỗi lần vào cảnh mới
        // để phòng to/nhỏ tuỳ kích thước bản đồ, không bị bóp cố định.
        let targetZoom = view.zoom;
        if (iso) {
            // Bám theo bé: zoom GẦN hơn fit toàn cảnh để thấy rõ xung quanh
            // + phía trước hướng đi; màn hình nhỏ thì không vượt fit toàn cảnh.
            targetZoom = Math.min(isoFit(), 19.5);
        } else if (sc !== "out") {
            targetZoom = autoFitInterior();
            // Clamp trong khoảng hợp lý: nhân vật không nhỏ quá 5% màn hình,
            // cũng không phình quá 25%.
            targetZoom = Math.max(10, Math.min(targetZoom, 26));
        }

        const easeCam = settled ? Math.min(1, dt * 3.4) : 1;
        orthoH += (targetZoom - orthoH) * easeCam;
        pit    += ((iso ? pitT : view.pit) - pit)   * easeCam;
        camTy0 += ((iso ? 1.5 : view.ty)     - camTy0) * easeCam;
        updateFrustum();

        if (iso) {
            // Tâm máy = vị trí bé + nhìn trước theo hướng di chuyển, kẹp
            // trong biên sảnh (chừa nửa khung hình) để không lộ ra ngoài.
            const asp = Math.max(1, innerWidth) / Math.max(1, innerHeight);
            // Biên kẹp MỀM (62% nửa khung): sảnh sâu 1100 nên nếu kẹp
            // cứng theo nửa khung hình thì bé xuống dãy nam sẽ văng khỏi
            // khung; nới biên để máy vẫn bám sát bé ở cả hai đầu sảnh.
            const hw = orthoH * asp / 2 * .62, hh2 = orthoH / 2 * .62;
            const mx = WW / W3PX / 2, mz = WH / W3PX / 2;
            const lx = px + (me.dx || 0) * 2.4, lz = pz + (me.dy || 0) * 2.4;
            camTarget.set(
                hw >= mx ? 0 : Math.max(-mx + hw, Math.min(mx - hw, lx)),
                camTy0,
                hh2 >= mz ? 0 : Math.max(-mz + hh2, Math.min(mz - hh2, lz))
            );
        }
        else camTarget.set(px, camTy0, pz);
        const cp = Math.cos(pit) * CAM_D;
        camWant.set(
            camTarget.x + Math.sin(yaw) * cp,
            camTy0 + Math.sin(pit) * CAM_D,
            camTarget.z + Math.cos(yaw) * cp
        );
        if (!settled) { camera.position.copy(camWant); settled = true; }
        else camera.position.lerp(camWant, Math.min(1, dt * 8));
        camera.lookAt(camTarget);

        if (traffic.length && sc === "out") {
            traffic.forEach((t) => {
                t.pos += t.speed * t.dir * dt;
                if (t.pos > t.max) t.pos = t.min;
                else if (t.pos < t.min) t.pos = t.max;
                if (t.axis === "x") t.car.position.x = t.pos;
                else t.car.position.z = t.pos;
            });
        }

        marks.children.forEach((m, i) => {
            m.position.y = (m.userData.y || 1.5) + Math.sin(tt * 2 + i) * .06;
        });
        renderer.render(scene, camera);
    }

    /* ══════ lớp vẽ 2D phủ trên ══════ */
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
        get orthoH() { return orthoH; }, get world() { return [WW, WH]; }, xOf, zOf,
    };
    return { yaw: () => yaw, frame, overlay, enter, get ok() { return true; } };
}