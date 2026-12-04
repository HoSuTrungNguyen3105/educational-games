# Hướng dẫn Migration: React + Vite SPA → React Router v7 Framework Mode (SSR)

> **Repo gốc:** `HoSuTrungNguyen3105/educational-games`
> **Tech stack hiện tại:** React 19 + Vite + react-router-dom v7 + Phaser 4 + React Three Fiber + Firebase + Socket.io-client + Tailwind CSS + Sass
> **Mục tiêu:** Giữ nguyên toàn bộ components, chỉ đổi cấu trúc routing và build để có SSR

---

## 1. Tình trạng hiện tại (Current State)

### Cấu trúc repo hiện tại:

```
educational-games/
├── index.html                 # Entry HTML của Vite
├── package.json               # React 19, Vite 8, react-router-dom v7
├── vite.config.js             # Config Vite hiện tại
├── src/
│   ├── main.jsx               # Entry point: ReactDOM.createRoot + BrowserRouter
│   ├── App.jsx                # App chứa Routes
│   ├── components/            # JSX components (giữ nguyên)
│   │   ├── ai/
│   │   ├── attendance/
│   │   ├── avatar/
│   │   ├── character/
│   │   ├── charts/
│   │   ├── chat/
│   │   ├── events/
│   │   ├── exam/
│   │   ├── home/
│   │   │   ├── CheckinCard.jsx
│   │   │   ├── DailyGiftModal.jsx
│   │   │   ├── HomeCharacter.jsx
│   │   │   └── SeasonalEventBlock.jsx
│   │   ├── pet/
│   │   ├── profile/
│   │   ├── quiz/
│   │   ├── studio/
│   │   └── support/
   ├── pages/                 # Có thể đã có hoặc chưa
│   ├── hooks/
│   ├── context/
│   ├── store/                 # Zustand stores
│   ├── lib/
│   ├── styles/
│   └── assets/
├── server/                    # Backend Node.js riêng (BFF)
│   ├── src/
│   ├── package.json
│   └── ...
├── scripts/                   # Build scripts cho game offline
│   ├── build-offline-games.mjs
│   ├── build-parkour-tri-thuc.mjs
│   └── ...
└── public/                    # Static assets
```

### Routing hiện tại (dạng SPA):

```jsx
// src/App.jsx (giả định)
import { Routes, Route } from 'react-router-dom'
import Home from './components/home/HomeCharacter'
import GameList from './pages/GameList'
import PlayGame from './pages/PlayGame'
import Profile from './components/profile/Profile'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/games" element={<GameList />} />
      <Route path="/play/:id" element={<PlayGame />} />
      <Route path="/profile" element={<Profile />} />
      {/* ... các route khác */}
    </Routes>
  )
}
```

### Entry point hiện tại:

```jsx
// src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
```

### Vite config hiện tại:

```js
// vite.config.js (giả định)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Có thể có thêm PWA plugin, gh-pages config
})
```

---

## 2. Mục tiêu (Target State)

Chuyển sang **React Router v7 Framework Mode** với:
- **SSR:** Server-side rendering cho các trang cần SEO (trang chủ, danh sách game, bài viết)
- **SPA navigation:** Client-side navigation vẫn giữ nguyên feel ứng dụng
- **Server Loaders:** Fetch data ở server cho trang danh sách game, bảng xếp hạng
- **Server Actions:** Xử lý form (đăng nhập, gửi điểm) ở server
- **Streaming:** HTML stream từng phần, không block
- **Giữ nguyên:** 100% components JSX, Zustand stores, Phaser games, Three.js scenes, Firebase auth

---

## 3. Các bước migration chi tiết

### Bước 1: Cập nhật dependencies

**Xóa packages không cần nữa:**
- `react-router-dom` (v7 framework mode dùng `react-router` thay thế)

**Thêm packages mới:**

```bash
npm uninstall react-router-dom
npm install react-router@latest
npm install -D @react-router/dev @react-router/node @react-router/serve typescript
```

**Lưu ý:** React Router v7 framework mode yêu cầu TypeScript config dù project không dùng TS.

### Bước 2: Tạo file cấu hình React Router v7

**File: `react-router.config.ts`** (đặt ở root)

```ts
import type { Config } from "@react-router/dev/config";

export default {
  // Chế độ SSR
  ssr: true,

  // Prerender các trang tĩnh (không cần server data)
  // prerender: ["/", "/about", "/games"],

  // Server build output
  serverBuildFile: "build/server/index.js",

  // Source directory
  appDirectory: "app",
} satisfies Config;
```

### Bước 3: Tạo cấu trúc folder mới `app/`

```
educational-games/
├── app/                          # NEW: React Router v7 app directory
│   ├── root.jsx                  # Root layout (thay thế src/App.jsx)
│   ├─ routes.js                 # Route config (hoặc route module files)
│   ├── routes/
│   │   ├── _index.jsx            # Route / (Home)
│   │   ├── games._index.jsx     # Route /games (danh sách)
│   │   ├── play.$id.jsx         # Route /play/:id (chơi game)
│   │   ├── profile.jsx          # Route /profile
│   │   ├── leaderboard.jsx      # Route /leaderboard
│   │   ├── login.jsx            # Route /login
│   │   ├── register.jsx         # Route /register
│   │   └── api.
│   ├── entry.client.jsx         # Client entry (hydrate)
│   ├── entry.server.jsx         # Server entry (renderToPipeableStream)
│   └── styles/
│       └── app.css              # Global styles (copy từ src/index.css)
├── src/                         # KEEP: Giữ nguyên, chỉ xóa main.jsx + App.jsx
│   ├── components/              # Giữ nguyên toàn bộ
│   ├── hooks/
│   ├── context/
│   ├── store/
│   ├── lib/
│   ├── styles/
│   └── assets/
├── server/                      # KEEP: Backend BFF hiện tại
├── scripts/                     # KEEP: Build scripts game
├── public/                      # KEEP: Static assets
├── index.html                   # DELETE: React Router tự tạo HTML
├── vite.config.js               # UPDATE: Thêm React Router plugin
├── react-router.config.ts       # NEW
├── tsconfig.json                # NEW (bắt buộc cho framework mode)
└── package.json                 # UPDATE: Scripts mới
```

### Bước 4: Tạo các file cốt lõi

**File: `app/root.jsx`** (Root layout — thay thế App.jsx + main.jsx)

```jsx
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import appStyles from "./styles/app.css?url";

// Metadata cho SEO
export const meta = () => [
  { charset: "utf-8" },
  { title: "Lớp Học Vui — Hội Chợ Trò Chơi Học Tập" },
  { name: "description", content: "Hơn 40 trò chơi giúp bé học Toán, Tiếng Việt và Tiếng Anh thật vui. Nền tảng giáo dục tương tác cho học sinh tiểu học." },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  // Open Graph
  { property: "og:title", content: "Lớp Học Vui — Hội Chợ Trò Chơi Học Tập" },
  { property: "og:description", content: "Hơn 40 trò chơi giúp bé học Toán, Tiếng Việt và Tiếng Anh thật vui." },
  { property: "og:type", content: "website" },
  // Favicon
  { tagName: "link", rel: "icon", href: "/favicon.ico" },
];

export const links = () => [
  { rel: "stylesheet", href: appStyles },
];

export default function Root() {
  return (
    <html lang="vi">
      <head>
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet /> {/* Các route sẽ render vào đây */}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
```

**File: `app/entry.client.jsx`** (Client entry — hydrate)

```jsx
import { HydratedRouter } from "react-router/dom";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";

startTransition(() => {
  hydrateRoot(document, <HydratedRouter />);
});
```

**File: `app/entry.server.jsx`** (Server entry — streaming SSR)

```jsx
import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { ServerRouter } from "react-router";
import { renderToPipeableStream } from "react-dom/server";

const ABORT_DELAY = 5000;

export default function handleRequest(
  request,
  responseStatusCode,
  responseHeaders,
  routerContext,
  loadContext
) {
  return new Promise((resolve, reject) => {
    let shellRendered = false;
    const userAgent = request.headers.get("user-agent");

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        onShellReady() {
          shellRendered = true;
          const body = new PassThrough();
          const stream = createReadableStreamFromReadable(body);

          responseHeaders.set("Content-Type", "text/html");

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            })
          );

          pipe(body);
        },
        onShellError(error) {
          reject(error);
        },
        onError(error) {
          responseStatusCode = 500;
          if (shellRendered) {
            console.error(error);
          }
        },
      }
    );

    setTimeout(abort, ABORT_DELAY);
  });
}
```

### Bước 5: Chuyển routes từ react-router-dom sang React Router v7

**File: `app/routes/_index.jsx`** (Route `/` — Trang chủ)

```jsx
import { useLoaderData } from "react-router";
import Home from "../../src/components/home/HomeCharacter";
import CheckinCard from "../../src/components/home/CheckinCard";
import DailyGiftModal from "../../src/components/home/DailyGiftModal";

// SERVER LOADER — chạy ở server, SEO tốt
export async function loader() {
  // Fetch danh sách game từ API (có thể gọi backend BFF hoặc DB trực tiếp)
  // const games = await fetch(`${process.env.API_URL}/games`).then(r => r.json());

  // Hoặc đọc từ file JSON local
  // const games = await import("../../public/data/games.json").then(m => m.default);

  return {
    games: [], // Thay bằng data thực
    featuredGames: [],
    totalPlayers: 0,
  };
}

// Metadata động
export const meta = ({ data }) => [
  { title: "Lớp Học Vui — Hội Chợ Trò Chơi Học Tập" },
  { name: "description", content: `Hơn 40 trò chơi giúp bé học Toán, Tiếng Việt và Tiếng Anh thật vui.` },
];

export default function IndexPage() {
  const data = useLoaderData();

  return (
    <div>
      <Home />
      <CheckinCard />
      {/* DailyGiftModal chỉ render ở client — xem phần lưu ý */}
      <ClientOnly fallback={<div>Loading...</div>}>
        <DailyGiftModal />
      </ClientOnly>
    </div>
  );
}
```

**File: `app/routes/games._index.jsx`** (Route `/games` — Danh sách trò chơi)

```jsx
import { useLoaderData, Link } from "react-router";

export async function loader() {
  // Fetch từ backend BFF hoặc file JSON
  const games = await fetch(`${process.env.API_URL}/api/games`).then(r => r.json());

  return { games };
}

export const meta = () => [
  { title: "40+ Trò Chơi Học Tập — Lớp Học Vui" },
  { name: "description", content: "Khám phá hơn 40 trò chơi học Toán, Tiếng Việt, Tiếng Anh cho học sinh tiểu học." },
];

export default function GamesPage() {
  const { games } = useLoaderData();

  return (
    <div className="games-page">
      <h1>40+ Trò chơi học tập</h1>
      <div className="game-grid">
        {games.map((game) => (
          <Link to={`/play/${game.id}`} key={game.id} className="game-card">
            <img src={game.thumbnail} alt={game.title} loading="lazy" />
            <h2>{game.title}</h2>
            <p>{game.description}</p>
            <span className="tag">{game.subject}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

**File: `app/routes/play.$id.jsx`** (Route `/play/:id` — Trang chơi game)

```jsx
import { useLoaderData, useParams } from "react-router";

// SERVER LOADER: Lấy thông tin game
export async function loader({ params }) {
  const { id } = params;

  // Fetch game info từ API
  const game = await fetch(`${process.env.API_URL}/api/games/${id}`).then(r => r.json());

  if (!game) {
    throw new Response("Game not found", { status: 404 });
  }

  return { game };
}

// Metadata động theo game
export const meta = ({ data }) => [
  { title: `${data.game.title} — Lớp Học Vui` },
  { name: "description", content: data.game.description },
  { property: "og:image", content: data.game.thumbnail },
];

export default function PlayGamePage() {
  const { game } = useLoaderData();

  return (
    <div className="play-page">
      <h1>{game.title}</h1>
      <p>{game.description}</p>

      {/* 
        PHẦN QUAN TRỌNG: Phaser/Three.js/Firebase chỉ chạy ở client
        Dùng ClientOnly để đảm bảo không render ở server
      */}
      <ClientOnly fallback={
        <div className="game-loading">
          <div className="spinner"></div>
          <p>Đang tải trò chơi...</p>
        </div>
      }>
        <GameCanvas gameId={game.id} gameConfig={game.config} />
      </ClientOnly>
    </div>
  );
}

// Component wrapper cho game engine (client-only)
import { useEffect, useState } from "react";

function ClientOnly({ children, fallback }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return mounted ? children : fallback;
}

// Lazy import game component để tránh server bundle
function GameCanvas({ gameId, gameConfig }) {
  const [GameComponent, setGameComponent] = useState(null);

  useEffect(() => {
    // Dynamic import — chỉ chạy ở client
    import("../../src/components/game/PhaserGame").then((mod) => {
      setGameComponent(() => mod.default);
    });
  }, [gameId]);

  if (!GameComponent) return <div>Loading game engine...</div>;

  return <GameComponent gameId={gameId} config={gameConfig} />;
}
```

**File: `app/routes/leaderboard.jsx`** (Route `/leaderboard` — Bảng xếp hạng)

```jsx
import { useLoaderData } from "react-router";

export async function loader() {
  // Có thể dùng Redis hoặc DB để lấy leaderboard
  const leaderboard = await fetch(`${process.env.API_URL}/api/leaderboard`).then(r => r.json());

  return { leaderboard };
}

export const meta = () => [
  { title: "Bảng Xếp Hạng — Lớp Học Vui" },
  { name: "description", content: "Xem điểm số và thành tích của các học sinh trên toàn quốc." },
];

export default function LeaderboardPage() {
  const { leaderboard } = useLoaderData();
  return (
    <div>
      <h1>Bảng xếp hạng</h1>
      {/* Render leaderboard */}
    </div>
  );
}
```

### Bước 6: Xử lý các libraries chỉ chạy ở client

**Tạo utility: `src/lib/client-only.jsx`**

```jsx
import { useEffect, useState } from "react";

/**
 * Wrapper để đảm bảo children chỉ render ở client (browser)
 * Dùng cho: Phaser, Three.js, Firebase Auth, Socket.io, Chart.js, v.v.
 */
export function ClientOnly({ children, fallback = null }) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return fallback;
  }

  return children;
}

/**
 * Hook để kiểm tra đang ở client hay server
 */
export function useIsClient() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return isClient;
}

/**
 * Dynamic import component chỉ ở client
 * Tránh lỗi "window is not defined" khi SSR
 */
export function useClientComponent(importFn) {
  const [Component, setComponent] = useState(null);

  useEffect(() => {
    importFn().then((mod) => {
      setComponent(() => mod.default || mod);
    });
  }, []);

  return Component;
}
```

**Áp dụng cho các components đặc biệt:**

```jsx
// src/components/home/HomeCharacter.jsx
// Nếu component này dùng Three.js / React Three Fiber

import { ClientOnly } from "../../lib/client-only";

export default function HomeCharacter() {
  return (
    <div className="home-character">
      <h1>Chào mừng đến Lớp Học Vui!</h1>

      {/* Phần 3D character chỉ render ở client */}
      <ClientOnly fallback={<div className="character-placeholder">Loading...</div>}>
        <Character3D />
      </ClientOnly>
    </div>
  );
}

// Character3D là component chứa React Three Fiber
function Character3D() {
  // Import dynamic để tránh server bundle
  const { Canvas } = require("@react-three/fiber");
  const { OrbitControls } = require("@react-three/drei");

  return (
    <Canvas>
      {/* 3D scene */}
    </Canvas>
  );
}
```

### Bước 7: Cập nhật `vite.config.js`

```js
import { defineConfig } from "vite";
import { reactRouter } from "@react-router/dev/vite";

export default defineConfig({
  plugins: [reactRouter()],  // Thay thế @vitejs/plugin-react

  // Giữ các alias nếu có
  resolve: {
    alias: {
      "~": "/src",
      "@": "/src",
    },
  },

  // CSS vẫn dùng Tailwind + Sass như cũ
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@import "./src/styles/variables.scss";`,
      },
    },
  },
});
```

### Bước 8: Cập nhật `package.json` scripts

```json
{
  "scripts": {
    "dev": "react-router dev",
    "build": "react-router build",
    "start": "react-router-serve ./build/server/index.js",
    "typecheck": "tsc"
  }
}
```

### Bước 9: Tạo `tsconfig.json` (bắt buộc cho framework mode)

```json
{
  "include": ["app", "src"],
  "compilerOptions": {
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2022",
    "strict": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "baseUrl": ".",
    "paths": {
      "~/*": ["src/*"],
      "@/*": ["src/*"]
    },
    "noEmit": true
  }
}
```

### Bước 10: Xử lý Environment Variables

React Router v7 framework mode dùng prefix khác Vite:

| Vite (cũ) | React Router v7 (mới) | Chạy ở |
|---|---|---|
| `import.meta.env.VITE_API_URL` | `process.env.API_URL` | Server loader/action |
| `import.meta.env.VITE_FIREBASE_KEY` | `import.meta.env.VITE_FIREBASE_KEY` | Client component |

**File: `.env` (ở root)**

```
# Server-side (dùng trong loader/action)
API_URL=http://localhost:3001
DATABASE_URL=postgresql://...
REDIS_URL=redis://...

# Client-side (bắt đầu bằng VITE_)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
```

---

## 4. Lưu ý quan trọng (CRITICAL)

### 4.1. Phaser 4 — Không thể SSR

```jsx
// ❌ SAI: Import Phaser ở đầu file route
import Phaser from "phaser";  // Lỗi: Phaser cần window

// ✅ ĐÚNG: Dynamic import trong useEffect hoặc ClientOnly
const GameCanvas = lazy(() => import("../../src/components/game/PhaserGame"));

// Trong JSX:
<ClientOnly>
  <Suspense fallback={<div>Loading...</div>}>
    <GameCanvas />
  </Suspense>
</ClientOnly>
```

### 4.2. Firebase Auth — Chỉ client

```jsx
// ❌ SAI: Khởi tạo Firebase ở module level (chạy cả server)
import { initializeApp } from "firebase/app";
const app = initializeApp(config);  // Lỗi khi SSR

// ✅ ĐÚNG: Khởi tạo trong useEffect hoặc singleton client-only
// src/lib/firebase.client.js
let firebaseApp = null;

export function getFirebaseApp() {
  if (typeof window === "undefined") return null;
  if (!firebaseApp) {
    firebaseApp = initializeApp(firebaseConfig);
  }
  return firebaseApp;
}
```

### 4.3. Socket.io-client — Chỉ client

```jsx
// ❌ SAI: Kết nối socket ở module level
const socket = io("ws://localhost:3001");  // Lỗi khi SSR

// ✅ ĐÚNG: Kết nối trong useEffect
useEffect(() => {
  const socket = io("ws://localhost:3001");
  // ...
  return () => socket.disconnect();
}, []);
```

### 4.4. Three.js / React Three Fiber — Chỉ client

```jsx
// Dùng @react-three/fiber chỉ trong ClientOnly wrapper
// Hoặc dùng next/dynamic tương đương:
const Canvas3D = lazy(() => import("../../src/components/Canvas3D"));
```

### 4.5. Zustand — Vẫn hoạt động bình thường

```jsx
// Zustand v5 hoạt động tốt với SSR
// Chỉ cần đảm bảo store không truy cập window ở module level
import { create } from "zustand";

const useStore = create((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
```

### 4.6. react-router-dom v7 → react-router

```jsx
// ❌ CŨ (react-router-dom)
import { useNavigate, useParams, Link } from "react-router-dom";

// ✅ MỚI (react-router v7 framework)
import { useNavigate, useParams, Link } from "react-router";
// API giống nhau, chỉ đổi package name
```

### 4.7. Tailwind CSS vẫn hoạt động

```js
// tailwind.config.js — giữ nguyên, chỉ cần đảm bảo CSS import đúng
// app/styles/app.css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

---

## 5. Cấu trúc folder sau migration

```
educational-games/
├── app/
│   ├── root.jsx                    # Root layout + meta tags
│   ├── entry.client.jsx            # Hydrate
│   ├── entry.server.jsx            # Streaming SSR render
│   ├── routes/
│   │   ├── _index.jsx              # / — Trang chủ (SSR + loader)
│   │   ├── games._index.jsx        # /games — Danh sách game (SSR + loader)
│   │   ├── play.$id.jsx            # /play/:id — Chơi game (SSR meta + client game)
│   │   ├── profile.jsx             # /profile
│   │   ├── leaderboard.jsx         # /leaderboard (SSR + loader)
│   │   ├── login.jsx               # /login
│   │   ├── register.jsx            # /register
│   │   ├── about.jsx               # /about
│   │   └── api.games.jsx           # Route API: /api/games (resource route)
│   └── styles/
│       └── app.css                 # Global styles + Tailwind directives
├── src/                            # GIỮ NGUYÊN TOÀN BỘ
│   ├── components/                 # All JSX components
│   ├── hooks/
│   ├── context/
│   ├── store/                      # Zustand stores
│   ├── lib/
│   │   ├── client-only.jsx         # NEW: ClientOnly utility
│   │   └── firebase.client.js      # NEW: Firebase client-only singleton
│   ├── styles/                     # Sass/CSS modules
│   └── assets/
├── server/                         # Backend BFF (giữ nguyên)
├── scripts/                          # Build scripts game (giữ nguyên)
├── public/                           # Static assets (giữ nguyên)
├── package.json                      # Updated scripts & deps
├── vite.config.js                    # Updated: reactRouter plugin
├── react-router.config.ts            # NEW: Framework config
├── tsconfig.json                     # NEW: Required for framework mode
└── .env                              # NEW: Environment variables
```

---

## 6. Checklist hoàn thành migration

- [ ] Xóa `react-router-dom`, cài `react-router@latest`
- [ ] Cài `@react-router/dev`, `@react-router/node`, `@react-router/serve`
- [ ] Tạo `react-router.config.ts` với `ssr: true`
- [ ] Tạo folder `app/` với `root.jsx`, `entry.client.jsx`, `entry.server.jsx`
- [ ] Chuyển routes từ `src/App.jsx` sang `app/routes/`
- [ ] Thêm `loader` cho các trang cần SEO (home, games, leaderboard)
- [ ] Thêm `meta` động cho mỗi route
- [ ] Bọc Phaser/Three.js/Firebase/Socket.io trong `ClientOnly`
- [ ] Cập nhật `vite.config.js`: thay `@vitejs/plugin-react` bằng `reactRouter()`
- [ ] Cập nhật `package.json` scripts
- [ ] Tạo `tsconfig.json`
- [ ] Xóa `index.html` (React Router tự tạo)
- [ ] Xóa `src/main.jsx` (không cần nữa)
- [ ] Xóa `src/App.jsx` (route config chuyển sang `app/routes/`)
- [ ] Test `npm run dev`
- [ ] Test `npm run build`
- [ ] Deploy lên Vercel / Node server

---

## 7. Deploy

### Vercel (khuyên dùng — miễn phí, dễ nhất)

```bash
# Cài Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Vercel tự động nhận diện React Router v7 framework mode và cấu hình serverless function.

### Node server riêng (VPS, Railway, Render)

```bash
npm run build
npm run start
# Server chạy ở port 3000 (mặc định)
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
```

---

## 8. Tài liệu tham khảo

- React Router v7 Framework docs: https://reactrouter.com/start/framework/installation
- Server Rendering: https://reactrouter.com/start/framework/server-rendering
- Route Module API: https://reactrouter.com/start/framework/route-module
- SSR with Vite: https://reactrouter.com/how-to/vite-server-render

---

> **Ghi chú cho AI thực hiện:**
> - Giữ nguyên 100% logic trong `src/components/`. Không sửa code bên trong components.
> - Chỉ thay đổi: entry point, routing structure, build config.
> - Đảm bảo Phaser, Three.js, Firebase chỉ chạy ở client.
> - Test kỹ trang `/play/:id` vì đây là trang quan trọng nhất có game engine.
> - Nếu gặp lỗi "window is not defined", thêm `ClientOnly` wrapper.
> - Nếu gặp lỗi CSS/SCSS, kiểm tra import path trong `app/root.jsx`.
