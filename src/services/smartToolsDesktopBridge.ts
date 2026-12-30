/**
 * Nagah Smart Tools Desktop & Web Bridge (Prompt #09)
 * Handles fallback between Tauri native desktop commands and Web browser overlay state.
 */

export const isTauriEnvironment = (): boolean => {
  return typeof window !== 'undefined' && '__TAURI__' in window;
};

export const smartToolsDesktopBridge = {
  async openToolbar(): Promise<void> {
    if (isTauriEnvironment()) {
      try {
        // @ts-ignore
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('open_smart_toolbar');
        return;
      } catch (err) {
        console.warn('Tauri invoke failed, falling back to web event:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('nagah:open-smart-toolbar'));
  },

  async hideToolbar(): Promise<void> {
    if (isTauriEnvironment()) {
      try {
        // @ts-ignore
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('hide_smart_toolbar');
        return;
      } catch (err) {
        console.warn('Tauri invoke failed:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('nagah:hide-smart-toolbar'));
  },

  async toggleToolbar(): Promise<boolean> {
    if (isTauriEnvironment()) {
      try {
        // @ts-ignore
        const { invoke } = await import('@tauri-apps/api/core');
        // @ts-ignore
        return await invoke<boolean>('toggle_smart_toolbar');
      } catch (err) {
        console.warn('Tauri invoke failed:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('nagah:toggle-smart-toolbar'));
    return true;
  },

  async setOverlayMode(mode: 'DRAW' | 'PRESENTATION' | 'CLICK_THROUGH'): Promise<void> {
    if (isTauriEnvironment()) {
      try {
        // @ts-ignore
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('set_overlay_mode', { mode });
        return;
      } catch (err) {
        console.warn('Tauri invoke failed:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('nagah:set-overlay-mode', { detail: { mode } }));
  },

  async deactivateOverlay(): Promise<void> {
    if (isTauriEnvironment()) {
      try {
        // @ts-ignore
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('deactivate_overlay');
        return;
      } catch (err) {
        console.warn('Tauri invoke failed:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('nagah:deactivate-overlay'));
  }
};
