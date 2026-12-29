/**
 * Reliable bilingual speech helper for Final Revision Questions (Trainer + Student Screens).
 * Fixes Chromium/Edge Web Speech bugs where immediate cancel()+speak() stays silent,
 * waits for async voiceschanged, selects appropriate ar/en voice, and exposes clean stop/status.
 */

let activeSpeakTimer: number | null = null;
let activeKeepAliveTimer: number | null = null;

function clearSpeechTimers() {
  if (activeSpeakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeSpeakTimer);
    activeSpeakTimer = null;
  }
  if (activeKeepAliveTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(activeKeepAliveTimer);
    activeKeepAliveTimer = null;
  }
}

export function stopRevisionSpeech(): void {
  clearSpeechTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function loadSpeechVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing && existing.length > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      } catch {}
      resolve(window.speechSynthesis.getVoices() || []);
    };
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    } catch {
      window.speechSynthesis.onvoiceschanged = finish;
    }
    window.setTimeout(finish, 600);
  });
}

function pickVoiceForLang(voices: SpeechSynthesisVoice[], lang: 'ar' | 'en'): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const prefix = lang === 'ar' ? 'ar' : 'en';
  const exactPreferred = lang === 'ar' ? ['ar-eg', 'ar-sa', 'ar'] : ['en-us', 'en-gb', 'en'];

  for (const tag of exactPreferred) {
    const match = voices.find((v) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(tag));
    if (match) return match;
  }
  return voices.find((v) => String(v.lang || '').toLowerCase().startsWith(prefix)) || null;
}

export function formatQuestionTextForSpeech(text: string, lang: 'ar' | 'en'): string {
  const base = String(text || '')
    .replace(/[….]{2,}|_{2,}/g, lang === 'ar' ? ' فراغ ' : ' blank ')
    .replace(/\s+/g, ' ')
    .trim();
  return base;
}

export async function speakRevisionQuestion(
  text: string,
  lang: 'ar' | 'en' = 'en',
  options?: {
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (reason: string) => void;
  }
): Promise<boolean> {
  const cleaned = formatQuestionTextForSpeech(text, lang);
  if (!cleaned) {
    options?.onError?.('لا يوجد نص للقراءة');
    return false;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    options?.onError?.('المتصفح الحالي لا يدعم القراءة الصوتية');
    return false;
  }

  stopRevisionSpeech();

  const voices = await loadSpeechVoices();
  const autoLang: 'ar' | 'en' = /[\u0600-\u06FF]/.test(cleaned) ? 'ar' : lang;
  const bestVoice = pickVoiceForLang(voices, autoLang);

  return new Promise((resolve) => {
    // 55ms gap after cancel() prevents Chromium/Edge from dropping the utterance silently
    activeSpeakTimer = window.setTimeout(() => {
      activeSpeakTimer = null;
      try {
        try {
          window.speechSynthesis.resume();
        } catch {}

        const utter = new SpeechSynthesisUtterance(cleaned);
        if (bestVoice) {
          utter.voice = bestVoice;
          utter.lang = bestVoice.lang || (autoLang === 'ar' ? 'ar-EG' : 'en-US');
        } else {
          utter.lang = autoLang === 'ar' ? 'ar-EG' : 'en-US';
        }
        utter.rate = options?.rate ?? (autoLang === 'ar' ? 0.96 : 0.92);
        utter.pitch = 1.0;
        utter.volume = 1.0;

        let settled = false;
        const done = (ok: boolean, errMsg?: string) => {
          if (settled) return;
          settled = true;
          clearSpeechTimers();
          if (ok) options?.onEnd?.();
          else options?.onError?.(errMsg || 'تعذر تشغيل الصوت');
          resolve(ok);
        };

        utter.onstart = () => {
          options?.onStart?.();
        };
        utter.onend = () => done(true);
        utter.onerror = (ev: any) => {
          // 'interrupted' / 'canceled' happen naturally when clicking again
          const code = String(ev?.error || '');
          if (code === 'interrupted' || code === 'canceled') {
            done(true);
          } else {
            done(false, code || 'speech-error');
          }
        };

        // Keep-alive nudge every 8s while speaking so Chromium doesn't pause utterances
        activeKeepAliveTimer = window.setInterval(() => {
          try {
            if (window.speechSynthesis.speaking) {
              window.speechSynthesis.pause();
              window.speechSynthesis.resume();
            }
          } catch {}
        }, 8000);

        window.speechSynthesis.speak(utter);

        // Safety fallback in case browser fires neither onstart nor onend within 20s
        window.setTimeout(() => {
          if (!settled && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            done(false, 'لم يبدأ محرك النطق في الجهاز');
          }
        }, 1200);
      } catch (err: any) {
        clearSpeechTimers();
        options?.onError?.(err?.message || 'speech-failed');
        resolve(false);
      }
    }, 55);
  });
}
