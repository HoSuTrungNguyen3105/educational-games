Yêu cầu nâng cấp trang #/school-mission sang phong cách Anime 2.5D
1. Mục tiêu
Thiết kế lại phần thế giới/game scene của trang #/school-mission theo phong cách Anime 2.5D, nhẹ nhàng, dễ thương và phù hợp với học sinh tiểu học.
Sử dụng ảnh tham chiếu Anime 2.5D đã upload làm định hướng hình ảnh (sân trường pastel, mascot ngôi sao vàng ở trung tâm, học sinh chibi xung quanh, tòa nhà trường có đồng hồ). Giữ lại tinh thần và nhận diện của nhân vật hiện tại, đặc biệt là mascot ngôi sao màu vàng đội mũ tốt nghiệp màu xanh.
Đây là yêu cầu nâng cấp giao diện và đồ họa trên trang hiện có, không xây dựng lại toàn bộ dự án.
2. Phạm vi thay đổi
Chỉ tập trung vào route: #/school-mission
Trước khi chỉnh sửa, hãy kiểm tra cấu trúc source code và xác định chính xác component, scene, asset và stylesheet đang được trang này sử dụng.
Không tự ý thay đổi các trang hoặc tính năng không liên quan.
3. Phong cách hình ảnh mong muốn
3.1. Phong cách tổng thể
Anime 2.5D, chibi, hoạt hình học đường.
Hình khối đơn giản, đường nét rõ ràng, màu sắc tươi sáng.
Ưu tiên cel-shading hoặc vật liệu có cảm giác minh họa.
Bóng đổ mềm, ánh sáng nhẹ, hạn chế hiệu ứng 3D chân thực.
Bảng màu pastel: xanh da trời, xanh lá, vàng, cam, hồng và trắng kem.
Tổng thể thân thiện, vui nhộn, giống một trò chơi phiêu lưu giáo dục.
3.2. Nhân vật chính
Giữ nhận diện mascot hiện tại:
Nhân vật hình ngôi sao năm cánh màu vàng.
Khuôn mặt dễ thương, mắt lớn, miệng cười.
Đội mũ tốt nghiệp màu xanh dương.
Tay và chân nhỏ, mang giày màu xanh.
Tạo hình chibi Anime 2.5D.
Yêu cầu bắt buộc về khung hình:
Luôn nhìn thấy toàn bộ cơ thể nhân vật từ đỉnh mũ đến đế giày.
Không crop đầu, tay, chân hoặc bàn chân.
Nhân vật đứng cân đối, có khoảng trống xung quanh.
Không để nhân vật bị giao diện nhiệm vụ hoặc thanh điều hướng che khuất.
Kích thước nhân vật đủ lớn để nhận diện nhưng không chiếm quá nhiều màn hình.
Nếu nhân vật có animation, cần giữ nguyên tỷ lệ và vị trí tương đối để không bị cắt khi chuyển động.
3.3. Học sinh phụ
Tạo hình học sinh tiểu học theo phong cách anime chibi.
Đầu hơi lớn, mắt rõ, biểu cảm vui vẻ.
Trang phục nhiều màu nhưng hài hòa.
Có thể có các hoạt động đi bộ, trò chuyện hoặc đi vào lớp.
Nhân vật phụ phải có đủ toàn thân khi xuất hiện trong vùng nhìn chính.
3.4. Môi trường trường học
Chuyển môi trường hiện tại sang dạng 2.5D đơn giản:
Sân trường sáng sủa, có lối đi ở trung tâm.
Tòa nhà trường học có cửa sổ, mái và đồng hồ.
Cây xanh tạo từ các khối tròn mềm mại.
Bồn hoa, thảm cỏ, đèn sân trường và các khu vực chức năng.
Bố cục có chiều sâu nhưng không cần mô hình 3D quá chi tiết.
Hạn chế texture nặng, phản chiếu phức tạp và hiệu ứng ánh sáng tốn tài nguyên.
4. Bố cục giao diện
Giữ lại bố cục và các chức năng hiện tại của trang.
4.1. Thanh thông tin phía trên
Giữ các thành phần đang có, bao gồm: nút Trang chủ; đồng hồ và lịch học; thanh năng lượng; nút Sân trường; số xu và kim cương; thông tin thú cưng và cấp độ. Có thể tinh chỉnh màu sắc, bo góc, đổ bóng và typography để phù hợp với phong cách Anime 2.5D.
4.2. Thanh điều hướng chức năng
Giữ các nút: Thời khóa biểu, Vườn trường, Thú cưng, Nhà ăn, Cài đặt, Thoát. Không làm mất sự kiện click, điều hướng hoặc trạng thái hoạt động hiện tại.
4.3. Bảng nhiệm vụ bên trái
Giữ nguyên dữ liệu và logic nhiệm vụ: tiêu đề Nhiệm vụ, điểm thưởng, tên nhiệm vụ, tiến độ hoàn thành, danh sách mục tiêu, trạng thái đã hoàn thành/chưa hoàn thành. Chỉ thay đổi phần trình bày nếu cần. Không hardcode dữ liệu mẫu thay cho dữ liệu thật.
4.4. Khu vực sân trường
Mascot ngôi sao là nhân vật chính ở khu vực trung tâm hoặc gần trung tâm.
Học sinh phụ xuất hiện ở phía sau hoặc hai bên.
Lối đi và kiến trúc tạo cảm giác có chiều sâu.
Các điểm tương tác như cổng trường cần dễ nhận biết.
Không để chữ hoặc banner quan trọng che mặt và toàn thân mascot.
4.5. Nhãn tên nhân vật (yêu cầu riêng của chủ dự án)
Chữ tên phía trên đầu nhân vật phải nhỏ gọn và hiện đủ toàn bộ tên (ví dụ "Quản trị hệ thống" không được bị cắt hai đầu như hiện tại).
5. Yêu cầu kỹ thuật
Giữ nguyên stack hiện tại. Không đổi framework, ngôn ngữ, thư viện hoặc kiến trúc dự án nếu không thực sự cần thiết.
Tái sử dụng component, asset và logic hiện có khi phù hợp.
Không xóa hoặc làm hỏng các chức năng nhiệm vụ, điều hướng, lịch học, năng lượng, tiền thưởng và tương tác nhân vật.
Không tạo một trang demo riêng thay thế trang thật.
Nếu cần thêm asset, đặt đúng thư mục asset hiện tại và sử dụng đường dẫn tương thích với cấu trúc dự án.
Nếu dùng mô hình 3D, ưu tiên giảm polygon, vật liệu đơn giản và animation nhẹ.
Nếu dùng sprite hoặc ảnh nhân vật, cần bảo đảm ảnh có nền trong suốt khi đặt lên scene và không bị viền nền ngoài ý muốn.
Không tải asset bên ngoài không rõ nguồn gốc hoặc thêm dependency lớn nếu chưa cần thiết.
Giữ khả năng responsive; trên màn hình nhỏ cần ưu tiên vùng nhìn nhân vật và không để các bảng giao diện che toàn bộ scene.
Tránh tạo quá nhiều đối tượng, animation hoặc hiệu ứng gây giảm FPS.
6. Hiệu năng và khả năng hiển thị
Scene phải tải nhanh và chạy ổn định trên máy tính cấu hình phổ thông.
Giảm chi tiết hình học, texture và hiệu ứng không cần thiết.
Hạn chế shadow động và ánh sáng thời gian thực.
Ưu tiên animation đơn giản, có thể tái sử dụng.
Không để nhân vật nhấp nháy, xuyên vật thể hoặc biến dạng khi di chuyển.
Kiểm tra ở độ phân giải desktop phổ biến và màn hình laptop.
7. Những điều không được làm
Không chuyển sang phong cách 3D chân thực hoặc đồ họa quá nặng.
Không thay mascot ngôi sao bằng một nhân vật hoàn toàn khác.
Không biến mascot thành ảnh chân dung hoặc chỉ hiển thị nửa người.
Không crop mất chân, giày hoặc mũ của nhân vật.
Không xóa bảng nhiệm vụ hoặc các nút chức năng hiện có.
Không thay đổi logic tính điểm, tiến độ nhiệm vụ, phần thưởng hoặc dữ liệu người dùng.
Không chỉnh sửa các route khác ngoài phạm vi được yêu cầu.
Không viết lại toàn bộ dự án khi chỉ cần nâng cấp một scene.
8. Quy trình thực hiện
Bước 1: Khảo sát — Tìm route #/school-mission; xác định component chính đang render scene; xác định công nghệ đồ họa đang sử dụng (CSS, Canvas, Three.js, React Three Fiber hoặc công nghệ khác); xác định asset của mascot, học sinh, trường học và các thành phần giao diện; kiểm tra các chức năng và event handler đang hoạt động.
Bước 2: Lập phương án — Chọn cách chuyển đổi phù hợp với công nghệ hiện có; tái sử dụng mascot hiện tại hoặc thay asset theo đúng nhận diện; thiết kế scene 2.5D theo ảnh tham chiếu; xác định tỷ lệ và vùng an toàn để nhân vật luôn hiển thị toàn thân.
Bước 3: Triển khai — Chỉnh sửa trực tiếp component và asset liên quan đến school-mission; giữ nguyên dữ liệu, logic và hành vi hiện tại; tối ưu bố cục scene và giao diện; bổ sung animation nhẹ nếu phù hợp.
Bước 4: Kiểm thử — Mở trực tiếp route #/school-mission và xác nhận:
Trang tải thành công, không có lỗi console nghiêm trọng.
Scene hiển thị theo phong cách Anime 2.5D.
Mascot ngôi sao vàng đội mũ tốt nghiệp vẫn đúng nhận diện.
Mascot luôn hiển thị đủ đầu, thân, tay, chân và giày.
Học sinh phụ không bị crop bất thường.
Bảng nhiệm vụ hiển thị đầy đủ và tiến độ vẫn chính xác.
Các nút điều hướng vẫn hoạt động.
Các chức năng hiện tại không bị mất.
Scene không che khuất giao diện quan trọng.
Hiệu năng ổn định, không giật lag bất thường.
9. Tiêu chí nghiệm thu
Kết quả đạt yêu cầu khi:
Trang #/school-mission mang phong cách Anime 2.5D rõ ràng, không còn cảm giác 3D quá chi tiết.
Nhân vật chính vẫn là mascot ngôi sao vàng đội mũ tốt nghiệp xanh.
Toàn thân mascot luôn nhìn thấy được trong khung hình.
Sân trường có chiều sâu, màu sắc tươi sáng và phù hợp với học sinh tiểu học.
Giao diện nhiệm vụ và toàn bộ chức năng cũ vẫn hoạt động.
Thay đổi được tích hợp trực tiếp vào dự án hiện tại, không phải bản demo độc lập.
Ưu tiên cao nhất: Giữ đúng nhân vật mascot, hiển thị toàn thân và giảm độ phức tạp đồ họa theo phong cách Anime 2.5D.

PHỤ LỤC KỸ THUẬT (kết quả khảo sát code thực tế — Muse, 2026-12-01)
Phần này không nằm trong yêu cầu gốc; đây là bản đồ code có sẵn để người/AI thực hiện không phải khảo sát lại từ đầu.
A. Kiến trúc trang
Route #/school-mission → src/pages/SchoolMissionPage.jsx: trang React nhúng game qua iframe srcdoc, tự inline toàn bộ file JS/CSS của game theo thứ tự cố định (SCRIPT_ORDER) và chèn <base href> + cấu hình window.__SCHOOL_CONFIG__ trước js/schedule.js.
Mã nguồn game: src/games/school_mission/ gồm School_mission.html, js/*.js (script thường, biến toàn cục — không module/bundler), css/style.css, data/ (questions.js, schedule.js).
Logic game chạy trên hệ tọa độ 2D (bản đồ pixel); lớp vẽ có 2 renderer:
3D (chính): js/world3d.js — three.js r128 (CDN cdnjs), MeshLambertMaterial + HemisphereLight/DirectionalLight, camera bám sau lưng nhân vật (yaw/pitch/dist trong frame()), nhãn chữ là THREE.Sprite vẽ từ canvas texture qua hàm sign().
2D (dự phòng khi không có WebGL/three.js): js/render.js + js/characters.js (canvas 2D). Nhân vật chính ở 2D dùng ảnh public/edu_character.png; ở 3D là model dựng bằng khối trong makeStarPlayer() (sao extrude + mũ tốt nghiệp + ba lô), học sinh phụ ở makeKid().
Đổi cảnh (sân/hành lang/tầng 2/lớp học/nhà ăn): hàm buildOut/buildHall/buildRoom/buildCanteen trong world3d.js; dữ liệu phòng ở RM/DX trong js/config.js.
B. Gốc lỗi nhãn tên (đã có bản vá ở PR #192 — nếu PR đó chưa merge thì làm lại theo mô tả này)
Hàm sign() vẽ tên lên canvas cố định 256×88px, cỡ chữ 46px: tên dài như "Quản trị hệ thống" rộng ~430px → bị cắt mất cả hai đầu; sprite cao 0.62 đơn vị thế giới nên chữ rất to.
Cách vá đã kiểm chứng: canvas nhãn tên 512×96, sprite cao 0.44, và trong sign() thêm tự co cỡ chữ theo measureText cho vừa bề ngang canvas (áp dụng cho mọi biển chữ). Tên học sinh phụ/giáo viên dùng chung đường này.
C. Hai chi tiết từng bị chôn trong tường (đã vá ở PR #192)
Cửa sổ 2 dãy nhà trường đặt ở zS - .1 (nằm trong tường, không bao giờ hiện) → phải là zS + .07.
Banner "TRƯỜNG TIỂU HỌC VUI VẺ" đặt sprite ở zS - .25 (sau mặt tường) → phải là zS + .3. Mặt đồng hồ tháp là khối cầu lồi ra tới zS + .7.
D. Hành vi vào game & thời khóa biểu (đã sửa ở PR riêng, đừng phá)
Vào game: nhân vật xuất hiện ở sân trường trước cổng trường (sc="out", tọa độ mặc định trong js/state.js). Game không còn tự dịch chuyển học sinh vào lớp khi tới giờ (trước đây tickSchedule() trong js/schedule.js gọi go("room", ...) — đã gỡ).
Khi tới giờ học/thi theo TKB: questWaypoint() trong js/ui.js ưu tiên chỉ mũi tên vào đúng lớp của tiết hiện tại (qua cổng → cầu thang → cửa lớp → chỗ giáo viên); học sinh tự đi theo, vào đúng lớp và ngồi vào bàn thì PEND (js/world.js) tự bắt đầu bài học/thi. Nút "Vào học ngay" trong modal Thời khóa biểu là hành động chủ động bấm mới dịch chuyển — giữ nguyên.
Đừng thêm lại cơ chế tự teleport theo giờ học.
E. Lưu ý khác
Hiện tượng camera ở hành lang tầng 1 có lúc rất sát nhân vật (hình sao bị cắt góc) là lỗi có từ trước ở camera hành lang, không liên quan đợt restyle.
Toàn bộ thay đổi đồ họa nên giới hạn trong js/world3d.js (+ js/render.js/js/characters.js nếu muốn đồng bộ bản 2D) và css/style.css cho phần HUD; tránh đụng logic ở js/world.js, js/schedule.js, js/ui.js, js/state.js.