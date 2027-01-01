// physics.js — logic va chạm/đáp đất thuần của Công Viên Parkour.
// Tách khỏi game.js để: (1) test được bằng node (scripts/check-parkour-physics.mjs),
// (2) game.js chỉ lo dựng cảnh/điều khiển, (3) sửa vật lí không đụng phần khác.
// Không phụ thuộc THREE/DOM. Sàn q: {x,y,z,w,d,th,k,r?,m:{position,visible},...}
(function (root) {
  'use strict';
  var STEP_UP = 0.45;   // bước lên bậc tối đa không cần nhảy (bậc thang .32)
  var SNAP_DOWN = 0.55; // đang đứng trên sàn thì bám xuống dốc/bậc tối đa .55

  // Điểm (x,z) có nằm trong mặt sàn q không (pad = nới biên cho nhân vật có bề rộng)
  function inside(q, x, z, pad) {
    if (pad === undefined) pad = 0.22;
    var a = x - q.m.position.x, b = z - q.m.position.z;
    if (q.r) { var rr = q.r + pad * 0.6; return a * a + b * b <= rr * rr; }
    var c = q.cos !== undefined ? q.cos : Math.cos(q.th);
    var s = q.sin !== undefined ? q.sin : Math.sin(q.th);
    return Math.abs(a * c - b * s) <= q.w / 2 + pad &&
           Math.abs(a * s + b * c) <= q.d / 2 + pad;
  }

  // Cao độ mặt sàn tại (x,z): sàn dốc k thì cao dần theo hướng th
  function height(q, x, z) {
    if (!q.k) return q.y;
    var s = q.sin !== undefined ? q.sin : Math.sin(q.th);
    var c = q.cos !== undefined ? q.cos : Math.cos(q.th);
    return q.y + q.k * ((x - q.m.position.x) * s + (z - q.m.position.z) * c);
  }

  // Chọn sàn đáp: sàn CAO NHẤT mà chân vừa bước qua được.
  // Bản cũ lấy sàn đầu tiên trong mảng plats nên khi các sàn chồng nhau
  // (bục trên nền cỏ, bậc thang trên sàn, đĩa trên cao trùng đĩa dưới)
  // nhân vật bị đáp xuống sàn thấp/sàn sai rồi bị đẩy ra khỏi khu vực.
  // prevY = cao độ chân trước bước vật lí này, y = sau khi trọng lực kéo.
  // wasOn = bước trước đang đứng trên sàn (cho phép bám xuống dốc).
  function pickGround(cands, x, z, prevY, y, wasOn) {
    var best = null, bestH = -Infinity;
    for (var i = 0; i < cands.length; i++) {
      var q = cands[i];
      if (!q.m.visible || !inside(q, x, z)) continue;
      var h = height(q, x, z);
      if (h > prevY + STEP_UP) continue;              // cao hơn khả năng bước lên
      if (h < y - (wasOn ? SNAP_DOWN : 0.02)) continue; // chưa rơi tới / đã xuyên qua
      if (h > bestH) { bestH = h; best = q; }
    }
    return best ? { q: best, h: bestH } : null;
  }

  // Va chạm ngang: thân nhân vật (chân y, cao 1.7) có đâm vào cạnh sàn q không.
  // Chỉ chặn khi mặt sàn cao hơn khả năng bước lên; sàn dốc (cầu trượt) cho
  // vào từ đầu thấp nên không chặn ngang.
  function sideHit(q, x, z, y) {
    if (!q.m.visible || q.k) return false;
    var h = height(q, x, z);
    if (y >= h - STEP_UP) return false;      // bước lên được
    if (y + 1.7 <= h - 0.35) return false;   // đi lọt dưới sàn
    return inside(q, x, z, 0.05);
  }

  // Lưới không gian: chia sàn theo ô 8x8 để mỗi bước vật lí chỉ xét sàn gần
  // nhân vật thay vì quét toàn bộ ~700 sàn (nguyên nhân giựt lag chính).
  function buildGrid(plats, cell) {
    cell = cell || 8;
    var map = new Map();
    for (var i = 0; i < plats.length; i++) {
      var q = plats[i];
      var br = (q.r || Math.hypot(q.w, q.d) / 2) + 2.5; // +2.5: sàn đung đưa/thang máy lệch vị trí
      var x0 = Math.floor((q.x - br) / cell), x1 = Math.floor((q.x + br) / cell);
      var z0 = Math.floor((q.z - br) / cell), z1 = Math.floor((q.z + br) / cell);
      for (var gx = x0; gx <= x1; gx++) for (var gz = z0; gz <= z1; gz++) {
        var key = gx + ',' + gz;
        var arr = map.get(key);
        if (!arr) { arr = []; map.set(key, arr); }
        arr.push(q);
      }
    }
    return {
      cell: cell,
      near: function (x, z) {
        return map.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || [];
      }
    };
  }

  var api = { inside: inside, height: height, pickGround: pickGround,
              sideHit: sideHit, buildGrid: buildGrid,
              STEP_UP: STEP_UP, SNAP_DOWN: SNAP_DOWN };
  root.ParkourPhysics = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
