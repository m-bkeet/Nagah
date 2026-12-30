/**
 * Nagah Smart Teaching Tools & Desktop Foundation Contracts (Prompt #07)
 */

export type ToolId = 
  | 'WHITEBOARD'
  | 'SCREEN_SPOTLIGHT'
  | 'QUIZ_BUZZER'
  | 'ATTENTION_TIMER'
  | 'SCREEN_RECORDER'
  | 'STUDENT_PICKER';

export interface SmartToolDefinition {
  id: ToolId;
  nameAr: string;
  descriptionAr: string;
  icon: string;
  category: 'TEACHING' | 'INTERACTION' | 'ASSESSMENT';
  defaultShortcut: string;
  isOverlayCompatible: boolean;
}

export interface ToolState {
  toolId: ToolId;
  isActive: boolean;
  isMinimized: boolean;
  settings: Record<string, any>;
}

export interface GlobalShortcutConfig {
  shortcut: string;
  actionId: string;
  description: string;
  enabled: boolean;
}

export interface DesktopToolPermissions {
  allowFloatingOverlay: boolean;
  allowGlobalShortcuts: boolean;
  allowSystemTray: boolean;
  requiresAdminPrivileges: boolean;
}

export const DEFAULT_SMART_TOOLS: SmartToolDefinition[] = [
  {
    id: 'WHITEBOARD',
    nameAr: 'السبورة الذكية العائمة',
    descriptionAr: 'رسم وتوضيح فوري فوق الشاشة والبرامج المفتوحة',
    icon: 'PenTool',
    category: 'TEACHING',
    defaultShortcut: 'CTRL+ALT+N',
    isOverlayCompatible: true
  },
  {
    id: 'SCREEN_SPOTLIGHT',
    nameAr: 'مصباح التركيز (Spotlight)',
    descriptionAr: 'تعتيم الشاشة وتسليط الضوء على منطقة معينة',
    icon: 'Search',
    category: 'TEACHING',
    defaultShortcut: 'CTRL+ALT+S',
    isOverlayCompatible: true
  },
  {
    id: 'QUIZ_BUZZER',
    nameAr: 'جرس المسابقات السريع',
    descriptionAr: 'تفعيل جرس تفاعلي لمشاركة الطلاب الفورية',
    icon: 'Bell',
    category: 'INTERACTION',
    defaultShortcut: 'CTRL+ALT+B',
    isOverlayCompatible: false
  },
  {
    id: 'ATTENTION_TIMER',
    nameAr: 'مؤقت التركيز والنشاط',
    descriptionAr: 'إدارة وقت التمارين والأنشطة التدريبية',
    icon: 'Timer',
    category: 'ASSESSMENT',
    defaultShortcut: 'CTRL+ALT+T',
    isOverlayCompatible: true
  }
];
