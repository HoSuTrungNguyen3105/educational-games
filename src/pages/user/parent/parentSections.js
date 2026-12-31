import {
  LayoutDashboard, Users, Flame, CalendarDays,
  ClipboardList, ListChecks, Bell, Gamepad2, Settings, BarChart3, MoonStar,
  CalendarCheck, FileText, NotebookPen, MessageCircle, Target, History,
  BookOpen,
} from "lucide-react";

export const SECTIONS = [
  { id: "overview", label: "Tổng quan của con", icon: LayoutDashboard, childScoped: true },
  { id: "today", label: "Hôm nay của các con", icon: CalendarCheck },
  { id: "weekly-report", label: "Báo cáo tuần", icon: BarChart3, childScoped: true },
  { id: "children", label: "Quản lí con", icon: Users },
  { id: "heatmap", label: "Bản đồ nhiệt điểm mù", icon: Flame, childScoped: true },
  { id: "schedule", label: "Lịch học tuần", icon: CalendarDays, childScoped: true },
  { id: "assignments", label: "Bài tập đã giao", icon: ClipboardList, childScoped: true },
  { id: "daily-tasks", label: "Nhiệm vụ ngày", icon: ListChecks, childScoped: true },
  { id: "english-b1", label: "English B1 của con", icon: BookOpen, childScoped: true },
  { id: "controls", label: "Giới hạn giờ chơi", icon: MoonStar, childScoped: true },
  { id: "attendance", label: "Điểm danh của con", icon: CalendarCheck, childScoped: true },
  { id: "leave", label: "Xin nghỉ học", icon: FileText, childScoped: true },
  { id: "comments", label: "Nhận xét giáo viên", icon: NotebookPen, childScoped: true },
  { id: "messages", label: "Nhắn giáo viên", icon: MessageCircle, childScoped: true },
  { id: "goals", label: "Mục tiêu & thưởng", icon: Target, childScoped: true },
  { id: "class-ops", label: "Lớp học & gia đình", icon: Target, childScoped: true },
  { id: "login-history", label: "Lịch sử đăng nhập", icon: History, childScoped: true },
  { id: "notifications", label: "Thông báo", icon: Bell },
  { id: "play", label: "Chơi cùng con", icon: Gamepad2 },
  { id: "settings", label: "Cài đặt tài khoản", icon: Settings },
];
