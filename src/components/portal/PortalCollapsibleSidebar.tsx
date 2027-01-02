import React, { useCallback, useState } from 'react';
import { ChevronLeft, ChevronRight, Undo2 } from 'lucide-react';

export interface PortalSidebarItem {
  id: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
  activeCls: string;
  idleCls: string;
}

interface PortalCollapsibleSidebarProps {
  storageKey: string;
  title: string;
  items: PortalSidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onGoBack?: () => void;
  goBackLabel?: string;
  footer?: React.ReactNode;
}

export const PortalCollapsibleSidebar: React.FC<PortalCollapsibleSidebarProps> = ({
  storageKey,
  title,
  items,
  activeId,
  onSelect,
  onGoBack,
  goBackLabel = 'رجوع',
  footer
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(storageKey, next ? '1' : '0');
      } catch {}
      return next;
    });
  }, [storageKey]);

  return (
    <aside
      aria-label={title}
      className={`hidden md:flex flex-col shrink-0 sticky top-3 max-h-[calc(100dvh-5.25rem)] overflow-y-auto overflow-x-hidden transition-all duration-200 [scrollbar-width:thin] ${
        collapsed ? 'w-[60px]' : 'w-[215px]'
      }`}
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 rounded-2xl p-1.5 shadow-sm flex flex-col gap-1.5">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1.5'} pt-0.5`}>
          {!collapsed && (
            <span className="text-[10.5px] font-black text-slate-500 dark:text-slate-400 truncate">
              {title}
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? 'إظهار القائمة الجانبية' : 'تصغير القائمة لأيقونات فقط'}
            aria-label={collapsed ? 'إظهار القائمة الجانبية' : 'تصغير القائمة لأيقونات فقط'}
            className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center border border-slate-200/80 dark:border-slate-700 cursor-pointer transition-colors shrink-0"
          >
            {collapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {onGoBack && (
          <button
            type="button"
            onClick={onGoBack}
            title={collapsed ? goBackLabel : undefined}
            className={`w-full rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black flex items-center border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors ${
              collapsed ? 'justify-center p-2' : 'gap-1.5 px-2.5 py-1.5'
            }`}
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">{goBackLabel}</span>}
          </button>
        )}

        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                onClick={() => onSelect(item.id)}
                className={`portal-tab-3d relative w-full rounded-xl text-xs font-black border flex items-center transition-all cursor-pointer ${
                  collapsed ? 'justify-center p-2.5' : 'justify-between gap-2 px-2.5 py-2'
                } ${isActive ? item.activeCls : item.idleCls}`}
              >
                <span className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2 min-w-0'}`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  collapsed ? (
                    <span className="absolute -top-1 -left-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono font-black flex items-center justify-center border border-white dark:border-slate-900 leading-none">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-black shrink-0 ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </nav>

        {!collapsed && footer && (
          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
            {footer}
          </div>
        )}
      </div>
    </aside>
  );
};
