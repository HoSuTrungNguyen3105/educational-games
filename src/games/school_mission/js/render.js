// ===== RENDER: camera, sắp xếp lớp vẽ, hiệu ứng viền tối, chuyển cảnh =====
function draw(dt) {
    // Thế giới 3D (js/world3d.js) — nếu ba.js/WebGL không dùng được thì W3 = null
    // và phần dưới đây vẽ lại toàn bộ game bằng 2D như bản cũ.
    if (W3) { W3.frame(dt); W3.overlay(); return; }

    // 1. Cài đặt tỷ lệ và kích thước màn hình
    const z = Math.max(0.8, Math.min(1.4, H / 560));
    const [WW, WH] = D[sc]; // Lấy kích thước thế giới hiện tại (World Width, World Height)
    
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#1d2540"; // Màu nền tối
    g.fillRect(0, 0, W, H);

    // 2. Tính toán Camera (Giới hạn camera không vượt quá bản đồ)
    const vw = W / z, vh = H / z;
    const cl = (v, a, b) => Math.max(a, Math.min(b, v)); // Hàm kẹp giá trị
    
    const cx = vw >= WW ? -(vw - WW) / 2 : cl(me.x - vw / 2, 0, WW - vw);
    const cy = vh >= WH ? -(vh - WH) / 2 : cl(me.y - vh / 2, 0, WH - vh);

    // 3. Bắt đầu vẽ thế giới (Áp dụng Camera)
    g.save();
    g.scale(z, z);
    g.translate(-cx, -cy);

    // Vẽ cảnh nền (Ngoài trời, Hành lang, Nhà ăn hoặc Trong phòng)
    if (sc == "out") drawOut();
    else if (sc == "hall") drawHall(1);
    else if (sc == "hall2") drawHall(2);
    else if (sc == "can") drawCanteen();
    else drawRoom();

    // --- BẮT ĐẦU VẼ HOA (Tính năng hái hoa) ---
    if (typeof flowers !== 'undefined' && flowers.length > 0) {
        g.font = "24px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        flowers.forEach(f => {
            g.fillText("🌸", f.x, f.y);
        });
    }
    // --- KẾT THÚC VẼ HOA ---

    // 4. Vẽ NPC và Nhân vật (Sắp xếp theo trục Y để tạo chiều sâu)
    const L = npcs.filter(n => n.sc == sc).map(n => ({
        y: n.y,
        f: () => chr(
            n.x, n.y, n.c, n.h, n.n, tt * 8 + n.x,
            n.say > 0 ? ["Chào!", "Rất vui được gặp bạn!", "Học thôi nào!"][Math.floor(n.x) % 3] : null,
            n.mv
        )
    }));
    
    // Thêm nhân vật chính (Bạn) vào danh sách vẽ — dùng ảnh mascot chung
    // public/edu_character.png (js/characters.js → playerChr), tên lấy từ tài
    // khoản đang đăng nhập.
    L.push({
        y: me.y,
        f: () => playerChr(me.x, me.y, playerName, me.t, me.mv)
    });
    
    // Sắp xếp từ trên xuống dưới và vẽ
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());

    // 5. Vẽ hiệu ứng chữ bay (Text Effects)
    ft.forEach(f => {
        g.globalAlpha = Math.min(1, f.t);
        tx(f.s, f.x, f.y - (1.4 - f.t) * 40, 18, "#ffd23f", "rgba(0,0,0,.7)");
        g.globalAlpha = 1;
    });

    // 5b. Chỉ đường nhiệm vụ: vòng sáng lan tỏa + mũi tên nhún nhảy tại
    // điểm cần tới (cửa lớp / cổng trường / cầu thang...) khi nó trong khung.
    if (QG) {
        const bob = Math.sin(tt * 4) * 6;
        const pulse = ((tt % 1) + 1) % 1;
        g.save();
        g.globalAlpha = .55 * (1 - pulse);
        g.strokeStyle = "#ff9800"; g.lineWidth = 4;
        g.beginPath(); g.arc(QG.x, QG.y, 18 + pulse * 26, 0, 7); g.stroke();
        g.globalAlpha = 1;
        g.beginPath(); g.arc(QG.x, QG.y, 18, 0, 7); g.stroke();
        g.font = "900 30px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,.45)";
        const ay = QG.y - 52 + bob;
        g.strokeText("▼", QG.x, ay); g.fillStyle = "#ffb300"; g.fillText("▼", QG.x, ay);
        g.restore();
        tx(QG.label, QG.x, QG.y - 88 + bob, 15, "#fff", "rgba(0,0,0,.65)");
    }

    g.restore(); // Kết thúc vẽ thế giới

    // 5c. Đích còn ngoài khung hình → mũi tên cam ở mép màn hình chỉ hướng.
    if (QG) {
        const sx = (QG.x - cx) * z, sy = (QG.y - cy) * z;
        if (sx < 30 || sx > W - 30 || sy < 30 || sy > H - 30) {
            const px = (me.x - cx) * z, py = (me.y - cy) * z;
            const ang = Math.atan2(sy - py, sx - px);
            const ex = Math.max(46, Math.min(W - 46, sx)), ey = Math.max(100, Math.min(H - 46, sy));
            g.save();
            g.translate(ex, ey); g.rotate(ang);
            g.fillStyle = "#ff9800";
            g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill();
            g.fillStyle = "#fff";
            g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.closePath(); g.fill();
            g.restore();
        }
    }

    // 6. Vẽ Giao diện (UI) đè lên trên thế giới
    // Đồng hồ đếm ngược tính năng hái hoa
    if (typeof ftime !== 'undefined' && ftime > 0) {
        const t = "⏱ " + Math.ceil(ftime) + "s  🌸 còn " + flowers.length;
        tx(t, W / 2, 90, 20, "#fff", "rgba(0,0,0,.6)");
    }

    // 7. Hiệu ứng viền tối (Vignette)
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,30,.32)");
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);

    // 8. Hiệu ứng chuyển cảnh (Fade)
    if (fade > 0) {
        g.fillStyle = `rgba(0,0,0,${fade})`;
        g.fillRect(0, 0, W, H);
    }
}