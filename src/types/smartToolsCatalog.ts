/**
 * Nagah Smart Teaching Tools Catalog & Registry (Prompt #10)
 * Central metadata registry for all smart teaching tools in the ecosystem.
 */

export type ToolCategory = 
  | 'DRAWING'
  | 'ANNOTATION'
  | 'FOCUS'
  | 'MAGNIFICATION'
  | 'WHITEBOARD'
  | 'PRESENTATION'
  | 'INTERACTION'
  | 'RANDOMIZATION'
  | 'TIME'
  | 'CAPTURE'
  | 'CLASSROOM'
  | 'ACCESSIBILITY';

export interface ToolCatalogItem {
  id: string;
  name: string;
  arabicName: string;
  category: ToolCategory;
  icon: string;
  description: string;
  desktopSupported: boolean;
  webSupported: boolean;
  offlineSupported: boolean;
  requiresInteractiveOverlay: boolean;
  defaultShortcut: string;
  enabled: boolean;
}

export const SMART_TOOLS_CATALOG: ToolCatalogItem[] = [
  {
    id: 'PEN',
    name: 'Freehand Pen',
    arabicName: 'قلم الرسم الحر',
    category: 'DRAWING',
    icon: 'PenTool',
    description: 'رسم حر دقيق فوق أي نافذة أو تطبيق',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+P',
    enabled: true
  },
  {
    id: 'HIGHLIGHTER',
    name: 'Highlighter',
    arabicName: 'قلم التحديد',
    category: 'ANNOTATION',
    icon: 'Highlighter',
    description: 'تحديد النصوص والمستندات بشفافية عالية',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+H',
    enabled: true
  },
  {
    id: 'WHITEBOARD',
    name: 'Smart Whiteboard',
    arabicName: 'السبورة البيضاء التفاعلية',
    category: 'WHITEBOARD',
    icon: 'Layout',
    description: 'سبورة تفاعلية متكاملة للرسم والشرح والصفحات المتعددة',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: false,
    defaultShortcut: 'CTRL+ALT+W',
    enabled: true
  },
  {
    id: 'MAGNIFIER',
    name: 'Smart Magnifier',
    arabicName: 'المقبر الذكي (العدسة المكبرة)',
    category: 'MAGNIFICATION',
    icon: 'ZoomIn',
    description: 'تكبير وتوضيح أجزاء الشاشة بدقة من 1x إلى 8x',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+M',
    enabled: true
  },
  {
    id: 'SPOTLIGHT',
    name: 'Screen Spotlight',
    arabicName: 'مصباح التركيز (Spotlight)',
    category: 'FOCUS',
    icon: 'Search',
    description: 'تعتيم الشاشة وتسليط الضوء على منطقة معينة',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+S',
    enabled: true
  },
  {
    id: 'DIMMER',
    name: 'Screen Dimmer',
    arabicName: 'تعتيم الشاشة',
    category: 'FOCUS',
    icon: 'Moon',
    description: 'تخفيف الإضاءة وتقليل الإلهاء البصري',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+D',
    enabled: true
  },
  {
    id: 'LASER',
    name: 'Laser Pointer',
    arabicName: 'المؤشر الليزري',
    category: 'PRESENTATION',
    icon: 'Flame',
    description: 'مؤشر ضوئي مؤقت يتلاشى تدريجياً',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: true,
    defaultShortcut: 'CTRL+ALT+L',
    enabled: true
  },
  {
    id: 'WHEEL_OF_FORTUNE',
    name: 'Wheel of Fortune',
    arabicName: 'عجلة الحظ والقرعة',
    category: 'RANDOMIZATION',
    icon: 'Disc',
    description: 'اختيار عشوائي تفاعلي للطلاب والأسئلة والأنشطة',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: false,
    defaultShortcut: 'CTRL+ALT+R',
    enabled: true
  },
  {
    id: 'TIMERS',
    name: 'Classroom Timers',
    arabicName: 'مؤقتات الفصل والأنشطة',
    category: 'TIME',
    icon: 'Timer',
    description: 'إدارة وقت التمارين بمرونة (عد تنازلي، ساعة توقف، بومودورو)',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: false,
    defaultShortcut: 'CTRL+ALT+T',
    enabled: true
  },
  {
    id: 'SCREEN_CAPTURE',
    name: 'Screen Capture',
    arabicName: 'التقاط الشاشة السريع',
    category: 'CAPTURE',
    icon: 'Camera',
    description: 'حفظ وتوثيق لقطات الشاشة والشرح فوريًا',
    desktopSupported: true,
    webSupported: true,
    offlineSupported: true,
    requiresInteractiveOverlay: false,
    defaultShortcut: 'CTRL+ALT+C',
    enabled: true
  }
];
