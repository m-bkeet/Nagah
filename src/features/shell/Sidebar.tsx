import React from 'react';
import { 
  LayoutDashboard, 
  Monitor, 
  Sparkles, 
  BookOpen, 
  Users, 
  Bot, 
  Headphones, 
  Calendar, 
  X, 
  GraduationCap, 
  Briefcase, 
  Landmark, 
  Receipt,
  FileCheck2,
  FileText,
  Building2,
  FileSpreadsheet, 
  UserCheck, 
  ChevronRight, 
  ChevronLeft, 
  Settings, 
  Award, 
  Layers, 
  Presentation, 
  Flame, 
  Share2,
  Mail,
  ChevronDown
} from 'lucide-react';
import { NAVIGATION_ITEMS, NavigationItem } from '../../core/constants/navigation';
import { Tooltip } from '../../components/ui/Tooltip';
import { useLanguage } from '../../core/i18n/LanguageContext';

interface SidebarProps {
  activeModuleId: string;
  onSelectModule: (id: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModuleId,
  onSelectModule,
  isOpenMobile,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
}) => {
  const { isRTL, dir } = useLanguage();

  const getIcon = (iconName: string) => {
    const props = { className: 'w-4 h-4 shrink-0' };
    switch (iconName) {
      case 'LayoutDashboard': return <LayoutDashboard {...props} />;
      case 'GraduationCap': return <Users {...props} />;
      case 'Users': return <Users {...props} />;
      case 'BookOpen': return <BookOpen {...props} />;
      case 'Calendar': return <Calendar {...props} />;
      case 'Headphones': return <Headphones {...props} />;
      case 'Monitor': return <Monitor {...props} />;
      case 'Sparkles': return <Sparkles {...props} />;
      case 'Landmark': return <Landmark {...props} />;
      case 'Receipt': return <Receipt {...props} />;
      case 'FileCheck2': return <FileCheck2 {...props} />;
      case 'FileText': return <FileText {...props} />;
      case 'Building2': return <Building2 {...props} />;
      case 'FileSpreadsheet': return <FileSpreadsheet {...props} />;
      case 'Bot': return <Bot {...props} />;
      case 'UserCheck': return <UserCheck {...props} />;
      case 'Briefcase': return <Briefcase {...props} />;
      case 'Award': return <Award {...props} />;
      case 'Settings': return <Settings {...props} />;
      case 'Layers': return <Layers {...props} />;
      case 'Presentation': return <Presentation {...props} />;
      case 'Flame': return <Flame {...props} />;
      case 'Share2': return <Share2 {...props} />;
      case 'Mail': return <Mail {...props} />;
      default: return <LayoutDashboard {...props} />;
    }
  };

  const getItemTitle = (item: NavigationItem) => {
    if (item.id === 'students') return 'المتدربون';
    if (item.id === 'schedules') return 'المحاضرات';
    return isRTL ? item.shortTitleArabic : item.shortTitleEnglish;
  };

  const renderNavItems = (items: NavigationItem[]) => {
    return items.map((item) => {
      const isActive = item.id === activeModuleId;
      const title = getItemTitle(item);

      const buttonContent = (
        <button
          key={item.id}
          onClick={() => {
            onSelectModule(item.id);
            onCloseMobile();
          }}
          className={`w-full group relative flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-150 cursor-pointer ${
            isRTL ? 'text-right' : 'text-left'
          } ${
            isCollapsed ? 'justify-center px-1.5' : ''
          } ${
            isActive
              ? 'bg-[#291f0c]/90 text-amber-400 font-bold border border-amber-500/40 shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 font-medium'
          }`}
        >
          {/* Active indicator dot on right side */}
          {isActive && !isCollapsed && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-xs shadow-amber-400" />
          )}

          <div
            className={`shrink-0 transition-transform duration-150 group-hover:scale-105 ${
              isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-200'
            }`}
          >
            {getIcon(item.iconName)}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0 flex items-center justify-between gap-1">
              <span className="text-xs font-semibold tracking-tight truncate">{title}</span>
            </div>
          )}
        </button>
      );

      return isCollapsed ? (
        <Tooltip key={item.id} content={title} position={isRTL ? 'left' : 'right'}>
          {buttonContent}
        </Tooltip>
      ) : (
        <React.Fragment key={item.id}>{buttonContent}</React.Fragment>
      );
    });
  };

  const topItems = NAVIGATION_ITEMS.filter((item) => !item.isBottom);
  const bottomItems = NAVIGATION_ITEMS.filter((item) => item.isBottom);

  const sidebarPositionClass = isRTL
    ? `right-0 border-l border-slate-800/80 ${
        isOpenMobile ? 'translate-x-0 !w-64' : 'translate-x-full lg:translate-x-0'
      }`
    : `left-0 border-r border-slate-800/80 ${
        isOpenMobile ? 'translate-x-0 !w-64' : '-translate-x-full lg:translate-x-0'
      }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container in Dark Theme */}
      <aside
        className={`fixed top-0 bottom-0 z-50 bg-[#0b1329]/70 backdrop-blur-md text-slate-200 flex flex-col transition-all duration-200 ease-out shadow-xl ${sidebarPositionClass} ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
        dir={dir}
      >
        {/* Top Header / Category title */}
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-slate-800/80">
          {!isCollapsed && (
            <div className="flex items-center gap-1 text-slate-400 font-bold text-xs">
              <span>القائمة الرئيسية</span>
            </div>
          )}

          <div className="flex items-center">
            {/* Collapse Toggle for Desktop */}
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title={isCollapsed ? 'توسيع' : 'تصغير'}
            >
              {isRTL ? (
                isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />
              ) : (
                isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />
              )}
            </button>
            {/* Mobile Close Button */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Modules (Top) */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 no-scrollbar">
          {renderNavItems(topItems)}
        </div>

        {/* Navigation Modules (Bottom) */}
        <div className="p-2 space-y-1 border-t border-slate-800/80 bg-slate-900/40">
          {renderNavItems(bottomItems)}
        </div>
      </aside>
    </>
  );
};
