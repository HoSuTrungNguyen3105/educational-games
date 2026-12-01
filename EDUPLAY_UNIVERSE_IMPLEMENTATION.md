# EduPlay Universe --- Implementation Plan

**Mục tiêu:** Mở rộng EduPlay thành một thế giới học tập tương tác
(EduPlay Universe) theo hướng kết hợp nền tảng giáo dục, thế giới mở và
mạng xã hội học đường; ưu tiên Quest, Character, Social, World Map và
AI.

**Nguyên tắc bắt buộc** - Phát triển trên codebase hiện tại; không viết
lại ứng dụng, không đổi ngôn ngữ, framework, database hay backend. - Giữ
nguyên và tái sử dụng các tính năng/game đang hoạt động. Không thay thế
School Mission hoặc các game hiện có. - Backend hiện tại là
Express/Node, MongoDB và Socket.IO; frontend React/Vite. - Các đề xuất
schema/API dưới đây là thiết kế bổ sung, không khẳng định chúng đã tồn
tại trong repo. - Ưu tiên an toàn trẻ em: không mở rộng chat tự do thiếu
kiểm duyệt; giữ các cơ chế phụ huynh/phê duyệt hiện có. - Chia nhỏ thành
PR/commit độc lập; mỗi giai đoạn phải chạy được và có kiểm thử.

------------------------------------------------------------------------

## 1. Tóm tắt kiến trúc hiện trạng đã quan sát

  ---------------------------------------------------------------------------------------------
  Khu vực                 Thành phần hiện có                            Hướng tích hợp
  ----------------------- --------------------------------------------- -----------------------
  Frontend                React/Vite; `src/App.jsx`, `src/main.jsx`     Thêm hub/route và
                                                                        component mới, theo
                                                                        convention hiện tại

  Backend                 Express/Node trong `server/`                  Bổ sung route/service
                                                                        vào backend hiện tại

  Database                MongoDB                                       Mở rộng collection có
                                                                        kiểm soát,
                                                                        migration/index rõ ràng

  Realtime                Socket.IO                                     Chỉ dùng cho
                                                                        presence/thông báo/sự
                                                                        kiện cần realtime

  School Mission          `src/pages/SchoolMissionPage.jsx`;            Giữ nguyên game; World
                          `src/games/school_mission/`                   Map chỉ liên kết tới
                                                                        game

  Quest / Daily Tasks     `src/pages/user/DailyTasksPage.jsx`;          Chuẩn hóa event và
                          `server/src/services/taskEngineService.js`;   reward trước khi mở
                          `taskDefaults.js`; routes `dailyTasks.js`,    rộng quest
                          `tasks.js`, `gameEvents.js`                   

  Character / Inventory   `InventoryPage.jsx`, `StorePage.jsx`,         Tái sử dụng avatar,
                          `PetWardrobePage.jsx`, `PetPage.jsx`;         inventory, pet và
                          `src/components/avatar/`;                     catalog
                          `server/src/routes/avatar.js`,                
                          `avatarRenderer.js`, `outfitCatalog.js`       

  Social                  `FindFriendsScreen.jsx`,                      Kết nối bạn bè/hoạt
                          `ConversationListScreen.jsx`,                 động vào World; không
                          `DMChatScreen.jsx`, `LeaderboardPage.jsx`;    tạo hệ chat song song
                          routes `friends.js`, `chat.js`,               
                          `conversations.js`, `gameInvites.js`          

  AI                      `src/services/aiApi.js`;                      Nâng cấp thành AI
                          `AiLearningAnalysisPage.jsx`;                 Learning Companion dựa
                          `AiStudentAnalysisPage.jsx`;                  trên ngữ cảnh học tập
                          `server/src/routes/ai.js`;                    
                          `aiBackendService.js`, `aiChatContext.js`,    
                          `heatmapService.js`, `remediationService.js`  

  World                   `src/games/school_mission/js/world.js`,       Đây là world bên trong
                          `world3d.js`, `characters.js`, `scenes.js`    School Mission, chưa
                                                                        phải bản đồ hub tổng
                                                                        thể
  ---------------------------------------------------------------------------------------------

**Lưu ý:** Đây là inventory tĩnh từ ZIP được cung cấp, không phải kết
quả chạy ứng dụng hoặc kiểm thử production. Trước khi sửa, cần mở đúng
file trong branch hiện tại để xác nhận nội dung mới nhất và convention
thực tế.

------------------------------------------------------------------------

## 2. Trải nghiệm sản phẩm mục tiêu

### 2.1 Home / Universe Hub

Một màn hình tổng quan đóng vai trò cổng vào thế giới EduPlay: - Hồ sơ
nhân vật, cấp độ, XP và Coin (lấy từ nguồn dữ liệu hiện có). - Quest
đang làm và nút tiếp tục. - Lối tắt đến School Mission và các game hiện
có. - Điểm đến trên World Map. - Hoạt động bạn bè ở mức an toàn, có
quyền riêng tư. - Gợi ý học tập từ AI Companion, không tự ý công khai dữ
liệu học tập.

### 2.2 World Map 2.5D

Tạo một bản đồ tổng thể mới, phong cách 2.5D thân thiện học sinh: - Các
khu vực: Cổng trường, Thư viện tri thức, Quảng trường, Khu trò chơi,
Phòng sáng tạo, Khu nhiệm vụ. - Mỗi điểm đến liên kết đến route/tính
năng hiện có hoặc route mới đã được triển khai. - Trạng thái mở khóa dựa
trên điều kiện server-side; frontend không tự quyết định phần thưởng. -
Hỗ trợ màn hình nhỏ, bàn phím, trạng thái loading/error và reduced
motion. - Không nhúng lại toàn bộ School Mission vào World Map; chỉ điều
hướng đến game.

### 2.3 Quest System

Quest là lớp nhiệm vụ thống nhất, tận dụng Daily Tasks/task engine hiện
có: - DAILY, WEEKLY, TOTAL và quest theo chủ đề/sự kiện. - Điều kiện
tiến độ dựa trên event có schema thống nhất. - Reward gồm XP/Coin và các
vật phẩm hợp lệ trong inventory hiện tại. - UI hiển thị tiến độ, điều
kiện, trạng thái hoàn thành và trạng thái nhận thưởng. - Người dùng
không được tự gửi số XP/Coin muốn nhận. - Mọi claim phải idempotent và
được kiểm tra ở server.

### 2.4 Character Evolution

Tận dụng avatar nhiều lớp, inventory, store và pet: - Hồ sơ nhân vật:
avatar, level, XP, danh hiệu, vật phẩm đang trang bị. - Trang phục/phụ
kiện mở khóa qua store hoặc quest. - Pet có cấp độ/trạng thái riêng nếu
hệ thống hiện tại hỗ trợ. - Mascot của School Mission vẫn là nhân vật
trong game; không tự động hợp nhất với avatar tài khoản. - Chỉ server
xác nhận quyền sở hữu, giá và trạng thái trang bị.

### 2.5 Social World

Tạo cảm giác có cộng đồng nhưng ưu tiên bảo vệ học sinh: - Bạn bè, lời
mời chơi game và hoạt động nhóm dựa trên tính năng sẵn có. - Presence
chỉ hiển thị theo cài đặt/quyền riêng tư. - Leaderboard có phạm vi phù
hợp (lớp/nhóm/bạn bè) và không lộ dữ liệu nhạy cảm. - Không triển khai
chat công khai hoặc tìm kiếm người lạ không kiểm soát. - Tái sử dụng
block, parent approval và các kiểm soát hiện có; mọi thay đổi chính sách
cần được rà soát.

### 2.6 AI Learning Companion

AI hỗ trợ học tập, không thay thế giáo viên: - Gợi ý nhiệm vụ tiếp theo
dựa trên kỹ năng cần luyện. - Giải thích phù hợp khối lớp/cấp học. - Đề
xuất bài luyện tập và phản hồi mang tính khích lệ. - Dùng
service/context/analytics hiện có; tránh tạo pipeline AI thứ hai không
cần thiết. - Không đưa thông tin cá nhân hoặc dữ liệu học tập của học
sinh vào prompt nếu không cần thiết. - Có giới hạn nội dung, rate limit,
timeout, logging an toàn và fallback khi AI lỗi. - AI không tự cấp
Coin/XP, không tự thay đổi hồ sơ hoặc đưa quyết định kỷ luật.

------------------------------------------------------------------------

## 3. Kiến trúc mục tiêu

``` text
React/Vite UI
  ├── Universe Hub
  ├── World Map 2.5D
  ├── Quest UI ───────────────┐
  ├── Character UI ──────────┤
  ├── Social UI ─────────────┤
  └── AI Companion UI ───────┤
                             ▼
Existing Express API / Auth / Validation
  ├── Quest & Event services
  ├── Reward / Wallet integration
  ├── Character / Inventory integration
  ├── Friends / Safety integration
  ├── World configuration
  └── AI learning services
                             ▼
                         MongoDB
                             ▲
                     Socket.IO (selective)
```

**Ranh giới quan trọng** 1. Frontend chỉ hiển thị trạng thái và gửi ý
định; backend xác thực quyền và tính toán kết quả. 2. Event từ game phải
có `eventId` ổn định để chống xử lý trùng. 3. Reward claim phải có
transaction hoặc cơ chế idempotency tương đương. 4. Socket.IO chỉ phát
thông tin đã được server xác thực; không dùng socket làm nguồn dữ liệu
chuẩn. 5. Dùng collection/service hiện có nếu phù hợp; không tạo
collection mới chỉ vì tên module mới.

------------------------------------------------------------------------

## 4. Thiết kế dữ liệu bổ sung (đề xuất, cần đối chiếu schema hiện tại)

Không tạo các collection dưới đây nếu repo đã có cấu trúc tương đương.
Trước khi triển khai phải kiểm tra model, indexes, dữ liệu thực tế và
quy ước naming.

### 4.1 `world_locations` (cấu hình điểm đến)

``` json
{
  "_id": "library",
  "title": "Thư viện tri thức",
  "description": "Khám phá kiến thức và bài luyện tập",
  "route": "/library",
  "icon": "book-open",
  "sortOrder": 20,
  "unlockRule": null,
  "isActive": true
}
```

Không lưu trạng thái mở khóa theo client. Nếu điểm đến phụ thuộc người
dùng, backend tính từ tiến độ đã xác thực.

### 4.2 `quest_definitions` (nếu task engine hiện tại chưa đáp ứng)

``` json
{
  "_id": "daily_reading_01",
  "title": "Đọc và khám phá",
  "description": "Hoàn thành một hoạt động đọc",
  "category": "LEARNING",
  "period": "DAILY",
  "eventType": "LESSON_COMPLETED",
  "target": 1,
  "rewards": { "xp": 20, "coins": 10 },
  "isActive": true,
  "version": 1
}
```

### 4.3 `user_quest_progress` (nếu chưa có nơi lưu phù hợp)

``` json
{
  "userId": "USER_ID",
  "questId": "daily_reading_01",
  "periodKey": "2026-12-01",
  "progress": 0,
  "status": "IN_PROGRESS",
  "claimedAt": null,
  "updatedAt": "2026-12-01T00:00:00.000Z"
}
```

Unique index đề xuất: `{ userId: 1, questId: 1, periodKey: 1 }`.

### 4.4 `processed_game_events` (chỉ khi `task_events` hiện tại chưa đủ)

``` json
{
  "eventId": "UUID",
  "userId": "USER_ID",
  "eventType": "LESSON_COMPLETED",
  "source": "EDUPLAY_GAME",
  "processedAt": "2026-12-01T00:00:00.000Z"
}
```

Unique index đề xuất: `{ eventId: 1 }`. Cần xác định eventId được tạo ở
client hay server; server phải kiểm tra quyền sở hữu và tính hợp lệ của
event.

**Không thiết kế lại wallet/inventory** nếu đã có service chuẩn. Reward
phải gọi đúng service đang quản lý số dư.

------------------------------------------------------------------------

## 5. API mục tiêu (đề xuất, cần kiểm tra route hiện có trước khi thêm)

Tên endpoint là gợi ý, không được tạo trùng với endpoint hiện tại.

  ----------------------------------------------------------------------------------------
  Method                  Endpoint gợi ý                           Mục đích
  ----------------------- ---------------------------------------- -----------------------
  GET                     `/api/v1/world/map`                      Lấy danh sách điểm đến
                                                                   và trạng thái mở khóa

  GET                     `/api/v1/quests`                         Lấy quest khả dụng và
                                                                   tiến độ

  POST                    `/api/v1/game-events`                    Gửi event đã xác thực
                                                                   từ game

  POST                    `/api/v1/quests/:questId/claim`          Nhận reward theo cơ chế
                                                                   idempotent

  GET                     `/api/v1/character/me`                   Lấy hồ sơ nhân vật tổng
                                                                   hợp

  PATCH                   `/api/v1/character/equipment`            Thay đổi trang bị sau
                                                                   khi kiểm tra sở hữu

  GET                     `/api/v1/social/activity`                Lấy hoạt động bạn bè
                                                                   trong phạm vi cho phép

  POST                    `/api/v1/ai/companion/recommendations`   Gợi ý học tập có kiểm
                                                                   soát
  ----------------------------------------------------------------------------------------

Mỗi API cần: - Authentication và authorization theo user. - Validate
body/query/params bằng thư viện đang dùng trong repo. - Giới hạn kích
thước payload và rate limit phù hợp. - Chuẩn hóa response/error theo
convention hiện tại. - Log không chứa token, secret hoặc dữ liệu nhạy
cảm. - Test quyền truy cập chéo user (IDOR), input không hợp lệ và
retry.

------------------------------------------------------------------------

## 6. Các rủi ro kỹ thuật cần xử lý trước khi mở rộng

### P0 --- Reward claim và event idempotency

Trong phần code đã rà soát, luồng claim có dấu hiệu kiểm tra
`claimed: false`, sau đó update nhưng chưa thấy xử lý kết quả
`modifiedCount` trước khi cộng XP/Coin. Đây là rủi ro tiềm tàng khi có
request đồng thời hoặc retry; cần mở file đầy đủ và xác nhận trước khi
sửa.

Yêu cầu: - Atomic conditional update; chỉ request thắng mới được cấp
reward. - Nếu có MongoDB transaction, cập nhật trạng thái claim và
wallet trong cùng transaction. - Nếu không có transaction, dùng
ledger/idempotency key và quy trình phục hồi nhất quán. - Unique index
cho eventId/claim key. - Kiểm thử hai request claim đồng thời: chỉ một
lần nhận thưởng. - Kiểm thử retry sau timeout: response có thể trả lại
kết quả đã xử lý nhưng không cấp thưởng lần hai.

### P0 --- Event pipeline trùng lặp

`gameEvents.js` được ghi nhận đang gọi cả legacy `processEvent()` và
`processTaskEvent()`. Cần xác định mục đích từng pipeline, event nào
được xử lý ở đâu, rồi chọn một nguồn sự thật hoặc adapter có kiểm soát.
Không xóa legacy path trước khi kiểm tra tất cả caller và dữ liệu phụ
thuộc.

### P1 --- Trạng thái server là nguồn chuẩn

Không tin XP/Coin/level/reward từ payload client. Server tự tính dựa
trên event hợp lệ và dữ liệu tiến độ.

### P1 --- An toàn Social

Rà soát parent approval, block, quyền chat, báo cáo nội dung, giới hạn
kết bạn và quyền riêng tư trước khi thêm tính năng cộng đồng.

### P1 --- Bí mật môi trường

ZIP đã được ghi nhận có `.env.production`. Không đưa nội dung secret vào
log, issue hoặc commit. Kiểm tra xem có credential thật hay không; nếu
từng được commit/chia sẻ, rotate/revoke credential tương ứng và loại
khỏi lịch sử Git theo quy trình an toàn.

------------------------------------------------------------------------

## 7. Lộ trình triển khai theo phase

### Phase 0 --- Xác nhận nền tảng và baseline

**Mục tiêu:** đảm bảo sửa đúng code hiện tại. - Checkout branch làm việc
và tạo backup/tag. - Kiểm tra `package.json`, scripts, build, lint, test
hiện tại. - Chạy frontend/backend theo hướng dẫn repo. - Xác nhận auth,
user model, wallet, inventory, task schema và Mongo indexes. - Ghi lại
baseline: route, màn hình, game đang hoạt động. - Không thay đổi hành vi
sản phẩm ở phase này.

**Acceptance criteria** - Có lệnh chạy app rõ ràng. - Build hiện tại
pass hoặc có danh sách lỗi baseline. - Có sơ đồ route và schema liên
quan được xác nhận từ code.

### Phase 1 --- Gia cố Quest Engine

**Mục tiêu:** một event hợp lệ chỉ tăng tiến độ một lần; reward chỉ được
nhận một lần. - Đọc toàn bộ `taskEngineService.js`, `taskDefaults.js`,
`gameEvents.js`, `dailyTasks.js`, `tasks.js`, wallet service/model và
indexes. - Vẽ sequence diagram event → validate → dedupe → progress →
complete → claim → ledger. - Chuẩn hóa event envelope: `eventId`,
`eventType`, `source`, `occurredAt`, payload tối thiểu. - Tạo
migration/index an toàn sau khi kiểm tra dữ liệu trùng. - Sửa
atomicity/idempotency. - Giữ tương thích với event cũ bằng adapter nếu
cần. - Viết unit/integration tests.

**Acceptance criteria** - Event gửi lặp không tăng tiến độ hai lần. -
Hai request claim đồng thời chỉ tạo một giao dịch thưởng. - User A không
thể gửi event/claim cho User B. - Các Daily Tasks cũ vẫn hoạt động. - Có
log/audit đủ truy vết mà không lộ dữ liệu riêng tư.

### Phase 2 --- Universe Hub và World Map 2.5D

**Mục tiêu:** tạo bản đồ tổng thể điều hướng đến tính năng có sẵn. -
Kiểm tra router và layout hiện tại; thêm route theo convention. - Xây
Hub responsive với dữ liệu thật từ API hiện tại. - Xây World Map 2.5D
bằng công nghệ phù hợp dependencies đang có; không thêm engine nặng nếu
không cần. - Tạo cấu hình location; route phải trỏ đến trang tồn tại. -
Thêm trạng thái locked/unlocked/loading/error. - Thêm accessibility:
keyboard focus, labels, contrast, reduced motion. - Không sửa nội dung
bên trong School Mission.

**Acceptance criteria** - Từ Hub đi được đến tất cả điểm đến đã bật. -
Không có link chết. - Mobile và desktop dùng được. - Reload/deep-link
không lỗi. - Điểm khóa được backend xác nhận.

### Phase 3 --- Character Evolution

**Mục tiêu:** biến avatar hiện tại thành nhân vật xuyên suốt trải
nghiệm. - Kiểm tra schema avatar/inventory/store/pet. - Tạo Character
Profile tổng hợp từ service hiện có. - Hiển thị
level/XP/title/equipment. - Quest reward có thể mở khóa cosmetic qua
inventory service. - Kiểm tra quyền sở hữu ở server trước khi equip. -
Không hợp nhất mascot School Mission vào account avatar nếu chưa có yêu
cầu thiết kế rõ ràng.

**Acceptance criteria** - Avatar hiển thị thống nhất tại Hub, World Map
và hồ sơ. - Không equip vật phẩm chưa sở hữu. - Refresh vẫn giữ trạng
thái. - Các màn Inventory/Store/Pet hiện tại không bị hồi quy.

### Phase 4 --- Social World

**Mục tiêu:** kết nối các hoạt động bạn bè vào thế giới chung mà vẫn an
toàn. - Tái sử dụng friend/conversation/invite/block services. - Thêm
activity feed có whitelist event, không hiển thị nội dung riêng tư. -
Presence theo privacy settings. - Game invite phải có quyền chấp nhận/từ
chối và chống spam. - Rà soát parent approval và báo cáo/chặn.

**Acceptance criteria** - Người bị block không thể gửi tương tác trái
phép. - Feed chỉ hiển thị event được phép. - Không lộ email, thông tin
học tập nhạy cảm hoặc dữ liệu cá nhân. - Không có chat công khai mới nếu
chưa có moderation và chính sách phụ huynh.

### Phase 5 --- AI Learning Companion

**Mục tiêu:** AI đưa ra gợi ý học tập phù hợp, có thể giải thích được. -
Tái sử dụng `aiApi.js` và AI backend service hiện tại. - Xác nhận grade
context và quyền admin/teacher/student. - Thiết kế response schema có
version, ví dụ `recommendations[]`, `reason`, `skill`, `difficulty`. -
Chỉ gửi context tối thiểu. - Có timeout, retry giới hạn, rate limit,
safety filter và fallback. - Theo dõi latency/cost/error; không lưu
prompt nhạy cảm không cần thiết.

**Acceptance criteria** - Nội dung phù hợp khối lớp và vai trò. - AI
không tự thay đổi điểm, XP, Coin hoặc hồ sơ. - AI lỗi vẫn cho người học
tiếp tục dùng các chức năng không phụ thuộc AI. - Có test prompt
injection và dữ liệu đầu vào độc hại.

------------------------------------------------------------------------

## 8. Bộ kiểm thử hồi quy tối thiểu

  -----------------------------------------------------------------------
  Nhóm                                Ca kiểm thử
  ----------------------------------- -----------------------------------
  Auth                                Chưa đăng nhập; token hết hạn; user
                                      khác truy cập tài nguyên

  Quest                               Event hợp lệ; event trùng; event
                                      sai schema; event từ user khác

  Reward                              Claim một lần; claim đồng thời;
                                      retry; quest chưa hoàn thành; quest
                                      đã claim

  Wallet                              Số dư không âm; ledger đúng; không
                                      cộng trùng

  Character                           Avatar load; equip item sở hữu; từ
                                      chối item không sở hữu

  Social                              Friend request; block; invite;
                                      quyền riêng tư; parent approval

  World Map                           Route hợp lệ; locked state; mobile;
                                      keyboard; deep link

  AI                                  Grade boundary; prompt injection;
                                      timeout; rate limit; fallback

  Regression                          School Mission; game hiện tại;
                                      Daily Tasks; Inventory; Store; Pet;
                                      Chat
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 9. Quy tắc làm việc cho Codex / Claude Code

Dán phần này vào đầu mỗi task triển khai:

> Bạn đang làm việc trên repo EduPlay hiện có. Không tạo dự án mới,
> không rewrite app, không đổi framework/ngôn ngữ/database/backend.
> Trước khi sửa, đọc file liên quan và truy vết caller, schema, route,
> auth và test. Tái sử dụng service/component hiện tại. Không giả định
> endpoint/schema trong tài liệu đã tồn tại: phải kiểm tra repo trước.
> Không xóa legacy code khi chưa chứng minh không còn caller. Không thay
> đổi các game hiện có, đặc biệt School Mission, trừ khi task yêu cầu
> trực tiếp.
>
> Thực hiện thay đổi nhỏ, có thể review. Trước khi kết thúc, chạy
> test/lint/build phù hợp; báo chính xác file đã sửa, API/schema đã
> thêm, migration/index, lệnh kiểm thử và kết quả. Nếu thiếu thông tin
> hoặc phát hiện rủi ro dữ liệu, dừng phần thay đổi nguy hiểm và báo rõ;
> không tự ý xóa dữ liệu hoặc chạy migration phá hủy.

### Template task cho từng phase

``` text
Mục tiêu:
[Điền một mục tiêu duy nhất]

Bối cảnh:
Đọc EDUPLAY_UNIVERSE_IMPLEMENTATION.md và kiểm tra code thực tế.

Giới hạn:
- Chỉ sửa trong repo hiện tại.
- Không rewrite hoặc thay stack.
- Không thay thế tính năng cũ.
- Không thêm collection/endpoint nếu đã có cấu trúc tương đương.
- Không chạy migration phá hủy.

Quy trình:
1. Liệt kê file và luồng liên quan trước khi sửa.
2. Đề xuất kế hoạch ngắn và rủi ro.
3. Triển khai thay đổi nhỏ.
4. Viết/cập nhật tests.
5. Chạy test, lint, build.

Báo cáo:
- Files changed
- APIs/schema/indexes changed
- Tests run + exact results
- Known limitations / follow-up
```

------------------------------------------------------------------------

## 10. Thứ tự ưu tiên khuyến nghị

1.  **Phase 0:** baseline và xác nhận schema thực tế.
2.  **Phase 1:** bảo đảm event/reward không bị nhân đôi.
3.  **Phase 2:** Universe Hub + World Map 2.5D.
4.  **Phase 3:** Character Evolution.
5.  **Phase 4:** Social World an toàn.
6.  **Phase 5:** AI Learning Companion.

Không nên bắt đầu bằng việc làm bản đồ đẹp trước khi xác nhận nguồn dữ
liệu XP/Coin và quest. Nếu reward/event chưa idempotent, các tính năng
gamification mới sẽ khuếch đại lỗi dữ liệu.

------------------------------------------------------------------------

## 11. Definition of Done tổng thể

EduPlay Universe chỉ được xem là hoàn thành khi: - Các tính năng cũ vẫn
hoạt động. - World Map là cửa ngõ điều hướng, không phải bản sao của
từng game. - Quest/event/reward có idempotency và kiểm thử đồng thời. -
Avatar/inventory dùng chung nguồn dữ liệu hiện tại. - Social tuân thủ
quyền riêng tư và bảo vệ trẻ em. - AI có giới hạn theo vai trò/khối lớp,
có fallback và không tự thực hiện quyết định quan trọng. - Có test hồi
quy, hướng dẫn chạy local và tài liệu kiến trúc được cập nhật.
