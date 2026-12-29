import React, { useState, useRef } from 'react';

interface TooltipProps {
  content: string | React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
  className?: string;
  delay?: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'auto',
  className = '',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [computedPosition, setComputedPosition] = useState<'top' | 'bottom' | 'left' | 'right'>('bottom');
  const [horizontalAlign, setHorizontalAlign] = useState<'center' | 'left' | 'right'>('center');
  const triggerRef = useRef<HTMLDivElement | null>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
      
      if (position !== 'auto') {
        setComputedPosition(position);
      } else {
        // Fallback auto calculation
        setComputedPosition('bottom');
      }

      // Horizontal boundary prevention
      if (rect.left < 110) {
        setHorizontalAlign('left');
      } else if (rect.right > viewportWidth - 110) {
        setHorizontalAlign('right');
      } else {
        setHorizontalAlign('center');
      }
    }
    setIsVisible(true);
  };

  const getPositionClasses = () => {
    let posClass = '';
    if (computedPosition === 'bottom') {
      posClass = 'top-full mt-2.5';
    } else if (computedPosition === 'top') {
      posClass = 'bottom-full mb-2.5';
    } else if (computedPosition === 'left') {
      return 'right-full mr-2.5 top-1/2 -translate-y-1/2';
    } else if (computedPosition === 'right') {
      return 'left-full ml-2.5 top-1/2 -translate-y-1/2';
    }

    if (horizontalAlign === 'left') {
      return `${posClass} left-0`;
    } else if (horizontalAlign === 'right') {
      return `${posClass} right-0`;
    }
    return `${posClass} left-1/2 -translate-x-1/2`;
  };

  return (
    <div
      ref={triggerRef}
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={handleMouseEnter}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      {isVisible && content && (
        <div
          role="tooltip"
          className={`absolute z-[99999] px-3 py-1.5 text-[11px] font-bold text-amber-200 bg-slate-900/95 backdrop-blur-xl rounded-xl shadow-2xl pointer-events-none whitespace-nowrap border border-slate-700/90 select-none transition-all duration-150 animate-in fade-in zoom-in-95 ${getPositionClasses()}`}
        >
          {content}
        </div>
      )}
    </div>
  );
};

