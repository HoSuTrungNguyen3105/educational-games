# MANIFEST — Gói sprite 2D EduPlay (chạy đêm 2026-12-09)

Style chuẩn: flat vector kiểu SVG của Nguyên (bản ninja v2 đã duyệt). Mọi bundle nhân vật/pet gồm: metadata.json + sheets (idle/walk/jump) + frames PNG + viewer/ (mở viewer/index.html là xem chuyển động, chạy cả bằng file://).


## Trang thư viện gộp (MỞ ĐẦU TIÊN)
- `index.html` ở thư mục gốc của gói: mở lên là thấy TẤT CẢ nhân vật (80 avatar + 13 pet). Chọn nhân vật ở cột trái để xem chuyển động idle/walk/jump; cột phải bấm trang phục để MẶC THỬ ngay trên sân khấu (đổi món, cởi hết, áo/váy loại trừ nhau).
- MỌI body đều có Bản 1 và Bản 2: chọn một nhân vật rồi bấm "So sánh Bản 1 / Bản 2" để xem hai bản chạy cạnh nhau.
- Outfit trong index là bản 2 đã căn theo khung người chuẩn (thư mục outfits_v2fit/): mỗi món được co về đúng vùng mặc của slot trên canvas 900×900 nên đội/đeo/mặc đúng chỗ. Bản outfit thô chưa căn (outfits_v2/) giữ ở workspace, không đóng vào ZIP cho nhẹ.

## Bản 2 (bổ sung 2026-12-09 trưa)
- 39/39 body có thêm bản 2 trong characters/<id>_v2/ — cùng cấu trúc người/mặt như ninja bản 2 (tỉ lệ đầu ~30%, cùng hệ mặt, dáng đứng thẳng), chỉ thay trang phục theo SVG gốc.
- 94/94 outfit bản 2 trong outfits_v2fit/ (đã căn vị trí) — avatar 76 + pet 18.
- Ca dự phòng bản 2: superman_v2 và mermaid_v2 (cả 3 pose bị tool từ chối → master đứng thay), snowman_v2 (blink thay bằng master; walk/jump thật).

## Bản 3 (bổ sung 2026-12-09 trưa — kiến trúc người gốc + lớp)
- Người gốc: `characters/base_boy/` + `characters/base_girl/` — một người duy nhất mỗi giới, sửa từ ảnh ninja bản 2 (áo thun trắng + quần short, không phụ kiện), là chuẩn tỉ lệ/hệ mặt cho toàn bộ bản 3. Ảnh gốc ở thư mục base/ kèm bản đăng ký 900×900.
- 39/39 body bản 3 trong characters/<id>_v3/: nhân vật người = sửa trực tiếp trên người gốc (chỉ thay tóc + trang phục theo SVG gốc); sinh vật = vẽ cùng style. superman_v3 + mermaid_v3 lần này đủ cả 3 pose thật.
- 76/76 outfit avatar bản 3 trong outfits_v3/kid/<slot>/: mỗi món vẽ lên người gốc rồi tách lớp bằng hiệu ảnh (tools/extract_layer.py) — lớp nằm đúng từng pixel trên canvas 900×900, phủ lên là khớp. Index mặc thử đang dùng lớp này (ảnh nút bấm dùng bản outfits_v2fit cho dễ nhìn).
- Giới hạn: lớp tóc là lớp cộng — kiểu tóc ngắn hơn tóc dài của người gốc bé gái không xoá được tóc dài bên dưới khi phủ.
- Vá 2026-12-09 chiều (theo phản hồi của Nguyên): (1) toàn bộ 76 lớp outfit đã lọc lại theo cụm liên thông — bỏ hết mảnh vẽ lại rác (vệt tóc/nét thừa) mà bước tách lớp trước còn giữ; (2) index có "động cơ đi theo": mỗi frame, lớp trang phục được co/dời theo khung người của frame đó nên nhân vật nhảy/đi thì đồ đi theo, và đồ tự co theo tỉ lệ của nhân vật đang mặc (trên Người Gốc khớp từng pixel; lớp đi theo chuyển động tổng thể của thân, không uốn theo từng khớp tay/chân khi đổi pose).

## Tổng kết
- Body avatar: 39 bản 1 + 39 bản 2 + 39 bản 3 + ninja_v1 + ninja_v2 + 2 người gốc (121 thư mục trong characters/)
- Pet: 13/13 bundle trong pets/ (chưa có bản 2)
- Trang phục avatar: 76/76 PNG trong outfits/kid/<slot>/ (bản 1) + 76 bản 2 đã căn trong outfits_v2fit/kid/
- Trang phục pet: 18/18 PNG trong outfits/pet/<slot>/ (bản 1) + 18 bản 2 đã căn trong outfits_v2fit/pet/

## Lưu ý chất lượng
- superman: master vẽ theo đúng SVG của Nguyên (không dùng tên thương hiệu); cả 3 frame pose bị tool ảnh từ chối theo chính sách nên đã thay bằng master theo luật dự phòng — idle/walk/jump vẫn chạy nhưng pose là bản tĩnh biến đổi nhẹ.
- mermaid: frame walk/jump bị tool ảnh từ chối (chính sách) nên thay bằng master; frame blink là pose thật.
- Nhân vật có mảng xanh lá/xanh ngọc lớn được tách nền bằng keyer v2 (theo khoảng cách màu) để không bị ăn mất trang phục xanh.

## Body avatar (characters/<id>/)
- body_01
- body_girl_01
- body_rider_01
- body_superman_01
- body_kaiju_01
- body_ghost_01
- body_popstar_01
- body_dragon_01
- body_astronaut_01
- body_robot_01
- body_pirate_01
- body_vampire_01
- body_doctor_01
- body_firefighter_01
- body_teacher_01
- body_police_01
- body_chef_01
- body_pilot_01
- body_prince_01
- body_princess_01
- body_knight_01
- body_witch_01
- body_fairy_01
- body_skeleton_01
- body_snowman_01
- body_santa_01
- body_ghost_halloween_01
- body_mermaid_01
- body_werewolf_01
- body_elf_01
- body_genie_01
- body_dino_01
- body_alien_01
- body_cyborg_01
- body_samurai_01
- body_cowboy_01
- body_artist_01
- body_scientist_01
- body_ballerina_01

## Pet (pets/<id>/)
- dog
- cat
- rabbit
- hamster
- panda
- fox
- nebula
- kitsune
- slime
- dragon
- astrobun
- jelly
- dracat

## Trang phục avatar (outfits/kid/<slot>/<id>.png)
- hair/hair_01
- hair/hair_02
- hair/hair_03
- hair/hair_04
- hair/hair_05
- hair/hair_06
- hair/hair_07
- hair/hair_08
- hair/hair_09
- hair/hair_10
- hair/hair_11
- hair/hair_12
- hair/hair_13
- hair/hair_14
- hat/hat_01
- hat/hat_02
- hat/hat_03
- hat/hat_04
- hat/hat_05
- hat/hat_06
- hat/hat_07
- hat/hat_08
- hat/hat_09
- hat/hat_10
- hat/hat_11
- hat/hat_12
- glasses/glasses_01
- glasses/glasses_02
- glasses/glasses_03
- glasses/glasses_04
- glasses/glasses_05
- glasses/glasses_06
- glasses/glasses_07
- glasses/glasses_08
- acc/acc_01
- acc/acc_02
- acc/acc_03
- acc/acc_04
- acc/acc_05
- acc/acc_06
- acc/acc_07
- acc/acc_08
- acc/acc_09
- acc/acc_10
- acc/acc_11
- acc/acc_12
- acc/acc_13
- pants/jeans
- pants/black
- pants/khaki
- pants/redshort
- pants/skirt_pink
- pants/skirt_mint
- pants/gi_pants
- pants/jeans_cuff
- pants/sport_shorts
- pants/overalls
- shoes/white
- shoes/red
- shoes/blue
- shoes/black
- shoes/pink
- shirt/gi_orange
- shirt/uniform
- shirt/hoodie
- shirt/astro
- shirt/tee_star
- shirt/tee_dino
- dress/princess
- dress/sailor
- dress/jean_dress
- shoes/martial
- shoes/glow
- shoes/hero_boots
- shoes/doll
- shoes/sandals

## Trang phục pet (outfits/pet/<slot>/<id>.png)
- shirt/red
- shirt/blue
- shirt/yellow
- shirt/green
- shirt/pink
- shirt/stripe
- glasses/round
- glasses/square
- glasses/sun
- glasses/heart
- hat/party
- hat/crown
- hat/beanie
- hat/chef
- hat/flower
- neck/bow
- neck/scarf
- neck/bell

## Cách đưa vào EduPlay
1. Nhân vật/pet: chép thư mục bundle vào public/sprites/characters/<id>/ rồi đăng ký id trong src/lib/spriteCharacters.js (finish: "hd"), thêm id vào SPRITE_CHARACTER_IDS ở src/games/_shared/lib/dressUpAvatarData.js và allowlist ở server/src/lib/outfitCatalog.js.
2. Trang phục: các PNG là asset lớp phủ trong suốt theo đúng slot hiện tại (hair/hat/glasses/acc/pants/shoes/shirt/dress cho avatar; shirt/glasses/hat/neck cho pet) — gắn vào catalog mặc đồ khi nối hệ sprite vào trang tuỳ chỉnh.
3. Kiểm tra nhanh từng nhân vật: mở <bundle>/viewer/index.html.- Vá 3.1 (2026-12-09 chiều): 76 lớp outfit bản 3 đã làm sạch bằng `tools/clean_layers_v31.py` — lọc mật độ bỏ viền bóng ma, lớp tóc/mũ cắt elip mặt bỏ mảnh mặt vẽ lại, 13 phụ kiện thay bằng ảnh món thuần đặt đúng vị trí cầm/đeo (bản lớp gốc giữ ở workspace `out/outfits_v3_raw/`, không đóng ZIP). Index: áo choàng/cánh (acc_06/07/08) vẽ dưới nhân vật. Kết quả: chọn nhân vật nào thì nhân vật đó mặc/cầm đúng món, không còn hình người gốc đè lên nhân vật khác; nhảy/đi thì món đi theo như trước.
