import {
  ArrowRight, BarChart3, Bell, BookOpen, Bot, CalendarCheck, ClipboardList,
  Gamepad2, GraduationCap, HeartHandshake, LayoutDashboard, Map as MapIcon,
  PawPrint, Settings, ShieldCheck, Sparkles, Trophy, Users,
} from "lucide-react";
import { navigate } from "../lib/router.js";
import StudentPageHeader, { StudentPageLayout } from "../components/student/StudentPageHeader.jsx";
import BottomNav from "../components/BottomNav.jsx";

/* Trang Giới thiệu (29/12): mô tả đầy đủ EduPlay là gì và từng vai dùng
 * được gì. Phần của vai đang đăng nhập đưa lên đầu; các vai còn lại vẫn
 * hiện để biết toàn cảnh, nhưng lối bấm chỉ mở trang thật đúng quyền —
 * vai khác chỉ đọc mô tả, không có nút vào khu không thuộc quyền. */

const ROLE_SECTIONS = {
  student: {
    title: "Dành cho học sinh",
    icon: GraduationCap,
    intro: "Học bài, chơi game ôn kiến thức, làm nhiệm vụ mỗi ngày và nuôi nhân vật của riêng mình — mọi tiến độ đều được lưu theo tài khoản.",
    features: [
      { icon: BookOpen, title: "Bài học", desc: "Học theo môn và lớp, học tiếp đúng chỗ đang dở, xem lại bài đã học.", to: "/lessons" },
      { icon: Gamepad2, title: "Game học tập", desc: "Chơi game ôn Toán, Tiếng Việt, Tiếng Anh… một mình hoặc chơi cùng bạn, phụ huynh.", to: "/categories?tab=games" },
      { icon: MapIcon, title: "Lộ trình học", desc: "Bản đồ kỹ năng, kiểm tra xếp lớp, ôn lại câu sai theo lịch để nhớ lâu.", to: "/learning-path" },
      { icon: ClipboardList, title: "Bài tập & nhiệm vụ", desc: "Nhận bài thầy cô giao, làm nhiệm vụ hằng ngày, điểm danh nhận thưởng.", to: "/daily-tasks" },
      { icon: Bot, title: "AI Gia Sư", desc: "Hỏi bài khi chưa hiểu; AI gợi mở từng bước để bé tự tìm ra đáp án.", to: "/ai-tutor" },
      { icon: Sparkles, title: "Vòng quay & sự kiện", desc: "Mỗi ngày có lượt quay thưởng, tham gia sự kiện theo mùa, nhận xu và sao.", to: "/spin-wheel" },
      { icon: PawPrint, title: "Avatar, thú cưng & kho đồ", desc: "Chọn nhân vật, chăm thú cưng, mua phụ kiện bằng xu kiếm được khi học.", to: "/kid-dashboard" },
      { icon: Trophy, title: "Portfolio & thành tích", desc: "Lưu lại bài làm, huy hiệu và khoảnh khắc học tập đáng nhớ của bé.", to: "/portfolio" },
    ],
  },
  teacher: {
    title: "Dành cho giáo viên",
    icon: Users,
    intro: "Quản lí lớp mình phụ trách: giao bài, điểm danh, xếp chỗ ngồi và theo dõi học sinh nào đang cần hỗ trợ thêm.",
    features: [
      { icon: Users, title: "Lớp & học sinh", desc: "Xem sĩ số, hồ sơ học sinh, đổi lớp, chia nhóm và xếp chỗ ngồi.", to: "/dashboard/classes" },
      { icon: ClipboardList, title: "Giao bài tập", desc: "Giao bài theo lớp hoặc từng học sinh, theo dõi ai đã nộp, chấm và nhận xét.", to: "/dashboard/assignments" },
      { icon: CalendarCheck, title: "Điểm danh & lịch học", desc: "Điểm danh mỗi ngày, đặt lịch học tuần cho lớp.", to: "/dashboard/attendance" },
      { icon: BarChart3, title: "Báo cáo điểm nghẽn", desc: "Thấy kỹ năng cả lớp đang yếu, giao bài bổ trợ đúng học sinh cần.", to: "/dashboard/heatmap" },
      { icon: BookOpen, title: "Soạn bài & ngân hàng câu hỏi", desc: "Soạn bài học, dùng AI tạo nháp rồi duyệt trước khi xuất bản.", to: "/dashboard/ai-lesson-creator" },
      { icon: Bell, title: "Liên lạc phụ huynh", desc: "Sổ liên lạc, nhắn tin và gửi thông báo tới phụ huynh của lớp.", to: "/dashboard/communication" },
    ],
  },
  parent: {
    title: "Dành cho phụ huynh",
    icon: HeartHandshake,
    intro: "Chỉ xem đúng con mình đã liên kết: con học gì, làm bài ra sao, và nhắc con khi sắp tới hạn.",
    features: [
      { icon: BarChart3, title: "Báo cáo của con", desc: "Tiến độ học, điểm mạnh, phần con còn yếu và lịch sử làm bài.", to: "/parent" },
      { icon: ClipboardList, title: "Bài tập của con", desc: "Xem chi tiết bài được giao, hạn nộp và nhắc con làm bài.", to: "/parent/assignments" },
      { icon: CalendarCheck, title: "Lịch học & điểm danh", desc: "Xem lịch học tuần và tình hình đi học của con.", to: "/parent/schedule" },
      { icon: Bell, title: "Thông báo & nhắc việc", desc: "Nhận thông báo khi có bài mới, sắp hạn hoặc con đạt thành tích.", to: "/parent/notifications" },
      { icon: Trophy, title: "Portfolio của con", desc: "Xem và bình luận vào portfolio học tập của con.", to: "/parent" },
    ],
  },
  admin: {
    title: "Dành cho quản trị viên",
    icon: ShieldCheck,
    intro: "Xem và quản lí toàn hệ thống: người dùng, lớp học, nội dung, phân quyền, tự động hoá và an toàn dữ liệu.",
    features: [
      { icon: LayoutDashboard, title: "Tổng quan hệ thống", desc: "Số học sinh, giáo viên, lớp, bài học, game và hoạt động gần đây.", to: "/dashboard" },
      { icon: Users, title: "Người dùng, lớp & phân quyền", desc: "Tạo tài khoản, xếp lớp, cấp quyền theo vai trò, quản lí phụ huynh liên kết.", to: "/dashboard/users" },
      { icon: Gamepad2, title: "Kho trò chơi & mẫu", desc: "Quản lí game, mẫu trò chơi, thư viện ảnh và dọn bản trùng.", to: "/dashboard/library" },
      { icon: BookOpen, title: "Bài học & chương trình", desc: "Soạn bài, chương trình theo lớp–môn, ngân hàng câu hỏi.", to: "/dashboard/ai-lesson-creator" },
      { icon: Bot, title: "Quản lí AI & tự động hoá", desc: "Chọn model AI, nhắc bài tự động, báo cáo tuần, duyệt nội dung AI tạo nháp.", to: "/dashboard/ai-manage" },
      { icon: Bell, title: "Thông báo & liên lạc", desc: "Gửi thông báo toàn trường, trung tâm liên lạc, sổ liên lạc.", to: "/dashboard/notifications" },
      { icon: Settings, title: "Cài đặt, sao lưu & giám sát", desc: "Cấu hình hệ thống, sao lưu dữ liệu, nhật ký thao tác, cảnh báo.", to: "/dashboard/settings" },
    ],
  },
  guest: {
    title: "Khám phá EduPlay",
    icon: Sparkles,
    intro: "EduPlay là web vừa học vừa chơi cho học sinh tiểu học, nối học sinh – giáo viên – phụ huynh – quản trị trong một nơi.",
    features: [
      { icon: BookOpen, title: "Bài học mẫu", desc: "Xem danh sách bài học đã xuất bản theo môn và lớp.", to: "/lessons" },
      { icon: Gamepad2, title: "Danh mục trò chơi", desc: "Duyệt game học tập theo môn, chủ đề và độ tuổi.", to: "/categories?tab=games" },
      { icon: Sparkles, title: "Sự kiện theo mùa", desc: "Xem các mùa sự kiện đang diễn ra và sắp tới.", to: "/events" },
    ],
  },
};

function roleKey(user) {
  if (!user) return "guest";
  if (user.role === "parent") return "parent";
  if (user.role === "teacher") return "teacher";
  if (user.role === "admin" || user.role === "superadmin") return "admin";
  return "student";
}

function FeatureCard({ feature, canOpen }) {
  const Icon = feature.icon;
  const body = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-base text-ink">{feature.title}</span>
        <span className="mt-0.5 block text-sm leading-relaxed text-ink/60">{feature.desc}</span>
        {canOpen && (
          <span className="mt-1.5 inline-flex items-center gap-1 text-sm font-bold text-teal-700">
            Mở ngay <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </span>
    </>
  );
  const cls = "flex gap-3 rounded-3xl border border-ink/10 bg-white p-4 text-left shadow-sm";
  if (!canOpen) return <div className={cls}>{body}</div>;
  return (
    <button type="button" onClick={() => navigate(feature.to)} className={`${cls} transition hover:border-teal-300 hover:shadow`}>
      {body}
    </button>
  );
}

export default function IntroPage({ userAuth, onUserLogin }) {
  const mine = roleKey(userAuth?.user);
  const order = [mine, ...["student", "teacher", "parent", "admin"].filter((k) => k !== mine)];
  return (
    <>
      <StudentPageLayout widthClass="max-w-5xl">
        <StudentPageHeader
          title="Giới thiệu EduPlay"
          subtitle="Web vừa học vừa chơi cho học sinh, giáo viên và phụ huynh"
        />
        <section className="rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 to-sky-50 p-5 sm:p-7">
          <h2 className="font-display text-xl text-ink sm:text-2xl">EduPlay là gì?</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink/70 sm:text-base">
            EduPlay giúp học sinh học bài và ôn kiến thức qua trò chơi, nhiệm vụ hằng ngày,
            lộ trình học cá nhân và AI Gia Sư gợi mở. Giáo viên giao bài, điểm danh, xếp chỗ
            và theo dõi điểm nghẽn của lớp; phụ huynh xem đúng tiến độ của con mình và nhắc con
            khi sắp tới hạn; quản trị viên vận hành toàn bộ hệ thống, nội dung và phân quyền.
            Mọi tiến độ, xu, sao và thành tích đều lưu theo tài khoản để học tiếp bất cứ lúc nào.
          </p>
          {!userAuth?.user && (
            <button
              type="button"
              onClick={onUserLogin}
              className="mt-4 rounded-full bg-teal-600 px-5 py-2.5 font-bold text-white shadow-sm transition hover:bg-teal-700"
            >
              Đăng nhập để bắt đầu
            </button>
          )}
        </section>

        {order.map((key) => {
          const section = ROLE_SECTIONS[key];
          const Icon = section.icon;
          const isMine = key === mine;
          return (
            <section key={key} className="mt-8">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl text-ink">{section.title}</h2>
                {isMine && userAuth?.user && (
                  <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-800">Phần của bạn</span>
                )}
              </div>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink/60">{section.intro}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {section.features.map((f) => (
                  <FeatureCard key={f.title} feature={f} canOpen={isMine} />
                ))}
              </div>
            </section>
          );
        })}
      </StudentPageLayout>
      <BottomNav userAuth={userAuth} />
    </>
  );
}
