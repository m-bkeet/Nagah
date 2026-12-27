import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';

interface PopoutPortalProps {
  children: React.ReactNode;
  onClose: () => void;
  title?: string;
  width?: number;
  height?: number;
  isOpen: boolean;
}

export const PopoutPortal: React.FC<PopoutPortalProps> = ({ 
  children, 
  onClose,
  title = 'أدوات النجاح العائمة',
  width = 340,
  height = 360,
  isOpen
}) => {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const pipWindowRef = useRef<Window | null>(null);
  const fallbackDivRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const cleanupFallback = () => {
      if (fallbackDivRef.current && fallbackDivRef.current.isConnected) {
        try {
          fallbackDivRef.current.remove();
        } catch {}
      }
      fallbackDivRef.current = null;
      const stale = document.getElementById('nagah-desktop-dock-portal');
      if (stale) {
        try { stale.remove(); } catch {}
      }
    };

    if (!isOpen) {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        try { pipWindowRef.current.close(); } catch {}
      }
      cleanupFallback();
      setContainer(null);
      return;
    }

    let isMounted = true;

    const setupWindow = (win: Window) => {
      win.document.title = title;
      const isDark = document.documentElement.classList.contains('dark');
      if (isDark) {
        win.document.documentElement.classList.add('dark');
      } else {
        win.document.documentElement.classList.remove('dark');
      }
      
      // Copy all stylesheets from main window
      const styles = document.querySelectorAll('style, link[rel="stylesheet"]');
      styles.forEach((style) => {
        win.document.head.appendChild(style.cloneNode(true));
      });
      
      // Font setup
      const fontLink = win.document.createElement('link');
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap';
      fontLink.rel = 'stylesheet';
      win.document.head.appendChild(fontLink);

      // Tailwind & theme Setup
      win.document.body.className = `${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans relative overflow-hidden m-0 p-0 w-screen h-screen flex items-center justify-center`;
      win.document.body.dir = 'rtl';
      
      const div = win.document.createElement('div');
      div.className = 'w-full h-full relative flex items-center justify-center overflow-hidden';
      win.document.body.appendChild(div);
      
      if (isMounted) {
        setContainer(div);
      }

      win.addEventListener('pagehide', () => {
        if (isMounted) onClose();
      });
      win.addEventListener('unload', () => {
        if (isMounted) onClose();
      });
    };

    const openPip = async () => {
      // 1. Try Document Picture-in-Picture first when available (always-on-top over external apps!)
      if ('documentPictureInPicture' in window) {
        try {
          const pipWin = await (window as any).documentPictureInPicture.requestWindow({
            width,
            height,
          });
          if (pipWin) {
            pipWindowRef.current = pipWin;
            setupWindow(pipWin);
            return;
          }
        } catch (pipErr) {
          console.warn("Document Picture-in-Picture blocked or unsupported:", pipErr);
        }
      }

      // 2. Fallback to popup window for Edge / Windows / Desktop browsers
      let popup: Window | null = null;
      try {
        const left = Math.max(0, Math.floor(window.screen.width - width - 32));
        const top = 80;
        popup = window.open(
          'about:blank',
          'NagahToolsPopoutWindow',
          `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,status=no,location=no,toolbar=no,menubar=no`
        );
      } catch (winErr) {
        console.warn("window.open failed in iframe:", winErr);
      }

      if (popup) {
        pipWindowRef.current = popup;
        setupWindow(popup);
        return;
      }

      // 3. Fallback to compact radial orb dock inside page if external windows are blocked
      if (isMounted) {
        let fallbackDiv = document.getElementById('nagah-desktop-dock-portal');
        if (!fallbackDiv) {
          fallbackDiv = document.createElement('div');
          fallbackDiv.id = 'nagah-desktop-dock-portal';
          fallbackDiv.setAttribute('data-no-autofit', 'true');
          fallbackDiv.className = 'fixed bottom-5 right-5 z-[280] w-[280px] h-[290px] rounded-3xl bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400/70 shadow-2xl backdrop-blur-xl flex items-center justify-center overflow-hidden dir-rtl';
          document.body.appendChild(fallbackDiv);
        }
        fallbackDivRef.current = fallbackDiv;
        setContainer(fallbackDiv);
      }
    };

    openPip();

    return () => {
      isMounted = false;
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        try {
          pipWindowRef.current.close();
        } catch (e) {}
      }
      cleanupFallback();
    };
  }, [isOpen, width, height, title, onClose]);

  if (!isOpen || !container) return null;
  return createPortal(children, container);
};
