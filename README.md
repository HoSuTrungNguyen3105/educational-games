# EduPlay — Nền tảng học tập qua trò chơi

EduPlay là web app **"vừa học vừa chơi"** cho học sinh tiểu học: học sinh chơi game giáo dục, làm bài học và bài tập để kiếm xu, nuôi nhân vật; giáo viên soạn bài, giao bài, chấm điểm và theo dõi lớp; phụ huynh đồng hành cùng con qua mã liên kết. Toàn bộ tính năng AI chạy bằng **Groq** (free tier) gọi trực tiếp từ backend.

- 🌐 **Bản live (frontend):** https://hosutrungnguyen3105.github.io/educational-games/
- ⚙️ **API production:** https://educational-games-lp4z.onrender.com/api
- 📦 **Repo:** https://github.com/HoSuTrungNguyen3105/educational-games (bắt buộc để **public** — GitHub Pages gói miễn phí không phục vụ repo private)

---

## Tính năng chính

### Học sinh
- **Game học tập** theo template (chạy bằng ngân hàng câu hỏi thật) + **49 game offline** dùng chung một phong cách giao diện.
- **Bài học** có giọng đọc, **bài tập** có hẹn giờ và cổng bắt đầu (start gate) cho bài tính giờ.
- **Điểm danh mỗi ngày + chuỗi streak**, nhận xu (coins), nhiệm vụ ngày, sự kiện theo mùa, **bảng xếp hạng + thành tựu**.
- **Nhân vật**: tuỳ chỉnh avatar 2D (kho đồ: tóc, áo, quần, giày, mũ, kính, phụ kiện) và **nhân vật 3D kiểu bean** (40 thân) biết đi lại, nhảy, vẫy chào; thú cưng đi kèm.
- **Bạn bè** và **chat** — tin nhắn 1-1 được **mã hoá đầu-cuối (E2EE)**: khoá riêng chỉ nằm trên trình duyệt của học sinh, server không đọc được nội dung.
- **AI Bạn Học**: hỏi đáp bám nội dung bài học đã xuất bản; ở trang chủ thì hỏi tự do.
- Mỗi học sinh có **mã học sinh `studentCode`** (dạng `HS` + 6 chữ số, cố định theo tài khoản) và **mã liên kết phụ huynh** riêng (bí mật, tạo lại là mã cũ hết hiệu lực).

### Giáo viên
- Quản lý **lớp học, bài tập, nhắc nhở**; **ngân hàng câu hỏi** và **bộ đề** (hai hệ tách bạch, không trộn dữ liệu).
- **Sinh câu hỏi và bài học bằng AI** (Groq), xem trước và xuất bản theo đúng schema bài học thật.
- **Document Studio**: soạn Word/PowerPoint, định dạng đầy đủ, in A4 thật, xuất `.docx`, thư viện mẫu.
- **Công cụ lớp học**: sơ đồ chỗ ngồi, chọn học sinh ngẫu nhiên…; **in phiếu bài tập**; **bản đồ nhiệt điểm mù** + gói can thiệp 1 chạm cho học sinh yếu.
- **AI Studio** và **AI Lesson Creator** để dựng nội dung dạy học nhanh.

### Quản trị (Admin)
- Dashboard quản trị toàn hệ thống: người dùng, **vai trò & phân quyền** (catalog 138 quyền; admin 138, giáo viên 74, học sinh 10, phụ huynh 7), game, template, môn học, lớp, thống kê…
- **Quản lý AI**: chọn model Groq riêng cho từng tính năng, tích hợp n8n; **Lịch sử hỏi AI**; tín dụng AI (hạn mức token/lượt theo ngày của Groq free).
- **Novel Reader & AI Audio Studio**: nhập truyện từ web ngoài, chuyển thành audio tiếng Việt (giọng HoaiMy/NamMinh), xuất MP3 nghe offline.
- Cài đặt hệ thống: chế độ Sáng/Tối + màu dashboard tuỳ chỉnh, ngưỡng điểm thấp, kho template/lưu trữ (Supabase/Cloudinary).

### Phụ huynh
- **Góc phụ huynh**: xem tiến trình của con qua mã liên kết do con cấp.
- Chơi **game offline**; game học tập chỉ vào được khi con mời chơi cùng (coop) bằng mã game.

### Khác
- **Trang tuyển dụng** (`#/tuyen-dung`): dán tin tuyển dụng → tự nhận diện email/vị trí/công ty, **AI trích xuất mọi vị trí trong tin** (một tin đăng nhiều roles), soạn thư, **gửi email kèm file CV thật ngay tại trang** (có xem trước), chế độ **ứng tuyển hàng loạt** dạng bảng có lưu trạng thái.
- **PWA**: cài được lên màn hình chính điện thoại; thông báo đẩy qua Firebase Cloud Messaging.
- Giao diện Sáng/Tối; bản mobile có layout riêng.

---

## Công nghệ

| Tầng | Công nghệ |
|---|---|
| Frontend | React + Vite, React Router (đang migration theo đợt — khung `app/` đã dựng ở đợt 1), Tailwind CSS, Zustand, Phaser (game), Three.js / React Three Fiber + Rive (nhân vật 3D), Socket.IO client, vite-plugin-pwa |
| Backend | Node.js + Express, MongoDB **native driver** (không dùng Mongoose — schema khai bằng `$jsonSchema` trong `server/src/db.js`), Socket.IO, JWT + refresh token xoay vòng (đồng bộ giữa các tab), phiên BFF (cookie + header dự phòng) cho bản Pages |
| AI | **Groq** gọi trực tiếp (`AI_PROVIDER=groq`), model mặc định `openai/gpt-oss-20b`, đổi model nóng trong Cài đặt quản trị (`system_config.ai.model`); tích hợp **n8n** tự host cho các workflow phụ |
| Lưu trữ file | Cloudinary, Supabase Storage, Firebase Storage |
| Email | Nodemailer qua SMTP Gmail (App Password) — dùng cho trang tuyển dụng |
| Triển khai | Frontend: **GitHub Pages** · Backend: **Render** · Database: **MongoDB Atlas** |

---

## Kiến trúc tổng quan

```
Trình duyệt (PWA)
   │  HTTPS /api (Bearer token)  +  Socket.IO
   ▼
Backend Express (Render) ───────► MongoDB Atlas
   │  ├─ Groq API (AI Bạn Học, sinh bài/câu hỏi, tra cứu admin…)
   │  ├─ Cloudinary / Supabase / Firebase (ảnh, file, push)
   │  ├─ SMTP Gmail (gửi thư ứng tuyển kèm CV)
   │  └─ n8n tự host (workflow AI phụ, qua tunnel)
Frontend tĩnh (GitHub Pages) ── gọi API ở trên; đăng nhập qua BFF
                                (cookie phiên + header dự phòng cho iOS PWA)
```

Quy ước đáng chú ý:

- **Phân trang danh sách** dùng tham số `?from=1&to=10` ở cả API admin lẫn client (ngoại lệ: nhật ký hệ thống và lịch sử hỏi AI dùng `from/to` làm bộ lọc ngày).
- **Câu hỏi có hai hệ tách bạch**: `question_banks` (ngân hàng câu hỏi) và `questions` (câu hỏi gắn game/bộ đề) — không trộn.
- Mọi thay đổi đi qua **branch + Pull Request**, không commit thẳng lên `main`; kiểm chứng trên bản production sau khi deploy mới tính là xong.

---

## Cấu trúc thư mục

```
educational-games/
├─ src/                 # Frontend React (pages, components, lib, services, games/offline)
│  └─ pages/tuyen-dung/ # Trang tuyển dụng: recruitUtils, BulkApply, SendPreview
├─ app/                 # Khung React Router (migration đợt 1, catch-all render app cũ)
├─ public/              # Tài nguyên tĩnh, thumbnail game, service worker Firebase
├─ server/              # Backend Express
│  ├─ src/              # routes, services, middleware, db.js (schema), app.js
│  ├─ bin/init-db.mjs   # Khởi tạo database
│  └─ .env.example      # Mẫu biến môi trường (không chứa key thật)
├─ scripts/             # dev.mjs (chạy cả web+api), build/sync game offline, export avatar
├─ seeds/               # Dữ liệu mẫu (bài học mẫu…)
├─ render.yaml          # Cấu hình deploy backend lên Render
└─ vite.config.js       # Vite + PWA
```

---

## Chạy local (Windows)

Yêu cầu: **Node.js 20+**, một MongoDB (Atlas hoặc local).

```powershell
# 1. Cài dependencies — CẢ frontend lẫn server (thiếu phía server là API không lên)
npm install
npm --prefix server install

# 2. Tạo file môi trường cho server từ bản mẫu rồi điền giá trị thật
copy server\.env.example server\.env

# 3. (Lần đầu) khởi tạo database
npm run initdb --prefix server

# 4. Chạy cả web + API bằng một lệnh
npm run dev
# Web → http://localhost:5173   ·   API → http://localhost:5000/api
```

Các lệnh khác:

| Lệnh | Việc |
|---|---|
| `npm run dev:web` / `npm run dev:api` | Chạy riêng frontend / backend |
| `npm run build` | Build frontend ra `dist/` |
| `npm run deploy` | Build + đẩy lên GitHub Pages |
| `npm run games:build` | Build lại các game offline |
| `npm run sync:games` | Đồng bộ game HTML vào thư mục public |

---

## Biến môi trường (server/.env)

Chỉ liệt kê tên biến — **giá trị thật không bao giờ commit lên GitHub**; trên production đặt trong Render Dashboard.

| Biến | Dùng để |
|---|---|
| `MONGODB_URI`, `MONGODB_DB` | Kết nối MongoDB Atlas |
| `PORT` | Cổng API (mặc định 5000) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Ký token đăng nhập |
| `AI_PROVIDER=groq`, `GROQ_API_KEY` | Bật AI Groq (free tier: 30 RPM, 1.000 request/ngày/model, 200K token/ngày/model). `GROQ_MODEL` không bắt buộc — model chọn trong Cài đặt quản trị |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Upload ảnh/file |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET` | Lưu trữ file/template, MP3 của Novel Reader |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, … | Push notification (FCM) |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail + **App Password** để server gửi thư ứng tuyển kèm CV (trang tuyển dụng). Chưa đặt thì tính năng gửi báo "chưa cấu hình" |
| `OLLAMA_*`, `AI_BACKEND_*` | Tuỳ chọn — đường AI phụ/legacy, mặc định tắt |
| `SOCKET_CORS_ORIGINS` | Domain được phép kết nối Socket.IO |

---

## Triển khai production

1. **Backend (Render):** tự deploy theo `main` (cấu hình ở `render.yaml`); đợt có thay đổi server mà bản live chưa lên thì bấm **Manual Deploy**. Render free ngủ sau ~15 phút không dùng — lượt gọi đầu tiên chờ ~20 giây là bình thường (trang có thanh chờ server thức).
2. **Frontend (GitHub Pages):** từ checkout đã `git pull` tới `main` mới nhất, chạy `npm run deploy`. Nhớ: repo phải giữ **public**.
3. Sau deploy, kiểm chứng lại tính năng ngay trên bản live (đăng nhập thử các vai admin/giáo viên/học sinh/phụ huynh) — merge PR xong chưa tính là hoàn thành.

---

## Bảo mật

- File `.env.example` chỉ chứa giá trị mẫu; key thật chỉ nằm ở biến môi trường local/Render.
- Key từng lỡ dán vào chat/commit cũ phải **thu hồi và cấp lại** — xoá khỏi file hiện tại không xoá được lịch sử git.
- Private key của chat E2EE chỉ tồn tại trong localStorage của trình duyệt người dùng; đổi thiết bị/xoá dữ liệu trình duyệt sẽ không đọc lại được tin mã hoá cũ (chưa có cơ chế sao lưu khoá).

---

## Trạng thái dự án

Dự án đang được phát triển tích cực cho gia đình sử dụng thật: học sinh là con của tác giả, giáo viên là vợ của tác giả. Mọi tính năng đều nối dữ liệu thật — không dùng dữ liệu giả lập; chức năng chưa sẵn sàng sẽ hiển thị trạng thái trung thực thay vì giả vờ hoạt động.
