/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./app/**/*.{js,jsx,ts,tsx}",
    // Không quét HTML game standalone (chạy iframe, CSS riêng), nhưng
    // vẫn quét JS vì manifest game chứa class grad dùng ở thẻ React.
    "./src/**/*.{js,jsx,ts,tsx}",
    // Admin/giáo viên/phụ huynh: CSS thường (admin-parent.css + admin.css),
    // Tailwind không quét các bề mặt này nữa.
    "!./src/pages/teacher/**/*.{js,jsx,ts,tsx}",
    "!./src/pages/user/parent/**/*.{js,jsx,ts,tsx}",
    "!./src/pages/user/ParentPage.jsx",
    "!./src/pages/user/ParentDashboard.jsx",
    "!./src/pages/LoginScreen.jsx",
    "!./src/pages/NoAccessPage.jsx",
    "!./src/components/ui/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', "sans-serif"],
        body: ['"Be Vietnam Pro"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        // 4 màu trung tính đi qua CSS var RGB (khai báo ở src/styles/index.css)
        // để chế độ Tối chỉ cần đổi biến — vẫn giữ opacity modifier
        // kiểu bg-ink/10 nhờ mẫu rgb(var(--rgb-x) / <alpha-value>).
        // Màu nhấn (ticket/gold/teal/pink) giữ hex ở cả hai chế độ.
        ink: "rgb(var(--rgb-ink) / <alpha-value>)",
        ink2: "rgb(var(--rgb-ink2) / <alpha-value>)",
        paper: "rgb(var(--rgb-paper) / <alpha-value>)",
        paper2: "rgb(var(--rgb-paper2) / <alpha-value>)",
        ticket: "#E4572E",
        gold: "#F4B942",
        teal: "#1B998B",
        pink: "#FF6F91",
      },
    },
  },
  plugins: [],
};
