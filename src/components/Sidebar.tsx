import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCenter } from '../context/CenterContext';
import { hasPermission } from '../utils/permissions';
import {
  CheckSquare,
  LayoutDashboard,
  Globe,
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  Users2,
  CalendarCheck2,
  CalendarDays,
  Wallet,
  Receipt,
  Star,
  FileSpreadsheet,
  Link2,
  MessageSquare,
  BarChart3,
  Award,
  Building,
  History,
  Settings,
  ChevronLeft,
  Menu,
  Calendar,
  Brain,
  Zap,
  Activity,
  Gauge
} from 'lucide-react';

interface SidebarProps {
  currentView?: string;
  activeTab?: string;
  onNavigate?: (view: string) => void;
  onTabChange?: (view: string) => void;
  isCollapsed: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
  onToggleCollapse?: () => void;
  isMobile?: boolean;
}

interface NavColorTheme {
  idle: string;
  active: string;
  iconIdle: string;
  iconActive: string;
  indicator: string;
}

const NAV_COLOR_THEMES: Record<string, NavColorTheme> = {
  dashboard: {
    idle: 'bg-gradient-to-l from-amber-50/90 via-white to-orange-50/70 text-amber-950 border-amber-200/70 hover:from-amber-100/95 hover:via-amber-50/90 hover:to-orange-100/80 hover:border-amber-300/90 hover:shadow-[0_4px_14px_-2px_rgba(245,158,11,0.22)] dark:from-amber-500/14 dark:via-slate-900/90 dark:to-orange-500/10 dark:text-amber-100 dark:border-amber-400/25 dark:hover:from-amber-500/24 dark:hover:via-slate-900/80 dark:hover:to-orange-500/18 dark:hover:border-amber-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(251,191,36,0.24)]',
    active: 'bg-gradient-to-l from-amber-300 via-amber-200 to-orange-200 text-slate-950 border-amber-400 shadow-[0_6px_18px_-3px_rgba(245,158,11,0.42)] dark:from-amber-500/40 dark:via-amber-400/28 dark:to-orange-500/25 dark:text-amber-50 dark:border-amber-300/75 dark:shadow-[0_0_20px_-3px_rgba(251,191,36,0.45)]',
    iconIdle: 'text-amber-600 group-hover:text-amber-700 dark:text-amber-300 dark:group-hover:text-amber-200',
    iconActive: 'text-amber-950 dark:text-amber-200',
    indicator: 'bg-amber-700 dark:bg-amber-300'
  },
  nagah_book: {
    idle: 'bg-gradient-to-l from-sky-50/90 via-white to-blue-50/70 text-sky-950 border-sky-200/70 hover:from-sky-100/95 hover:via-sky-50/90 hover:to-blue-100/80 hover:border-sky-300/90 hover:shadow-[0_4px_14px_-2px_rgba(14,165,233,0.2)] dark:from-sky-500/14 dark:via-slate-900/90 dark:to-blue-500/10 dark:text-sky-100 dark:border-sky-400/25 dark:hover:from-sky-500/24 dark:hover:via-slate-900/80 dark:hover:to-blue-500/18 dark:hover:border-sky-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(56,189,248,0.24)]',
    active: 'bg-gradient-to-l from-sky-300 via-sky-200 to-blue-200 text-slate-950 border-sky-400 shadow-[0_6px_18px_-3px_rgba(14,165,233,0.38)] dark:from-sky-500/40 dark:via-sky-400/28 dark:to-blue-500/25 dark:text-sky-50 dark:border-sky-300/75 dark:shadow-[0_0_20px_-3px_rgba(56,189,248,0.45)]',
    iconIdle: 'text-sky-600 group-hover:text-sky-700 dark:text-sky-300 dark:group-hover:text-sky-200',
    iconActive: 'text-sky-950 dark:text-sky-200',
    indicator: 'bg-sky-700 dark:bg-sky-300'
  },
  trainers: {
    idle: 'bg-gradient-to-l from-violet-50/90 via-white to-purple-50/70 text-violet-950 border-violet-200/70 hover:from-violet-100/95 hover:via-violet-50/90 hover:to-purple-100/80 hover:border-violet-300/90 hover:shadow-[0_4px_14px_-2px_rgba(139,92,246,0.2)] dark:from-violet-500/14 dark:via-slate-900/90 dark:to-purple-500/10 dark:text-violet-100 dark:border-violet-400/25 dark:hover:from-violet-500/24 dark:hover:via-slate-900/80 dark:hover:to-purple-500/18 dark:hover:border-violet-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(167,139,250,0.24)]',
    active: 'bg-gradient-to-l from-violet-300 via-violet-200 to-purple-200 text-slate-950 border-violet-400 shadow-[0_6px_18px_-3px_rgba(139,92,246,0.38)] dark:from-violet-500/40 dark:via-violet-400/28 dark:to-purple-500/25 dark:text-violet-50 dark:border-violet-300/75 dark:shadow-[0_0_20px_-3px_rgba(167,139,250,0.45)]',
    iconIdle: 'text-violet-600 group-hover:text-violet-700 dark:text-violet-300 dark:group-hover:text-violet-200',
    iconActive: 'text-violet-950 dark:text-violet-200',
    indicator: 'bg-violet-700 dark:bg-violet-300'
  },
  trainees: {
    idle: 'bg-gradient-to-l from-emerald-50/90 via-white to-teal-50/70 text-emerald-950 border-emerald-200/70 hover:from-emerald-100/95 hover:via-emerald-50/90 hover:to-teal-100/80 hover:border-emerald-300/90 hover:shadow-[0_4px_14px_-2px_rgba(16,185,129,0.2)] dark:from-emerald-500/14 dark:via-slate-900/90 dark:to-teal-500/10 dark:text-emerald-100 dark:border-emerald-400/25 dark:hover:from-emerald-500/24 dark:hover:via-slate-900/80 dark:hover:to-teal-500/18 dark:hover:border-emerald-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(52,211,153,0.24)]',
    active: 'bg-gradient-to-l from-emerald-300 via-emerald-200 to-teal-200 text-slate-950 border-emerald-400 shadow-[0_6px_18px_-3px_rgba(16,185,129,0.38)] dark:from-emerald-500/40 dark:via-emerald-400/28 dark:to-teal-500/25 dark:text-emerald-50 dark:border-emerald-300/75 dark:shadow-[0_0_20px_-3px_rgba(52,211,153,0.45)]',
    iconIdle: 'text-emerald-600 group-hover:text-emerald-700 dark:text-emerald-300 dark:group-hover:text-emerald-200',
    iconActive: 'text-emerald-950 dark:text-emerald-200',
    indicator: 'bg-emerald-700 dark:bg-emerald-300'
  },
  programs: {
    idle: 'bg-gradient-to-l from-indigo-50/90 via-white to-blue-50/70 text-indigo-950 border-indigo-200/70 hover:from-indigo-100/95 hover:via-indigo-50/90 hover:to-blue-100/80 hover:border-indigo-300/90 hover:shadow-[0_4px_14px_-2px_rgba(99,102,241,0.2)] dark:from-indigo-500/14 dark:via-slate-900/90 dark:to-blue-500/10 dark:text-indigo-100 dark:border-indigo-400/25 dark:hover:from-indigo-500/24 dark:hover:via-slate-900/80 dark:hover:to-blue-500/18 dark:hover:border-indigo-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(129,140,248,0.24)]',
    active: 'bg-gradient-to-l from-indigo-300 via-indigo-200 to-blue-200 text-slate-950 border-indigo-400 shadow-[0_6px_18px_-3px_rgba(99,102,241,0.38)] dark:from-indigo-500/40 dark:via-indigo-400/28 dark:to-blue-500/25 dark:text-indigo-50 dark:border-indigo-300/75 dark:shadow-[0_0_20px_-3px_rgba(129,140,248,0.45)]',
    iconIdle: 'text-indigo-600 group-hover:text-indigo-700 dark:text-indigo-300 dark:group-hover:text-indigo-200',
    iconActive: 'text-indigo-950 dark:text-indigo-200',
    indicator: 'bg-indigo-700 dark:bg-indigo-300'
  },
  courses: {
    idle: 'bg-gradient-to-l from-cyan-50/90 via-white to-teal-50/70 text-cyan-950 border-cyan-200/70 hover:from-cyan-100/95 hover:via-cyan-50/90 hover:to-teal-100/80 hover:border-cyan-300/90 hover:shadow-[0_4px_14px_-2px_rgba(6,182,212,0.2)] dark:from-cyan-500/14 dark:via-slate-900/90 dark:to-teal-500/10 dark:text-cyan-100 dark:border-cyan-400/25 dark:hover:from-cyan-500/24 dark:hover:via-slate-900/80 dark:hover:to-teal-500/18 dark:hover:border-cyan-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(34,211,238,0.24)]',
    active: 'bg-gradient-to-l from-cyan-300 via-cyan-200 to-teal-200 text-slate-950 border-cyan-400 shadow-[0_6px_18px_-3px_rgba(6,182,212,0.38)] dark:from-cyan-500/40 dark:via-cyan-400/28 dark:to-teal-500/25 dark:text-cyan-50 dark:border-cyan-300/75 dark:shadow-[0_0_20px_-3px_rgba(34,211,238,0.45)]',
    iconIdle: 'text-cyan-600 group-hover:text-cyan-700 dark:text-cyan-300 dark:group-hover:text-cyan-200',
    iconActive: 'text-cyan-950 dark:text-cyan-200',
    indicator: 'bg-cyan-700 dark:bg-cyan-300'
  },
  groups: {
    idle: 'bg-gradient-to-l from-fuchsia-50/90 via-white to-pink-50/70 text-fuchsia-950 border-fuchsia-200/70 hover:from-fuchsia-100/95 hover:via-fuchsia-50/90 hover:to-pink-100/80 hover:border-fuchsia-300/90 hover:shadow-[0_4px_14px_-2px_rgba(217,70,239,0.2)] dark:from-fuchsia-500/14 dark:via-slate-900/90 dark:to-pink-500/10 dark:text-fuchsia-100 dark:border-fuchsia-400/25 dark:hover:from-fuchsia-500/24 dark:hover:via-slate-900/80 dark:hover:to-pink-500/18 dark:hover:border-fuchsia-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(232,121,249,0.24)]',
    active: 'bg-gradient-to-l from-fuchsia-300 via-fuchsia-200 to-pink-200 text-slate-950 border-fuchsia-400 shadow-[0_6px_18px_-3px_rgba(217,70,239,0.38)] dark:from-fuchsia-500/40 dark:via-fuchsia-400/28 dark:to-pink-500/25 dark:text-fuchsia-50 dark:border-fuchsia-300/75 dark:shadow-[0_0_20px_-3px_rgba(232,121,249,0.45)]',
    iconIdle: 'text-fuchsia-600 group-hover:text-fuchsia-700 dark:text-fuchsia-300 dark:group-hover:text-fuchsia-200',
    iconActive: 'text-fuchsia-950 dark:text-fuchsia-200',
    indicator: 'bg-fuchsia-700 dark:bg-fuchsia-300'
  },
  interactive: {
    idle: 'bg-gradient-to-l from-orange-50/90 via-white to-amber-50/70 text-orange-950 border-orange-200/70 hover:from-orange-100/95 hover:via-orange-50/90 hover:to-amber-100/80 hover:border-orange-300/90 hover:shadow-[0_4px_14px_-2px_rgba(249,115,22,0.2)] dark:from-orange-500/14 dark:via-slate-900/90 dark:to-amber-500/10 dark:text-orange-100 dark:border-orange-400/25 dark:hover:from-orange-500/24 dark:hover:via-slate-900/80 dark:hover:to-amber-500/18 dark:hover:border-orange-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(251,146,60,0.24)]',
    active: 'bg-gradient-to-l from-orange-300 via-orange-200 to-amber-200 text-slate-950 border-orange-400 shadow-[0_6px_18px_-3px_rgba(249,115,22,0.38)] dark:from-orange-500/40 dark:via-orange-400/28 dark:to-amber-500/25 dark:text-orange-50 dark:border-orange-300/75 dark:shadow-[0_0_20px_-3px_rgba(251,146,60,0.45)]',
    iconIdle: 'text-orange-600 group-hover:text-orange-700 dark:text-orange-300 dark:group-hover:text-orange-200',
    iconActive: 'text-orange-950 dark:text-orange-200',
    indicator: 'bg-orange-700 dark:bg-orange-300'
  },
  finance: {
    idle: 'bg-gradient-to-l from-teal-50/90 via-white to-emerald-50/70 text-teal-950 border-teal-200/70 hover:from-teal-100/95 hover:via-teal-50/90 hover:to-emerald-100/80 hover:border-teal-300/90 hover:shadow-[0_4px_14px_-2px_rgba(20,184,166,0.2)] dark:from-teal-500/14 dark:via-slate-900/90 dark:to-emerald-500/10 dark:text-teal-100 dark:border-teal-400/25 dark:hover:from-teal-500/24 dark:hover:via-slate-900/80 dark:hover:to-emerald-500/18 dark:hover:border-teal-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(45,212,191,0.24)]',
    active: 'bg-gradient-to-l from-teal-300 via-teal-200 to-emerald-200 text-slate-950 border-teal-400 shadow-[0_6px_18px_-3px_rgba(20,184,166,0.38)] dark:from-teal-500/40 dark:via-teal-400/28 dark:to-emerald-500/25 dark:text-teal-50 dark:border-teal-300/75 dark:shadow-[0_0_20px_-3px_rgba(45,212,191,0.45)]',
    iconIdle: 'text-teal-600 group-hover:text-teal-700 dark:text-teal-300 dark:group-hover:text-teal-200',
    iconActive: 'text-teal-950 dark:text-teal-200',
    indicator: 'bg-teal-700 dark:bg-teal-300'
  },
  exams: {
    idle: 'bg-gradient-to-l from-rose-50/90 via-white to-pink-50/70 text-rose-950 border-rose-200/70 hover:from-rose-100/95 hover:via-rose-50/90 hover:to-pink-100/80 hover:border-rose-300/90 hover:shadow-[0_4px_14px_-2px_rgba(244,63,94,0.2)] dark:from-rose-500/14 dark:via-slate-900/90 dark:to-pink-500/10 dark:text-rose-100 dark:border-rose-400/25 dark:hover:from-rose-500/24 dark:hover:via-slate-900/80 dark:hover:to-pink-500/18 dark:hover:border-rose-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(251,113,133,0.24)]',
    active: 'bg-gradient-to-l from-rose-300 via-rose-200 to-pink-200 text-slate-950 border-rose-400 shadow-[0_6px_18px_-3px_rgba(244,63,94,0.38)] dark:from-rose-500/40 dark:via-rose-400/28 dark:to-pink-500/25 dark:text-rose-50 dark:border-rose-300/75 dark:shadow-[0_0_20px_-3px_rgba(251,113,133,0.45)]',
    iconIdle: 'text-rose-600 group-hover:text-rose-700 dark:text-rose-300 dark:group-hover:text-rose-200',
    iconActive: 'text-rose-950 dark:text-rose-200',
    indicator: 'bg-rose-700 dark:bg-rose-300'
  },
  messages: {
    idle: 'bg-gradient-to-l from-blue-50/90 via-white to-indigo-50/70 text-blue-950 border-blue-200/70 hover:from-blue-100/95 hover:via-blue-50/90 hover:to-indigo-100/80 hover:border-blue-300/90 hover:shadow-[0_4px_14px_-2px_rgba(59,130,246,0.2)] dark:from-blue-500/14 dark:via-slate-900/90 dark:to-indigo-500/10 dark:text-blue-100 dark:border-blue-400/25 dark:hover:from-blue-500/24 dark:hover:via-slate-900/80 dark:hover:to-indigo-500/18 dark:hover:border-blue-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(96,165,250,0.24)]',
    active: 'bg-gradient-to-l from-blue-300 via-blue-200 to-indigo-200 text-slate-950 border-blue-400 shadow-[0_6px_18px_-3px_rgba(59,130,246,0.38)] dark:from-blue-500/40 dark:via-blue-400/28 dark:to-indigo-500/25 dark:text-blue-50 dark:border-blue-300/75 dark:shadow-[0_0_20px_-3px_rgba(96,165,250,0.45)]',
    iconIdle: 'text-blue-600 group-hover:text-blue-700 dark:text-blue-300 dark:group-hover:text-blue-200',
    iconActive: 'text-blue-950 dark:text-blue-200',
    indicator: 'bg-blue-700 dark:bg-blue-300'
  },
  certificates: {
    idle: 'bg-gradient-to-l from-yellow-50/95 via-white to-amber-50/75 text-yellow-950 border-yellow-200/80 hover:from-yellow-100/95 hover:via-yellow-50/90 hover:to-amber-100/85 hover:border-yellow-300/90 hover:shadow-[0_4px_14px_-2px_rgba(234,179,8,0.22)] dark:from-yellow-500/14 dark:via-slate-900/90 dark:to-amber-500/10 dark:text-yellow-100 dark:border-yellow-400/25 dark:hover:from-yellow-500/24 dark:hover:via-slate-900/80 dark:hover:to-amber-500/18 dark:hover:border-yellow-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(250,204,21,0.24)]',
    active: 'bg-gradient-to-l from-yellow-300 via-yellow-200 to-amber-200 text-slate-950 border-yellow-400 shadow-[0_6px_18px_-3px_rgba(234,179,8,0.4)] dark:from-yellow-500/40 dark:via-yellow-400/28 dark:to-amber-500/25 dark:text-yellow-50 dark:border-yellow-300/75 dark:shadow-[0_0_20px_-3px_rgba(250,204,21,0.45)]',
    iconIdle: 'text-yellow-600 group-hover:text-yellow-700 dark:text-yellow-300 dark:group-hover:text-yellow-200',
    iconActive: 'text-yellow-950 dark:text-yellow-200',
    indicator: 'bg-yellow-700 dark:bg-yellow-300'
  },
  branches: {
    idle: 'bg-gradient-to-l from-purple-50/90 via-white to-indigo-50/70 text-purple-950 border-purple-200/70 hover:from-purple-100/95 hover:via-purple-50/90 hover:to-indigo-100/80 hover:border-purple-300/90 hover:shadow-[0_4px_14px_-2px_rgba(168,85,247,0.2)] dark:from-purple-500/14 dark:via-slate-900/90 dark:to-indigo-500/10 dark:text-purple-100 dark:border-purple-400/25 dark:hover:from-purple-500/24 dark:hover:via-slate-900/80 dark:hover:to-indigo-500/18 dark:hover:border-purple-300/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(192,132,252,0.24)]',
    active: 'bg-gradient-to-l from-purple-300 via-purple-200 to-indigo-200 text-slate-950 border-purple-400 shadow-[0_6px_18px_-3px_rgba(168,85,247,0.38)] dark:from-purple-500/40 dark:via-purple-400/28 dark:to-indigo-500/25 dark:text-purple-50 dark:border-purple-300/75 dark:shadow-[0_0_20px_-3px_rgba(192,132,252,0.45)]',
    iconIdle: 'text-purple-600 group-hover:text-purple-700 dark:text-purple-300 dark:group-hover:text-purple-200',
    iconActive: 'text-purple-950 dark:text-purple-200',
    indicator: 'bg-purple-700 dark:bg-purple-300'
  },
  settings: {
    idle: 'bg-gradient-to-l from-slate-100/90 via-white to-violet-50/75 text-slate-800 border-slate-200/85 hover:from-slate-200/80 hover:via-violet-50/80 hover:to-indigo-100/75 hover:border-violet-300/80 hover:shadow-[0_4px_14px_-2px_rgba(100,116,139,0.2)] dark:from-slate-700/35 dark:via-slate-900/90 dark:to-violet-500/12 dark:text-slate-100 dark:border-slate-600/40 dark:hover:from-slate-700/55 dark:hover:via-slate-900/80 dark:hover:to-violet-500/22 dark:hover:border-violet-400/50 dark:hover:shadow-[0_4px_16px_-2px_rgba(148,163,184,0.25)]',
    active: 'bg-gradient-to-l from-slate-300 via-violet-200 to-indigo-200 text-slate-950 border-violet-400 shadow-[0_6px_18px_-3px_rgba(100,116,139,0.35)] dark:from-slate-600/55 dark:via-violet-500/32 dark:to-indigo-500/30 dark:text-white dark:border-violet-300/75 dark:shadow-[0_0_20px_-3px_rgba(167,139,250,0.42)]',
    iconIdle: 'text-slate-600 group-hover:text-violet-700 dark:text-slate-300 dark:group-hover:text-violet-200',
    iconActive: 'text-slate-950 dark:text-violet-200',
    indicator: 'bg-slate-800 dark:bg-violet-300'
  }
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  activeTab,
  onNavigate,
  onTabChange,
  isCollapsed,
  setIsCollapsed,
  onToggleCollapse,
  isMobile = false
}) => {
  const { user } = useAuth();
  const { settings } = useCenter();
  const current = currentView || activeTab || 'dashboard';

  const handleNav = (id: string) => {
    if (onNavigate) onNavigate(id);
    if (onTabChange) onTabChange(id);

    // Auto-close on mobile when navigation occurs
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      handleToggle();
    }
  };

  const handleToggle = () => {
    if (onToggleCollapse) onToggleCollapse();
    else if (setIsCollapsed) setIsCollapsed(!isCollapsed);
  };

  const allNavItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard, roles: ['super_admin', 'branch_manager', 'admin_staff', 'accountant', 'receptionist'] },
    { id: 'nagah_book', label: 'النجاح بوك', icon: Globe, roles: ['super_admin', 'branch_manager', 'admin_staff', 'accountant', 'receptionist', 'trainer'] },
    { id: 'trainers', label: 'المدربون', icon: GraduationCap, roles: ['super_admin', 'branch_manager', 'admin_staff'] },
    { id: 'trainees', label: 'المتدربون', icon: Users, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist', 'trainer'] },
    { id: 'programs', label: 'البرامج التدريبية', icon: Layers, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist'] },
    { id: 'courses', label: 'الدورات التدريبية', icon: BookOpen, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist', 'trainer'] },
    { id: 'groups', label: 'المجموعات التدريبية', icon: Users2, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist', 'trainer'] },
    { id: 'interactive', label: 'الجلسات التفاعلية', icon: CalendarCheck2, roles: ['super_admin', 'branch_manager', 'admin_staff', 'trainer', 'general_manager'] },
    { id: 'finance', label: 'الخزنة والحسابات', icon: Wallet, roles: ['super_admin', 'branch_manager', 'admin_staff', 'accountant'] },
    { id: 'exams', label: 'الاختبارات والواجبات', icon: FileSpreadsheet, roles: ['super_admin', 'branch_manager', 'admin_staff', 'trainer'] },
    { id: 'messages', label: 'الرسائل والتواصل', icon: MessageSquare, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist'] },
    { id: 'certificates', label: 'الشهادات', icon: Award, roles: ['super_admin', 'branch_manager', 'admin_staff', 'receptionist'] },
    { id: 'branches', label: 'الفروع', icon: Building, roles: ['super_admin'] },
    { id: 'settings', label: 'إعدادات النظام', icon: Settings, roles: ['super_admin'] }
  ];

  const visibleItems = allNavItems.filter(item => hasPermission(user, settings, item.id));

  return (
    <>
      {/* Mobile-only backdrop overlay when sidebar drawer is expanded on small screens */}
      {!isCollapsed && (
        <div
          onClick={handleToggle}
          className="md:hidden fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 transition-all duration-300 animate-fadeIn"
        />
      )}

      <aside
        className={`bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-l border-slate-200/90 dark:border-slate-800/90 transition-all duration-200 flex flex-col justify-between select-none no-print sidebar-container fixed top-0 bottom-0 right-0 h-screen max-h-screen overflow-hidden z-50 md:relative md:top-auto md:bottom-auto md:right-auto md:h-full md:max-h-full md:z-20 shrink-0 ${
          isCollapsed
            ? 'w-14 xl:w-16 translate-x-full md:translate-x-0 shadow-lg md:shadow-none'
            : 'w-60 xl:w-64 translate-x-0 shadow-2xl md:shadow-none'
        }`}
      >
        {/* Top Section: Toggle button and Navigation List */}
        <div className="flex-1 py-2.5 px-1.5 overflow-y-auto custom-scrollbar space-y-1.5">
          <div className="flex items-center justify-between px-2 mb-1">
            {!isCollapsed && (
              <span className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                القائمة الرئيسية
              </span>
            )}
            <button
              onClick={handleToggle}
              className="p-1.5 rounded-xl bg-gradient-to-l from-slate-100 to-indigo-50/70 dark:from-slate-800 dark:to-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-white border border-slate-200/80 dark:border-slate-700/70 transition-all duration-150 mr-auto cursor-pointer"
              title={isCollapsed ? 'توسيع القائمة' : 'تصغير القائمة'}
            >
              {isCollapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="space-y-1.5">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = current === item.id || (item.id === 'audit' && current === 'audit_logs');
              const theme = NAV_COLOR_THEMES[item.id] || NAV_COLOR_THEMES.dashboard;

              return (
                <button
                  key={item.id}
                  id={isMobile ? `nav-btn-mobile-${item.id}` : `nav-btn-${item.id}`}
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center ${
                    isCollapsed ? 'justify-center px-1.5 py-2' : 'gap-2.5 px-3 py-2'
                  } rounded-xl text-xs transition-all duration-150 text-right group cursor-pointer border ${
                    isActive ? `${theme.active} font-black` : `${theme.idle} font-bold`
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      isActive ? `${theme.iconActive} stroke-[2.4]` : `${theme.iconIdle} stroke-2`
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate leading-none tracking-wide text-current">{item.label}</span>
                  )}
                  {!isCollapsed && isActive && (
                    <span className={`mr-auto w-1.5 h-3.5 rounded-full ${theme.indicator} opacity-85 shrink-0`} />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};
