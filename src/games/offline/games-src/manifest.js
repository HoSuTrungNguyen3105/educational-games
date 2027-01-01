// Danh mục game offline. Đây là nguồn sự thật cho trang Home và route /offline/:id.
//
// ID = tên file HTML (bỏ .html) trong src/games/offline/ — route /offline/<id>
// và key save `offline:<id>` đều suy ra từ đây. Id và tên hiển thị dùng tiếng
// Anh, viết thường; OFFLINE_GAME_ALIASES giữ link cũ mở được sau khi đổi tên.
//
// 17 game đầu (engine: 'single') sinh từ scripts/build-offline-games.mjs nên
// nội dung nằm trong games-src/<id>.js; các game còn lại viết tay và giữ
// metadata ngay trong danh mục này — thêm/sửa tên là làm thủ công tại đây.

// Mục riêng gom 5 truyện tương tác (Nguyên chốt 21/12): trang chủ/Danh mục
// hiện MỘT thẻ "Truyện tương tác", bấm vào mở hộp chọn từng truyện.
// Game trong mục đánh dấu collection ở manifest dưới; route /offline/<id>
// và tìm kiếm vẫn theo từng game như cũ.
export const STORY_COLLECTION = {
  id: 'truyen-tuong-tac',
  name: 'Truyện tương tác',
  tag: '5 truyện · chọn truyện để đọc',
  icon: '📖',
  tint: '#334155',
};

// Mục riêng Công Viên Parkour (Nguyên chốt 30/12): game nằm trong folder
// riêng congvienparkour/parkour/ (index.html + style.css + game.js +
// three.min.js), trang chủ hiện section riêng như Trường học/Truyện tương
// tác và không lặp lại ở rail Game thư giãn.
export const PARKOUR_COLLECTION = {
  id: 'parkour',
  name: 'Công Viên Parkour',
  tag: 'Parkour 3D · Leo tháp giữa công viên',
  icon: '🏃',
  tint: '#EC4899',
};

export const OFFLINE_GAME_MANIFEST = [
  // Thêm 2026-12-16: Nguyên add HTML vào src/games/_shared/ — bản chơi
  // nằm ở src/games/offline/<slug>.html để route /offline/<slug>, thẻ home
  // và đếm game dùng chung hệ offline. File gốc _shared giữ nguyên.
  // Mưa Phố Cổ = truyện trinh thám phá án; Đảo Cá Đỏ = idle tycoon câu cá.
  { id: 'dem-tim-manh-ghep', parentHidden: true, minAge: 13, content: 'horror-detective', collection: 'truyen-tuong-tac', name: 'Đêm Tìm Mảnh Ghép', tag: 'Trinh thám kinh dị · Giải mã', grad: 'from-indigo-950 to-rose-900', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/mpbvala52ym8dpdjrjxm.png', file: 'src/games/offline/dem-tim-manh-ghep.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'tin-nhan-2359', parentHidden: true, minAge: 13, content: 'horror-detective', collection: 'truyen-tuong-tac', name: 'Tin nhắn 23:59', tag: 'Visual novel kinh dị', grad: 'from-zinc-900 to-red-900', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/mpbvala52ym8dpdjrjxm.png', file: 'src/games/offline/tin-nhan-2359.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'mua-pho-co', parentHidden: true, minAge: 13, content: 'horror-detective', collection: 'truyen-tuong-tac', name: 'Mưa Phố Cổ', tag: 'Truyện trinh thám', grad: 'from-slate-700 to-indigo-900', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/tgxs1crv0b6iyt1hc4li.png', file: 'src/games/offline/mua-pho-co.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'mua-pho-co-2', parentHidden: true, minAge: 13, content: 'horror-detective', collection: 'truyen-tuong-tac', name: 'Mưa Phố Cổ 2', tag: 'Truyện trinh thám', grad: 'from-slate-800 to-violet-900', engine: 'standalone', thumbnail: 'mua-pho-co-2.svg', file: 'src/games/offline/mua-pho-co-2.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'vu-an-trang-vien-kuroda', parentHidden: true, minAge: 13, content: 'horror-detective', collection: 'truyen-tuong-tac', name: 'Vụ Án Trang Viên Kuroda', tag: 'Truyện trinh thám', grad: 'from-zinc-800 to-slate-900', engine: 'standalone', thumbnail: 'vu-an-trang-vien-kuroda.svg', file: 'src/games/offline/vu-an-trang-vien-kuroda.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'ran-ngoc-bien', name: 'Rạn Ngọc Biển', tag: 'Xếp 3 · Đại dương', grad: 'from-cyan-400 to-teal-600', engine: 'standalone', thumbnail: 'ran-ngoc-bien.svg', file: 'src/games/offline/ran-ngoc-bien.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'dao-ca-do', name: 'Đảo Cá Đỏ', tag: 'Câu cá · Kinh doanh', grad: 'from-sky-400 to-teal-500', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/ehaloyeka34zxiadpwc8.png', file: 'src/games/offline/dao-ca-do.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // `thumbnail`: tên file ảnh nằm trong public/ (client tự ghép base URL)
  // hoặc URL đầy đủ từ Thư viện ảnh (dùng nguyên văn) — xem
  // src/lib/gameThumbnail.js, không hard-code /educational-games/.
  { id: 'math', name: 'Săn Trái Cây', tag: 'Tính nhẩm', grad: 'from-orange-400 to-amber-500', engine: 'single', thumbnail: 'san-trai-cay.png', file: 'src/games/offline/math.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'memory', name: 'Ghép Cặp Hình', tag: 'Trí nhớ', grad: 'from-sky-400 to-blue-500', engine: 'single', thumbnail: 'ghep-cap-hinh.png', file: 'src/games/offline/memory.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'scramble', name: 'Săn Kho Báu', tag: 'Từ vựng', grad: 'from-rose-400 to-pink-500', engine: 'single', thumbnail: 'san-kho-bau.png', file: 'src/games/offline/scramble.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'quiz', name: 'Chọn Một Vui', tag: 'Giải trí', grad: 'from-violet-400 to-purple-600', engine: 'single', thumbnail: 'chon-mot-vui.png', file: 'src/games/offline/quiz.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'snake', name: 'Rắn Săn Mồi', tag: 'Arcade', grad: 'from-emerald-400 to-teal-600', engine: 'single', thumbnail: 'ran-san-moi.png', file: 'src/games/offline/snake.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'flap', name: 'Chim Bay Tự Do', tag: 'Arcade', grad: 'from-amber-400 to-orange-500', engine: 'single', thumbnail: 'chim-bay-tu-do.png', file: 'src/games/offline/flap.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'g2048', name: 'Vườn Trái Cây', tag: 'Ghép ô', grad: 'from-violet-400 to-indigo-600', engine: 'single', thumbnail: 'vuon-trai-cay.png', file: 'src/games/offline/g2048.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'chem', name: 'Tiệc Ánh Sáng', tag: 'Trí nhớ', grad: 'from-lime-400 to-green-600', engine: 'single', thumbnail: 'tiec-anh-sang.png', file: 'src/games/offline/chem.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'clock', name: 'Chạm Đúng Nhịp', tag: 'Phản xạ', grad: 'from-coral-400 to-rose-500', engine: 'single', thumbnail: 'cham-dung-nhip.png', file: 'src/games/offline/clock.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'pattern', name: 'Tìm Quy Luật', tag: 'Logic', grad: 'from-sky-400 to-cyan-600', engine: 'single', thumbnail: 'tim-quy-luat.png', file: 'src/games/offline/pattern.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'simon', name: 'Giai Điệu Sắc Màu', tag: 'Ghi nhớ', grad: 'from-pink-400 to-fuchsia-500', engine: 'single', thumbnail: 'giai-dieu-sac-mau.png', file: 'src/games/offline/simon.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'anagram', name: 'Mê Cung Ký Tự', tag: 'Từ vựng', grad: 'from-amber-400 to-yellow-500', engine: 'single', thumbnail: 'me-cung-ky-tu.png', file: 'src/games/offline/anagram.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'stroop', name: 'Sắc Màu Tốc Độ', tag: 'Phản xạ', grad: 'from-violet-400 to-purple-500', engine: 'single', thumbnail: 'sac-mau-toc-do.png', file: 'src/games/offline/stroop.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'sumseq', name: 'Chuỗi Số Vui', tag: 'Logic', grad: 'from-sky-400 to-blue-500', engine: 'single', thumbnail: 'chuoi-so-vui.png', file: 'src/games/offline/sumseq.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'compare', name: 'Oẳn Tù Tì', tag: 'Giải trí', grad: 'from-lime-400 to-emerald-500', engine: 'single', thumbnail: 'oan-tu-ti.png', file: 'src/games/offline/compare.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'riddle', name: 'Phản Xạ Đèn Xanh', tag: 'Phản xạ', grad: 'from-coral-400 to-orange-500', engine: 'single', thumbnail: 'phan-xa-den-xanh.png', file: 'src/games/offline/riddle.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'shapecount', name: 'Bắt Vật Thể', tag: 'Quan sát', grad: 'from-pink-400 to-rose-500', engine: 'single', thumbnail: 'bat-vat-the.png', file: 'src/games/offline/shapecount.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'plantvsanimal', name: 'Vườn Thủ Hộ', tag: 'Chiến thuật', grad: 'from-green-400 to-lime-600', engine: 'standalone', thumbnail: 'vuon-thu-ho.png', file: 'src/games/offline/plantvsanimal.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'fruit-slash', name: 'Chém Trái Cây', tag: 'Phản xạ', grad: 'from-red-400 to-rose-600', engine: 'standalone', thumbnail: 'chem-trai-cay.png', file: 'src/games/offline/fruit-slash.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'fruit-jar', name: 'Hũ Trái Cây', tag: 'Vui vẻ', grad: 'from-amber-400 to-orange-500', engine: 'standalone', thumbnail: 'hu-trai-cay.png', file: 'src/games/offline/fruit-jar.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'color-blocks', name: 'Xếp Khối Màu', tag: 'Logic', grad: 'from-cyan-400 to-sky-500', engine: 'standalone', thumbnail: 'xep-khoi-mau.png', file: 'src/games/offline/color-blocks.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'neon-brick-breaker', name: 'Phá Gạch Neon', tag: 'Giải trí', grad: 'from-fuchsia-400 to-purple-600', engine: 'standalone', thumbnail: 'pha-gach-neon.png', file: 'src/games/offline/neon-brick-breaker.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'spin-jump', name: 'Nhảy Xoáy', tag: 'Game 3D', grad: 'from-indigo-400 to-blue-600', engine: 'standalone', thumbnail: 'nhay-xoay.png', file: 'src/games/offline/spin-jump.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'relax-corner', name: 'Góc Thư Giãn', tag: 'Thư giãn', grad: 'from-teal-400 to-emerald-600', engine: 'standalone', thumbnail: 'goc-thu-gian.png', file: 'src/games/offline/relax-corner.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'night-strike', parentHidden: true, minAge: 13, content: 'horror-detective', name: 'Săn Zombie', tag: 'Phản xạ', grad: 'from-red-400 to-rose-600', engine: 'standalone', thumbnail: 'san-zombie.png', file: 'src/games/offline/night-strike.html', type: 'play-to-learn', playMode: 'offline', version: 1 },

  { id: 'bug-smash', name: 'Đập Sâu Bọ', tag: 'Đập côn trùng', grad: 'from-teal-400 to-emerald-600', engine: 'standalone', thumbnail: 'dap-sau-bo.png', file: 'src/games/offline/bug-smash.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'garden-pairs', name: 'Ghép Cặp Vườn', tag: 'Ghép đôi', grad: 'from-pink-400 to-rose-500', engine: 'standalone', thumbnail: 'ghep-cap-vuon.png', file: 'src/games/offline/garden-pairs.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'apple-worm', name: 'Sâu Ăn Táo', tag: 'Bảo vệ vườn', grad: 'from-indigo-400 to-blue-600', engine: 'standalone', thumbnail: 'sau-an-tao.png', file: 'src/games/offline/apple-worm.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'happy-farm', name: 'Nông Trại Vui Vẻ', tag: 'Mô phỏng', grad: 'from-green-400 to-lime-500', engine: 'standalone', thumbnail: 'nong-trai-nang-cap.png', file: 'src/games/offline/happy-farm.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'fieldrunner', name: 'Phòng Thủ Cánh Đồng', tag: 'Chiến thuật', grad: 'from-lime-400 to-green-600', engine: 'standalone', thumbnail: 'phong-thu-canh-dong.png', file: 'src/games/offline/fieldrunner.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'cargo', name: 'Xe Tải Ra Chợ', tag: 'Phiêu lưu', grad: 'from-amber-400 to-orange-500', engine: 'standalone', thumbnail: 'xe-tai-ra-cho.png', file: 'src/games/offline/cargo.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // { id: 'kids-spreadsheet', name: 'Bảng Tính Nhí', tag: 'Học tập', grad: 'from-emerald-400 to-green-600', engine: 'standalone', file: 'src/games/offline/kids-spreadsheet.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'windland', name: 'Vùng Đất Gió', tag: 'Thế giới mở', grad: 'from-teal-400 to-sky-600', engine: 'standalone', thumbnail: 'vung-dat-gio.png', file: 'src/games/offline/windland.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'spirit-realm', name: 'Cõi Phong Linh', tag: 'Thế giới mở', grad: 'from-indigo-400 to-violet-600', engine: 'standalone', thumbnail: 'coi-phong-linh.png', file: 'src/games/offline/spirit-realm.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguồn: src/games/parkour/parkour-tri-thuc-3d/ParkourTriThuc3D.html — chạy `npm run games:build:parkour-fps` để cập nhật.
  { id: 'first-person-parkour', name: 'Parkour Tri Thức', tag: 'Parkour 3D', grad: 'from-cyan-400 to-blue-600', engine: 'standalone', thumbnail: 'parkour-tri-thuc.png', file: 'src/games/offline/first-person-parkour.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguồn: src/games/parkour/me-cung-thi.html — chạy `npm run games:build:parkour-offline` để cập nhật.
  { id: 'knowledge-maze', name: 'Mê Cung Tri Thức', tag: 'Mê cung', grad: 'from-amber-400 to-yellow-500', engine: 'standalone', thumbnail: 'me-cung-tri-thuc.png', file: 'src/games/offline/knowledge-maze.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguồn: src/games/parkour/thap-may.html (three.js qua CDN, giống spin-jump).
  { id: 'cloud-tower-climb', name: 'Leo Tháp Mây', tag: 'Leo tháp 3D', grad: 'from-sky-400 to-cyan-600', engine: 'standalone', thumbnail: 'leo-thap-may.png', file: 'src/games/offline/cloud-tower-climb.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguồn: src/games/parkour/mecung-moi.html — mê cung đi tìm cổng câu hỏi, có hồ sơ
  // riêng cho từng bạn + bảng xếp hạng.
  { id: 'discovery-maze', name: 'Mê Cung Khám Phá', tag: 'Mê cung 3D', grad: 'from-indigo-400 to-violet-600', engine: 'standalone', thumbnail: 'me-cung-kham-pha.png', file: 'src/games/offline/discovery-maze.html', type: 'play-to-learn', playMode: 'offline', version: 1 },

  // Các game HTML có sẵn trong src/games/offline/ nhưng trước đây chưa khai báo.
  { id: 'find-the-number', name: 'Tìm Số Bí Ẩn', tag: 'Logic', grad: 'from-sky-400 to-blue-500', engine: 'standalone', thumbnail: 'tim-so-bi-an.png', file: 'src/games/offline/find-the-number.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'labyrinth', name: 'Mê Cung Cực Khó', tag: 'Mê cung', grad: 'from-indigo-400 to-violet-600', engine: 'standalone', thumbnail: 'me-cung-cuc-kho.png', file: 'src/games/offline/labyrinth.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'merge-and-blast', name: 'Ghép & Nổ', tag: 'Ghép ô', grad: 'from-amber-400 to-orange-500', engine: 'standalone', thumbnail: 'ghep-va-no.png', file: 'src/games/offline/merge-and-blast.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'temple-run-2d', name: 'Chạy Trong Đền Cổ', tag: 'Chạy né', grad: 'from-cyan-400 to-blue-600', engine: 'standalone', thumbnail: 'chay-trong-den-co.png', file: 'src/games/offline/temple-run-2d.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'parkour-3d-pro', name: 'Parkour Tri Thức 3D Pro', tag: 'Parkour 3D', grad: 'from-cyan-400 to-indigo-600', engine: 'standalone', thumbnail: 'parkour-tri-thuc-3d-pro.png', file: 'src/games/offline/parkour-3d-pro.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguồn: src/games/offline/cubemew.html — câu đố chia lưới kiểu Shikaku:
  // mỗi hình chữ nhật chứa đúng 1 số và có diện tích bằng số đó.
  { id: 'cubemew', name: 'Mèo Chia Ô', tag: 'Câu đố', grad: 'from-orange-400 to-rose-500', engine: 'standalone', thumbnail: 'meo-chia-o.png', file: 'src/games/offline/cubemew.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Nguyên thêm thẳng file HTML vào src/games/offline/ ngày 2026-11-30.
  // Tên file đã đổi về slug tiếng Anh viết thường cho hợp quy ước chung
  // (id cũ giữ trong OFFLINE_GAME_ALIASES bên dưới): đẩy thùng 3D kiểu
  // Sokoban, mê cung vượt ải theo màn, cầu bập bênh xếp hàng theo kg và
  // vòng nhịp ánh sáng bấm đúng lúc.
  { id: 'crate-push-3d', name: 'Đẩy Thùng 3D', tag: 'Logic', grad: 'from-amber-400 to-orange-600', engine: 'standalone', thumbnail: 'day-thung-3d.png', file: 'src/games/offline/crate-push-3d.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'maze-quest', name: 'Mê Cung Vượt Ải', tag: 'Mê cung', grad: 'from-teal-400 to-cyan-600', engine: 'standalone', thumbnail: 'me-cung-vuot-ai.png', file: 'src/games/offline/maze-quest.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'cargo-seesaw', name: 'Cầu Bập Bênh Hàng Hóa', tag: 'Cân bằng', grad: 'from-cyan-400 to-teal-600', engine: 'standalone', thumbnail: 'cau-bap-benh-hang-hoa.png', file: 'src/games/offline/cargo-seesaw.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'rhythm-ring', name: 'Vòng Nhịp Ánh Sáng', tag: 'Phản xạ', grad: 'from-purple-400 to-indigo-600', engine: 'standalone', thumbnail: 'vong-nhip-anh-sang.png', file: 'src/games/offline/rhythm-ring.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Thêm tiếp tối 2026-11-30: kéo trượt các khối ra khỏi mép bảng cho trống.
  { id: 'clear-board', name: 'Dọn Sạch Bảng', tag: 'Logic', grad: 'from-lime-400 to-green-500', engine: 'standalone', thumbnail: 'don-sach-bang.png', file: 'src/games/offline/clear-board.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  // Thêm 2026-12-05: Nguyên đưa file "Đua Xe Đèo Dốc.html" (để ở
  // src/games/), đã chuyển vào src/games/offline/ với slug không dấu:
  // lái xe leo đèo dốc, giữ thăng bằng và về đích càng xa càng tốt.
  { id: 'dua-xe-deo-doc', name: 'Đua Xe Đèo Dốc', tag: 'Đua xe', grad: 'from-red-400 to-orange-500', engine: 'standalone', thumbnail: 'dua-xe-deo-doc.png', file: 'src/games/offline/dua-xe-deo-doc.html', type: 'play-to-learn', playMode: 'offline', version: 1 },

  // Thêm 2026-12-12: 10 game offline mới (hứng sao, né thiên thạch,
  // ghép bóng, đua thuyền giấy, trồng cây, bắt bướm, xếp gạch màu,
  // câu cá số, leo núi chữ, vườn thú mini).
  { id: 'star-catcher', name: "Hứng Sao", tag: "Phản xạ", grad: 'from-indigo-400 to-purple-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/nc2le9lchhwl5boilvd0.png', file: 'src/games/offline/star-catcher.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'meteor-dodge', name: "Né Thiên Thạch", tag: "Phản xạ", grad: 'from-indigo-500 to-slate-800', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/vybkrjmkbpcgq3jg2bcv.png', file: 'src/games/offline/meteor-dodge.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'shadow-match', name: "Ghép Bóng", tag: "Quan sát", grad: 'from-violet-400 to-purple-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/i8w70qcsfe3wpd5yhnh9.png', file: 'src/games/offline/shadow-match.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'paper-boat-race', name: "Đua Thuyền Giấy", tag: "Đua tốc độ", grad: 'from-sky-400 to-blue-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/fcfhtbxd2lf5dsdvx5da.png', file: 'src/games/offline/paper-boat-race.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'tree-grower', name: "Trồng Cây Xanh", tag: "Thiên nhiên", grad: 'from-green-400 to-emerald-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/fc9qs0hiqbzjizjgsqqs.png', file: 'src/games/offline/tree-grower.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'butterfly-net', name: "Bắt Bướm Vườn Hoa", tag: "Phản xạ", grad: 'from-pink-400 to-rose-500', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/dt3nld209jb3e2l7rth3.png', file: 'src/games/offline/butterfly-net.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'color-bricks', name: "Xếp Gạch Màu", tag: "Màu sắc", grad: 'from-orange-400 to-red-500', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/mqmoymz3rzwmimajpwic.png', file: 'src/games/offline/color-bricks.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'number-fishing', name: "Câu Cá Số", tag: "Tính nhẩm", grad: 'from-cyan-400 to-teal-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/y1oqzwmujy7olhuycotb.png', file: 'src/games/offline/number-fishing.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'letter-climb', name: "Leo Núi Chữ", tag: "Chữ cái", grad: 'from-amber-400 to-orange-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/vp3g9k4lb52z1pcmfdkl.png', file: 'src/games/offline/letter-climb.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'mini-zoo', name: "Vườn Thú Mini", tag: "Động vật", grad: 'from-lime-400 to-green-600', engine: 'standalone', thumbnail: 'https://res.cloudinary.com/rngywa06/image/upload/edu-game/icyl06jlcumsnacn0enj.png', file: 'src/games/offline/mini-zoo.html', type: 'play-to-learn', playMode: 'offline', version: 1 },

  // Thêm 2026-12-30: Nguyên add parkour công viên bánh kẹo (gom 8 sao,
  // leo tháp trung tâm) + rà soát thấy 3 file offline khác chưa khai báo.
  // Trường Học Ma Ám là kinh dị truy đuổi nên gắn minAge 13 + parentHidden
  // như các nội dung kinh dị khác.
  { id: 'congvienparkour', collection: 'parkour', name: 'Công Viên Parkour', tag: 'Parkour 3D · Cầu trượt, tháp nước, màn đỉnh cao & leo tháp', grad: 'from-pink-400 to-amber-500', engine: 'folder', thumbnail: 'cong-vien-parkour.svg', file: 'src/games/offline/congvienparkour/parkour/index.html', folder: 'src/games/offline/congvienparkour/parkour', type: 'play-to-learn', playMode: 'offline', version: 6 },
  { id: 'mewminigames', name: 'Mèo Mini Games', tag: 'Mini game', grad: 'from-pink-400 to-rose-500', engine: 'standalone', thumbnail: 'meo-mini-games.svg', file: 'src/games/offline/mewminigames.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'phithuyentrithuc', name: 'Phi Thuyền Tri Thức', tag: 'Phiêu lưu vũ trụ', grad: 'from-indigo-400 to-sky-600', engine: 'standalone', thumbnail: 'phi-thuyen-tri-thuc.svg', file: 'src/games/offline/phithuyentrithuc.html', type: 'play-to-learn', playMode: 'offline', version: 1 },
  { id: 'truong-hoc-ma-am', parentHidden: true, minAge: 13, content: 'horror-detective', name: 'Trường Học Ma Ám', tag: 'Kinh dị · Thoát hiểm', grad: 'from-zinc-900 to-emerald-900', engine: 'standalone', thumbnail: 'truong-hoc-ma-am.svg', file: 'src/games/offline/truong-hoc-ma-am.html', type: 'play-to-learn', playMode: 'offline', version: 1 },

  // School_mission KHÔNG thuộc offline — xem route /school-mission và src/games/school_mission/
];

export const offlineGameIds = OFFLINE_GAME_MANIFEST.map((g) => g.id);
// Game kinh dị/trinh thám gắn minAge 13: học sinh tiểu học (lớp 1–5),
// khách chưa đăng nhập và phụ huynh không thấy/không mở trực tiếp được.
// Giáo viên/admin giữ quyền xem trước để quản lý nội dung.
export const AGE_RESTRICTED_OFFLINE_GAME_IDS = new Set(
  OFFLINE_GAME_MANIFEST.filter((g) => Number(g.minAge) >= 13).map((g) => g.id),
);
export const PARENT_HIDDEN_OFFLINE_GAME_IDS = new Set(
  OFFLINE_GAME_MANIFEST.filter((g) => g.parentHidden).map((g) => g.id),
);
export const isAgeRestrictedOfflineGame = (id) => AGE_RESTRICTED_OFFLINE_GAME_IDS.has(resolveOfflineId(id));
export const isParentHiddenOfflineGame = (id) => PARENT_HIDDEN_OFFLINE_GAME_IDS.has(resolveOfflineId(id));
export const canAccessAgeRestrictedContent = (user) => ['teacher', 'admin'].includes(user?.role);
export const visibleOfflineGamesForUser = (user) => canAccessAgeRestrictedContent(user)
  ? OFFLINE_GAME_MANIFEST
  : OFFLINE_GAME_MANIFEST.filter((g) => !AGE_RESTRICTED_OFFLINE_GAME_IDS.has(g.id));

/**
 * id cũ → id hiện tại. Giữ link /offline/<id-cũ> và dữ liệu đã lưu mở được
 * sau khi đổi toàn bộ tên file game sang tiếng Anh viết thường.
 */
export const OFFLINE_GAME_ALIASES = {
  // Tên file gốc trước đây
  COIPhongLinh: 'spirit-realm',
  GenshinUIReplica: 'windland',
  // Excel: 'kids-spreadsheet',
  FindNumber: 'find-the-number',
  Labyrinth: 'labyrinth',
  MergeBlast: 'merge-and-blast',
  TempleRun2D: 'temple-run-2d',
  // Tên tiếng Việt trước đây
  // 'bang-tinh': 'kids-spreadsheet',
  'chem-trai-cay': 'fruit-slash',
  'hu-trai-cay': 'fruit-jar',
  'xep-khoi': 'color-blocks',
  'pha-gach': 'neon-brick-breaker',
  'nhay-xoay': 'spin-jump',
  'goc-thu-gian': 'relax-corner',
  'dap-sau-bo': 'bug-smash',
  'ghep-cap-vuon': 'garden-pairs',
  'sau-an-la': 'apple-worm',
  'nong-trai-moi': 'happy-farm',
  'vung-dat-gio': 'windland',
  'coi-phong-linh': 'spirit-realm',
  'parkour-tri-thuc-3d': 'first-person-parkour',
  'me-cung-tri-thuc': 'knowledge-maze',
  'leo-thap-may': 'cloud-tower-climb',
  'me-cung-kham-pha': 'discovery-maze',
  'parkour-tri-thuc': 'parkour-3d-pro',
  // Đổi tên file cho hợp quy ước slug tiếng Anh (2026-11-30)
  'sokoban-3d': 'crate-push-3d',
  'me-cung-vuot-ai': 'maze-quest',
};

export function resolveOfflineId(id) {
  return OFFLINE_GAME_ALIASES[id] || id;
}

export function findOfflineGame(id) {
  return OFFLINE_GAME_MANIFEST.find((g) => g.id === id) || null;
}

/** Bảng màu rèm dùng khi tự dựng metadata cho game mới. */
const FALLBACK_GRADS = [
  'from-red-400 to-rose-600', 'from-amber-400 to-orange-500', 'from-emerald-400 to-green-600',
  'from-sky-400 to-blue-500', 'from-violet-400 to-purple-600', 'from-teal-400 to-emerald-600',
  'from-pink-400 to-rose-500', 'from-indigo-400 to-blue-600',
];

/**
 * Giải mã entity HTML cơ bản.
 * <title> trong file game hay chứa "&amp;" "&mdash;" "&nbsp;"…
 * Không giải mã thì tên hiển thị lên UI sẽ lộ nguyên entity.
 */
function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&mdash;|&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&times;/gi, "×")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** "night-strike" → "Night Strike" */
function titleCase(id) {
  return String(id)
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Tự dựng metadata cho game mới chưa có trong manifest.
 *
 * Vì vậy copy file .html vào src/games/offline/ là chơi được ngay, không cần
 * sửa code. Muốn tên/màu đẹp thì chạy `npm run games:sync` để đưa nó
 * vào manifest, hoặc tự thêm dòng vào OFFLINE_GAME_MANIFEST.
 *
 * @param {string} id   id game (tên file không đuôi)
 * @param {string} html nội dung file, dùng để lấy <title>
 */
export function makeFallbackMeta(id, html = '') {
  const rawTitle = decodeEntities(String(html).match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "");
  const title = rawTitle && rawTitle.length > 1 ? rawTitle : titleCase(id);
  const name = (title.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim() || titleCase(id)).toLowerCase();
  const idx = Math.abs(hash(id)) % FALLBACK_GRADS.length;
  return {
    id,
    name,
    tag: 'offline',
    grad: FALLBACK_GRADS[idx],
    engine: 'single',
    file: `src/games/offline/${id}.html`,
    type: 'play-to-learn',
    playMode: 'offline',
    version: 1,
  };
}

/** Hash chuỗi → số nguyên, dùng để chọn màu ổn định theo id. */
function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}
