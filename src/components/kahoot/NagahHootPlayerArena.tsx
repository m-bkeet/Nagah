import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Clock,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  Languages,
  Sparkles,
  Volume2,
  VolumeX,
  Minimize2,
  X,
  Wifi,
  WifiOff,
  Play,
  Users,
  Lock,
  Palette
} from 'lucide-react';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';

export const NAGAHHOOT_AVATARS: Array<{ emoji: string; label: string; bg: string }> = [
  { emoji: '🚀', label: 'صاروخ', bg: 'from-indigo-500 to-violet-600' },
  { emoji: '🦁', label: 'أسد', bg: 'from-amber-400 to-orange-600' },
  { emoji: '🦊', label: 'ثعلب', bg: 'from-orange-500 to-rose-600' },
  { emoji: '🦉', label: 'بومة', bg: 'from-cyan-400 to-blue-600' },
  { emoji: '🐼', label: 'باندا', bg: 'from-slate-400 to-slate-700' },
  { emoji: '🐉', label: 'تنين', bg: 'from-emerald-400 to-teal-600' },
  { emoji: '🤖', label: 'روبوت', bg: 'from-sky-400 to-indigo-600' },
  { emoji: '🦄', label: 'يونيكورن', bg: 'from-pink-400 to-purple-600' },
  { emoji: '🐯', label: 'نمر', bg: 'from-yellow-400 to-amber-600' },
  { emoji: '🦅', label: 'صقر', bg: 'from-blue-500 to-slate-800' },
  { emoji: '🐱', label: 'قط', bg: 'from-rose-400 to-pink-600' },
  { emoji: '🐺', label: 'ذئب', bg: 'from-slate-500 to-indigo-800' },
  { emoji: '🦖', label: 'ديناصور', bg: 'from-lime-400 to-emerald-600' },
  { emoji: '🐙', label: 'أخطبوط', bg: 'from-fuchsia-400 to-purple-700' },
  { emoji: '🧠', label: 'عبقري', bg: 'from-pink-500 to-rose-600' },
  { emoji: '⚡', label: 'برق', bg: 'from-amber-300 to-yellow-600' }
];

export const NAGAHHOOT_HATS = ['', '👑', '🎓', '🕶️', '🎧', '🎩', '🧢', '🦸', '🎀', '⭐', '🔥', '🏅', '🪄'];

export const NAGAHHOOT_FRAMES = [
  { id: 'gold', label: 'ذهبي', ring: 'ring-amber-300 shadow-amber-400/50' },
  { id: 'cyan', label: 'سماوي', ring: 'ring-cyan-300 shadow-cyan-400/50' },
  { id: 'pink', label: 'وردي', ring: 'ring-pink-300 shadow-pink-400/50' },
  { id: 'emerald', label: 'زمردي', ring: 'ring-emerald-300 shadow-emerald-400/50' },
  { id: 'violet', label: 'بنفسجي', ring: 'ring-violet-300 shadow-violet-400/50' },
  { id: 'coral', label: 'مرجاني', ring: 'ring-rose-300 shadow-rose-400/50' },
  { id: 'white', label: 'فضي', ring: 'ring-white shadow-white/40' }
];

export function getAvatarMeta(emoji?: string) {
  return NAGAHHOOT_AVATARS.find((a) => a.emoji === emoji) || NAGAHHOOT_AVATARS[0];
}

const OPTION_STYLES = [
  {
    bg: 'bg-rose-600 hover:bg-rose-500 border-b-[6px] border-rose-900 active:border-b-0 active:translate-y-1',
    ring: 'ring-rose-200',
    shape: '▲',
    label: 'أ'
  },
  {
    bg: 'bg-blue-600 hover:bg-blue-500 border-b-[6px] border-blue-900 active:border-b-0 active:translate-y-1',
    ring: 'ring-blue-200',
    shape: '◆',
    label: 'ب'
  },
  {
    bg: 'bg-amber-400 hover:bg-amber-300 border-b-[6px] border-amber-700 text-slate-950 active:border-b-0 active:translate-y-1',
    ring: 'ring-amber-100',
    shape: '●',
    label: 'ج'
  },
  {
    bg: 'bg-emerald-600 hover:bg-emerald-500 border-b-[6px] border-emerald-900 active:border-b-0 active:translate-y-1',
    ring: 'ring-emerald-200',
    shape: '■',
    label: 'د'
  }
];

const CONFETTI_PIECES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7) % 100}%`,
  delay: `${(i * 0.27) % 3}s`,
  duration: `${3.2 + (i % 4) * 0.6}s`,
  color: ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#a78bfa', '#fb923c'][i % 6]
}));

class PlayerAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, duration = 0.14, type: OscillatorType = 'triangle', gainVal = 0.12) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }

  playClick() {
    this.playTone(580, 0.08, 'sine', 0.1);
  }
  playCorrect() {
    this.playTone(523, 0.12, 'triangle', 0.15);
    setTimeout(() => this.playTone(659, 0.14, 'triangle', 0.15), 95);
    setTimeout(() => this.playTone(784, 0.24, 'triangle', 0.16), 195);
  }
  playWrong() {
    this.playTone(250, 0.16, 'sawtooth', 0.09);
    setTimeout(() => this.playTone(185, 0.24, 'sawtooth', 0.09), 140);
  }
  playFanfare() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.26, 'triangle', 0.13), i * 105);
    });
  }
}

const playerAudio = new PlayerAudio();

export interface NagahHootPresetStudent {
  traineeId?: string;
  traineeCode?: string;
  realName?: string;
  realPhotoUrl?: string;
  groupId?: string;
  groupName?: string;
  branchId?: string;
}

export interface NagahHootPlayerArenaProps {
  presetStudent?: NagahHootPresetStudent;
  externalState?: any;
  externalTimer?: number | null;
  externalConnected?: boolean;
  onSendEvent?: (event: string, data?: any) => boolean;
  onClose?: () => void;
  standalone?: boolean;
}

const STORAGE_AVATAR_KEY = 'nagahhoot_player_avatar_v1';
const STORAGE_HAT_KEY = 'nagahhoot_player_hat_v1';
const STORAGE_FRAME_KEY = 'nagahhoot_player_frame_v1';
const STORAGE_NICK_KEY = 'nagahhoot_player_nick_v1';

export const NagahHootPlayerArena: React.FC<NagahHootPlayerArenaProps> = ({
  presetStudent,
  externalState,
  externalTimer,
  externalConnected,
  onSendEvent,
  onClose,
  standalone = false
}) => {
  const isExternalManaged = Boolean(onSendEvent);
  const wsRef = useRef<LabWsConnection | null>(null);
  const [internalConnected, setInternalConnected] = useState(false);
  const [internalState, setInternalState] = useState<any>(null);
  const [internalTimer, setInternalTimer] = useState<number>(20);

  const roomState = isExternalManaged ? externalState : internalState;
  const connected = isExternalManaged ? Boolean(externalConnected) : internalConnected;
  const timerSeconds = isExternalManaged
    ? typeof externalTimer === 'number'
      ? externalTimer
      : Number(roomState?.timerSeconds ?? 20)
    : internalTimer;

  useEffect(() => {
    if (isExternalManaged && externalState && externalState.isActive === false) {
      onClose?.();
    }
  }, [isExternalManaged, externalState, onClose]);

  const [avatar, setAvatar] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(STORAGE_AVATAR_KEY) ||
        NAGAHHOOT_AVATARS[Math.floor(Math.random() * NAGAHHOOT_AVATARS.length)].emoji
      );
    } catch {
      return '🚀';
    }
  });
  const [hat, setHat] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_HAT_KEY) ?? '👑';
    } catch {
      return '👑';
    }
  });
  const [frameId, setFrameId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_FRAME_KEY) || 'gold';
    } catch {
      return 'gold';
    }
  });
  const [useRealPhoto, setUseRealPhoto] = useState<boolean>(false);
  const [nickname, setNickname] = useState<string>(() => {
    const presetName = (presetStudent?.realName || '').trim();
    if (presetName) return presetName.split(' ').slice(0, 2).join(' ');
    try {
      return localStorage.getItem(STORAGE_NICK_KEY) || '';
    } catch {
      return '';
    }
  });
  const [manualCode, setManualCode] = useState<string>(presetStudent?.traineeCode || '');
  const [hasConfirmedJoin, setHasConfirmedJoin] = useState<boolean>(
    Boolean(presetStudent?.traineeCode || presetStudent?.realName)
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState<boolean>(false);
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswerInput, setTextAnswerInput] = useState<string>('');
  const [matchingSelection, setMatchingSelection] = useState<Record<string, string>>({});
  const [orderingItems, setOrderingItems] = useState<string[]>([]);
  const [hasSubmittedComplex, setHasSubmittedComplex] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const lastFeedbackQRef = useRef<string>('');
  const stableGuestIdRef = useRef<string>('');

  if (!stableGuestIdRef.current) {
    try {
      const saved = sessionStorage.getItem('nagahhoot_guest_id_v1');
      if (saved) {
        stableGuestIdRef.current = saved;
      } else {
        const created = `G-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        sessionStorage.setItem('nagahhoot_guest_id_v1', created);
        stableGuestIdRef.current = created;
      }
    } catch {
      stableGuestIdRef.current = `G-${Date.now().toString(36).toUpperCase()}`;
    }
  }

  const effectiveCode = (presetStudent?.traineeCode || manualCode || '').trim().toUpperCase();
  const myPlayerId = effectiveCode || presetStudent?.traineeId || stableGuestIdRef.current;

  useEffect(() => {
    if (presetStudent?.realName && !nickname.trim()) {
      setNickname(presetStudent.realName.split(' ').slice(0, 2).join(' '));
    }
    if (presetStudent?.traineeCode && !manualCode) {
      setManualCode(presetStudent.traineeCode);
    }
  }, [presetStudent?.realName, presetStudent?.traineeCode]);

  useEffect(() => {
    playerAudio.muted = isMuted;
  }, [isMuted]);

  const sendEvent = (event: string, data?: any) => {
    if (onSendEvent) return onSendEvent(event, data);
    const sentWs = wsRef.current ? wsRef.current.send(event, data) : false;
    if (event === 'nagahhoot:join' || event === 'nagahhoot:answer') {
      const endpoint = event === 'nagahhoot:join' ? '/api/lab/nagahhoot/join' : '/api/lab/nagahhoot/answer';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data || {})
      })
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json?.state) {
            setInternalState(json.state);
            if (typeof json.state?.timerSeconds === 'number') setInternalTimer(json.state.timerSeconds);
          }
        })
        .catch(() => {});
      return true;
    }
    return sentWs;
  };

  useEffect(() => {
    if (isExternalManaged) return;
    let cancelled = false;
    fetch('/api/nagahhoot/state?role=student')
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json?.state) {
          setInternalState(json.state);
          if (typeof json.state?.timerSeconds === 'number') {
            setInternalTimer(json.state.timerSeconds);
          }
        }
      })
      .catch(() => {});

    const conn = connectLabWebSocket({
      role: 'student',
      branchId: presetStudent?.branchId || 'global',
      studentCode: effectiveCode || undefined,
      studentName: nickname || presetStudent?.realName || undefined,
      onStatusChange: setInternalConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init' && data?.nagahhootState) {
          setInternalState(data.nagahhootState);
          if (typeof data.nagahhootState?.timerSeconds === 'number') {
            setInternalTimer(data.nagahhootState.timerSeconds);
          }
        } else if (event === 'nagahhoot:state') {
          setInternalState(data);
          if (typeof data?.timerSeconds === 'number') {
            setInternalTimer(data.timerSeconds);
          }
        } else if (event === 'nagahhoot:tick' && typeof data?.timerSeconds === 'number') {
          setInternalTimer(data.timerSeconds);
        } else if (event === 'nagahhoot:laser') {
          setLaserPos(data?.pos || null);
        }
      }
    });
    wsRef.current = conn;
    return () => {
      cancelled = true;
      conn.close();
      wsRef.current = null;
    };
  }, [isExternalManaged, presetStudent?.branchId]);

  useEffect(() => {
    if (isExternalManaged || internalConnected) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetch('/api/nagahhoot/state?role=student')
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json?.state) {
            setInternalState(json.state);
            if (typeof json.state?.timerSeconds === 'number') {
              setInternalTimer(json.state.timerSeconds);
            }
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [isExternalManaged, internalConnected]);

  const currentQIndex = Number(roomState?.currentQuestionIndex ?? 0);
  const currentQ = roomState?.currentQuestion || null;
  const stage: string = roomState?.stage || 'lobby';
  const assistLevel: 'training' | 'exam_open' | 'exam_strict' = roomState?.assistLevel || 'exam_open';

  const myPlayerRecord = useMemo(() => {
    const players: any[] = Array.isArray(roomState?.players) ? roomState.players : [];
    const upperCode = effectiveCode;
    return (
      players.find((p) => p.id === myPlayerId) ||
      (upperCode
        ? players.find(
            (p) =>
              String(p.traineeCode || '').toUpperCase() === upperCode ||
              String(p.id || '').toUpperCase() === upperCode
          )
        : null) ||
      null
    );
  }, [roomState?.players, myPlayerId, effectiveCode]);

  const myRank = useMemo(() => {
    const players: any[] = Array.isArray(roomState?.players) ? roomState.players : [];
    const idx = players.findIndex((p) => p.id === myPlayerRecord?.id);
    return idx >= 0 ? idx + 1 : null;
  }, [roomState?.players, myPlayerRecord?.id]);

  const autoSyncedRoomIdRef = useRef<string>('');
  useEffect(() => {
    if (!roomState?.isActive || !hasConfirmedJoin) return;
    const roomKey = String(roomState.roomId || 'active');
    if (presetStudent?.traineeCode || presetStudent?.realName) {
      if (autoSyncedRoomIdRef.current !== roomKey) {
        autoSyncedRoomIdRef.current = roomKey;
        sendEvent('nagahhoot:join', {
          playerId: myPlayerId,
          traineeId: presetStudent?.traineeId,
          traineeCode: effectiveCode || undefined,
          realName: presetStudent?.realName,
          realPhotoUrl: presetStudent?.realPhotoUrl,
          useRealPhoto,
          groupId: presetStudent?.groupId,
          groupName: presetStudent?.groupName,
          nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
          avatar,
          hat
        });
      }
    }
  }, [roomState?.isActive, roomState?.roomId, hasConfirmedJoin, myPlayerRecord?.id]);

  useEffect(() => {
    if (stage === 'read_question' || stage === 'read_options') {
      setSelectedOption(null);
      setTextAnswerInput('');
      setMatchingSelection({});
      setHasSubmittedComplex(false);
      if (Array.isArray(currentQ?.orderPool)) {
        setOrderingItems([...currentQ.orderPool]);
      } else {
        setOrderingItems([]);
      }
      setShowTranslation(assistLevel === 'training');
    } else if (stage === 'question') {
      setSelectedOption(myPlayerRecord?.lastAnswerIndex ?? null);
      if (Array.isArray(currentQ?.orderPool) && orderingItems.length === 0) {
        setOrderingItems([...currentQ.orderPool]);
      }
      setShowTranslation(assistLevel === 'training');
    } else if (stage === 'reveal_answer') {
      setLaserPos(null);
      const key = `${roomState?.roomId}-${currentQIndex}`;
      if (lastFeedbackQRef.current !== key) {
        lastFeedbackQRef.current = key;
        if (myPlayerRecord?.lastAnswerCorrect === true) playerAudio.playCorrect();
        else if (myPlayerRecord?.lastAnswerCorrect === false) playerAudio.playWrong();
      }
    } else if (stage === 'podium') {
      setLaserPos(null);
      const key = `${roomState?.roomId}-podium`;
      if (lastFeedbackQRef.current !== key) {
        lastFeedbackQRef.current = key;
        playerAudio.playFanfare();
      }
    } else {
      setLaserPos(null);
    }
  }, [stage, currentQIndex, roomState?.roomId, assistLevel]);

  useEffect(() => {
    if (roomState?.laserPos !== undefined && stage !== 'read_question' && stage !== 'read_options' && stage !== 'question') {
      setLaserPos(null);
    }
  }, [roomState?.laserPos, stage]);

  const persistCustomization = (nextAvatar: string, nextHat: string, nextFrame: string, nextNick: string) => {
    try {
      localStorage.setItem(STORAGE_AVATAR_KEY, nextAvatar);
      localStorage.setItem(STORAGE_HAT_KEY, nextHat);
      localStorage.setItem(STORAGE_FRAME_KEY, nextFrame);
      if (nextNick.trim()) localStorage.setItem(STORAGE_NICK_KEY, nextNick.trim());
    } catch {}
  };

  const syncAvatarToServer = (nextAvatar: string, nextHat: string, nextUsePhoto: boolean) => {
    if (!hasConfirmedJoin || !roomState?.isActive) return;
    sendEvent('nagahhoot:join', {
      playerId: myPlayerId,
      traineeId: presetStudent?.traineeId,
      traineeCode: effectiveCode || undefined,
      realName: presetStudent?.realName || nickname || 'بطل النجاح',
      realPhotoUrl: presetStudent?.realPhotoUrl,
      useRealPhoto: nextUsePhoto,
      groupId: presetStudent?.groupId,
      groupName: presetStudent?.groupName,
      nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
      avatar: nextAvatar,
      hat: nextHat
    });
  };

  const handleJoinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalNick = (nickname || presetStudent?.realName || 'بطل النجاح').trim().slice(0, 32);
    if (!finalNick) return;
    persistCustomization(avatar, hat, frameId, finalNick);
    setHasConfirmedJoin(true);
    playerAudio.playClick();
    sendEvent('nagahhoot:join', {
      playerId: myPlayerId,
      traineeId: presetStudent?.traineeId,
      traineeCode: effectiveCode || undefined,
      realName: presetStudent?.realName || finalNick,
      realPhotoUrl: presetStudent?.realPhotoUrl,
      useRealPhoto,
      groupId: presetStudent?.groupId,
      groupName: presetStudent?.groupName,
      nickname: finalNick,
      avatar,
      hat
    });
  };

  const handlePickAvatar = (nextEmoji: string) => {
    setAvatar(nextEmoji);
    setUseRealPhoto(false);
    playerAudio.playClick();
    persistCustomization(nextEmoji, hat, frameId, nickname);
    syncAvatarToServer(nextEmoji, hat, false);
  };

  const handlePickHat = (nextHat: string) => {
    setHat(nextHat);
    playerAudio.playClick();
    persistCustomization(avatar, nextHat, frameId, nickname);
    syncAvatarToServer(avatar, nextHat, useRealPhoto);
  };

  const handlePickFrame = (nextFrame: string) => {
    setFrameId(nextFrame);
    playerAudio.playClick();
    persistCustomization(avatar, hat, nextFrame, nickname);
  };

  const handleAnswer = (optIdx: number) => {
    if (stage !== 'question' || selectedOption !== null) return;
    setSelectedOption(optIdx);
    playerAudio.playClick();
    if (!myPlayerRecord) {
      sendEvent('nagahhoot:join', {
        playerId: myPlayerId,
        traineeId: presetStudent?.traineeId,
        traineeCode: effectiveCode || undefined,
        realName: presetStudent?.realName || nickname || 'بطل النجاح',
        realPhotoUrl: presetStudent?.realPhotoUrl,
        useRealPhoto,
        nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
        avatar,
        hat
      });
    }
    sendEvent('nagahhoot:answer', {
      playerId: myPlayerRecord?.id || myPlayerId,
      traineeCode: effectiveCode || undefined,
      optionIndex: optIdx
    });
  };

  const handleSubmitComplexAnswer = (payload: { textAnswer?: string; pairs?: Record<string, string>; order?: string[] }) => {
    if (stage !== 'question' || hasSubmittedComplex || selectedOption !== null) return;
    setHasSubmittedComplex(true);
    setSelectedOption(0);
    playerAudio.playClick();
    if (!myPlayerRecord) {
      sendEvent('nagahhoot:join', {
        playerId: myPlayerId,
        traineeId: presetStudent?.traineeId,
        traineeCode: effectiveCode || undefined,
        realName: presetStudent?.realName || nickname || 'بطل النجاح',
        realPhotoUrl: presetStudent?.realPhotoUrl,
        useRealPhoto,
        nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
        avatar,
        hat
      });
    }
    sendEvent('nagahhoot:answer', {
      playerId: myPlayerRecord?.id || myPlayerId,
      traineeCode: effectiveCode || undefined,
      ...payload
    });
  };

  const moveOrderingItem = (fromIdx: number, dir: -1 | 1) => {
    const toIdx = fromIdx + dir;
    setOrderingItems((prev) => {
      if (toIdx < 0 || toIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return next;
    });
  };

  const currentFrame = NAGAHHOOT_FRAMES.find((f) => f.id === frameId) || NAGAHHOOT_FRAMES[0];

  const renderAvatarCircle = (
    pAvatar?: string,
    pHat?: string,
    pPhoto?: string,
    pUsePhoto?: boolean,
    size = 'w-14 h-14 text-3xl',
    highlightSelf = false
  ) => {
    const meta = getAvatarMeta(pAvatar);
    const ringStyle = highlightSelf ? `ring-4 ${currentFrame.ring} shadow-xl` : 'ring-2 ring-white/40 shadow-lg';
    if (pUsePhoto && pPhoto) {
      return (
        <div className={`relative ${size} shrink-0`}>
          <img
            src={pPhoto}
            alt=""
            referrerPolicy="no-referrer"
            className={`w-full h-full rounded-full object-cover ${ringStyle}`}
          />
          {pHat && <span className="absolute -top-3 -right-1 text-xl drop-shadow">{pHat}</span>}
        </div>
      );
    }
    return (
      <div
        className={`relative ${size} rounded-full bg-gradient-to-br ${meta.bg} ${ringStyle} flex items-center justify-center shrink-0 transition-transform duration-200`}
      >
        <span>{pAvatar || '🚀'}</span>
        {pHat && <span className="absolute -top-3 -right-1 text-xl drop-shadow">{pHat}</span>}
      </div>
    );
  };

  const sortedPlayers: any[] = Array.isArray(roomState?.players) ? roomState.players : [];
  const activeAvatar = myPlayerRecord?.avatar || avatar;
  const activeHat = myPlayerRecord?.hat !== undefined ? myPlayerRecord.hat : hat;
  const isPodium = stage === 'podium' && roomState?.isActive && hasConfirmedJoin;

  return (
    <div
      dir="rtl"
      className={`${
        standalone ? 'relative min-h-screen w-full' : 'fixed inset-0 z-[160] overflow-y-auto'
      } bg-slate-950 text-white flex flex-col overflow-x-hidden`}
    >
      {/* Joyful Studio Backdrop Artwork */}
      <img
        src={isPodium ? '/assets/nagahhoot/podium_stage.jpg' : '/assets/nagahhoot/studio_backdrop.jpg'}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none fixed inset-0 w-full h-full object-cover opacity-55"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-indigo-950/75 via-slate-950/55 to-slate-950/90" />

      {/* Festive CSS Confetti on Podium */}
      {isPodium && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
          <style>{`
            @keyframes nh-fall {
              0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
              100% { transform: translateY(110vh) rotate(540deg); opacity: 0.7; }
            }
          `}</style>
          {CONFETTI_PIECES.map((c) => (
            <span
              key={c.id}
              style={{
                left: c.left,
                backgroundColor: c.color,
                animation: `nh-fall ${c.duration} linear ${c.delay} infinite`
              }}
              className="absolute top-0 w-2.5 h-4 rounded-sm opacity-90"
            />
          ))}
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="relative z-20 px-4 py-3 bg-slate-950/75 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-3 sticky top-0">
        <div className="flex items-center gap-3 min-w-0">
          {renderAvatarCircle(activeAvatar, activeHat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-11 h-11 text-2xl', true)}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm truncate">
                {myPlayerRecord?.nickname || nickname || presetStudent?.realName || 'بطل النجاح'}
              </span>
              {connected ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
            </div>
            <div className="text-[11px] text-indigo-200 font-bold flex items-center gap-1.5 tabular-nums">
              <span className="font-mono text-amber-300">{myPlayerRecord?.score ?? 0} نقطة</span>
              {myRank && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">المركز #{myRank}</span>
                </>
              )}
              {(myPlayerRecord?.streak ?? 0) > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-orange-300 inline-flex items-center gap-0.5">
                    <Flame className="w-3 h-3" />x{myPlayerRecord.streak}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAvatarPicker((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="خزانة الشخصيات والإكسسوارات"
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">شخصيتي</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="تصغير والعودة للمعمل"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تصغير</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Character & Accessory Wardrobe Drawer */}
      {showAvatarPicker && (
        <div className="relative z-20 bg-slate-900/95 backdrop-blur-md border-b border-amber-400/40 px-4 py-5 space-y-4">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-14 h-14 text-3xl', true)}
                <div>
                  <h3 className="text-sm font-black text-amber-300">خزانة الأبطال — اصنع شخصيتك!</h3>
                  <p className="text-[11px] text-slate-300">اختر الشخصية والإكسسوار وإطار النور الخاص بك</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarPicker(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-8 sm:grid-cols-16 gap-2">
              {NAGAHHOOT_AVATARS.map((a) => (
                <button
                  key={a.emoji}
                  type="button"
                  onClick={() => handlePickAvatar(a.emoji)}
                  className={`aspect-square rounded-full bg-gradient-to-br ${a.bg} text-xl flex items-center justify-center transition-transform cursor-pointer ${
                    avatar === a.emoji && !useRealPhoto
                      ? 'ring-3 ring-amber-300 scale-110 shadow-lg'
                      : 'opacity-80 hover:opacity-100 hover:scale-105'
                  }`}
                  title={a.label}
                >
                  {a.emoji}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-300">الإكسسوار:</span>
                {NAGAHHOOT_HATS.map((h) => (
                  <button
                    key={h || 'none'}
                    type="button"
                    onClick={() => handlePickHat(h)}
                    className={`px-2.5 py-1 rounded-xl text-base cursor-pointer border transition-transform ${
                      hat === h
                        ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105 font-black'
                        : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {h || 'بدون'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-300">الإطار:</span>
                {NAGAHHOOT_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handlePickFrame(f.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer border ${
                      frameId === f.id
                        ? 'bg-white text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {presetStudent?.realPhotoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !useRealPhoto;
                    setUseRealPhoto(next);
                    syncAvatarToServer(avatar, hat, next);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border ${
                    useRealPhoto
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  صورتي الحقيقية
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Arena Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6 max-w-4xl w-full mx-auto">
        {/* Waiting Room */}
        {!roomState?.isActive && (
          <div className="text-center space-y-6 max-w-lg w-full bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-3xl p-8 shadow-2xl">
            <img
              src="/assets/nagahhoot/mascot_emblem.jpg"
              alt="نجاح هوت"
              referrerPolicy="no-referrer"
              className="w-24 h-24 mx-auto rounded-3xl object-cover shadow-2xl ring-2 ring-amber-300/60"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="space-y-2">
              <h1 className="text-3xl font-black text-white">استوديو نجاح هوت للأبطال</h1>
              <p className="text-sm text-indigo-100 leading-relaxed">
                {connected
                  ? 'أنت جاهز داخل القاعة! بمجرد أن يبدأ المدرب المسابقة ستظهر هنا فوراً بدون كود أو رقم سري.'
                  : 'جاري الاتصال بسيرفر المعمل...'}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pt-1">
              {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-20 h-20 text-5xl', true)}
              <button
                type="button"
                onClick={() => setShowAvatarPicker(true)}
                className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <Palette className="w-4 h-4" />
                <span>تجهيز شخصيتي وإكسسواراتي الآن</span>
              </button>
            </div>

            {standalone && (
              <button
                type="button"
                onClick={() => {
                  window.location.href = `${window.location.origin}/?view=kiosk`;
                }}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 cursor-pointer"
              >
                العودة لشاشة المعمل
              </button>
            )}
          </div>
        )}

        {/* Quick Name Setup (Standalone guests without kiosk login) */}
        {roomState?.isActive && !hasConfirmedJoin && (
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-md bg-slate-950/85 backdrop-blur-md border border-amber-300/40 rounded-3xl p-6 shadow-2xl space-y-5 text-center"
          >
            <div className="flex justify-center">
              {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-20 h-20 text-5xl', true)}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">{roomState.title || 'تحدي نجاح هوت'}</h2>
              <p className="text-xs text-indigo-200 mt-1">اختر اسمك وشخصيتك وادخل مباشرة — لا يوجد كود</p>
            </div>

            <div className="space-y-3 text-right">
              <input
                type="text"
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="اسمك في المسابقة..."
                autoComplete="off"
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none"
              />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                placeholder="كود الطالب (اختياري لحساب النقاط)"
                autoComplete="off"
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-8 gap-2">
              {NAGAHHOOT_AVATARS.map((a) => (
                <button
                  key={a.emoji}
                  type="button"
                  onClick={() => handlePickAvatar(a.emoji)}
                  className={`aspect-square rounded-full bg-gradient-to-br ${a.bg} text-lg flex items-center justify-center cursor-pointer transition-transform ${
                    avatar === a.emoji ? 'ring-2 ring-amber-300 scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {a.emoji}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {NAGAHHOOT_HATS.map((h) => (
                <button
                  key={h || 'none'}
                  type="button"
                  onClick={() => handlePickHat(h)}
                  className={`px-2 py-1 rounded-lg text-sm cursor-pointer border ${
                    hat === h ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  {h || 'بدون'}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-all"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>دخول المسابقة الآن</span>
            </button>
          </form>
        )}

        {/* Active Game — LOBBY */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'lobby' && (
          <div className="w-full max-w-2xl text-center space-y-6">
            <div className="bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl">
              <div className="flex justify-center">
                {renderAvatarCircle(activeAvatar, activeHat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-24 h-24 text-5xl', true)}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-black text-emerald-300">تم انضمامك بنجاح للمسابقة</p>
                <h2 className="text-2xl sm:text-3xl font-black text-white">{roomState.title}</h2>
                <p className="text-sm text-indigo-100">
                  اختر شخصيتك وإكسسوارك الآن بينما يجهز المدرب الانطلاق!
                </p>
              </div>

              {/* Inline Immediate Character & Hat Picker in Lobby */}
              <div className="bg-slate-900/75 border border-amber-400/30 rounded-2xl p-3.5 space-y-3">
                <div className="text-[11px] font-black text-amber-300">اختر شخصيتك مباشرة:</div>
                <div className="grid grid-cols-8 gap-2">
                  {NAGAHHOOT_AVATARS.map((a) => (
                    <button
                      key={a.emoji}
                      type="button"
                      onClick={() => handlePickAvatar(a.emoji)}
                      className={`aspect-square rounded-full bg-gradient-to-br ${a.bg} text-lg sm:text-xl flex items-center justify-center transition-transform cursor-pointer ${
                        avatar === a.emoji && !useRealPhoto
                          ? 'ring-3 ring-amber-300 scale-110 shadow-lg'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                      title={a.label}
                    >
                      {a.emoji}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-1.5 flex-wrap pt-1">
                  {NAGAHHOOT_HATS.map((h) => (
                    <button
                      key={h || 'none'}
                      type="button"
                      onClick={() => handlePickHat(h)}
                      className={`px-2 py-1 rounded-xl text-sm cursor-pointer border transition-transform ${
                        hat === h
                          ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105 font-black'
                          : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {h || 'بدون'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAvatarPicker((v) => !v)}
                className="px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-700 active:border-b-0 active:translate-y-0.5 text-slate-950 text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-all"
              >
                <Palette className="w-4 h-4" />
                <span>تخصيص الإطار والصورة الكامل</span>
              </button>
            </div>

            <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-center gap-2 text-xs font-black text-amber-300">
                <Users className="w-4 h-4" />
                <span className="tabular-nums">أبطال الغرفة الآن ({sortedPlayers.length})</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pt-1">
                {sortedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`p-2.5 rounded-2xl border flex items-center gap-2 ${
                      p.id === myPlayerRecord?.id
                        ? 'bg-indigo-600/50 border-amber-300'
                        : 'bg-slate-900/80 border-white/10'
                    }`}
                  >
                    {renderAvatarCircle(p.avatar, p.hat, p.realPhotoUrl, p.useRealPhoto, 'w-10 h-10 text-xl', p.id === myPlayerRecord?.id)}
                    <span className="text-xs font-bold truncate">{p.nickname}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Game — GET READY */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'get_ready' && (
          <div className="text-center space-y-5 bg-slate-950/70 backdrop-blur-md rounded-3xl p-10 border border-amber-300/40 shadow-2xl">
            <img
              src="/assets/nagahhoot/mascot_emblem.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="w-24 h-24 mx-auto rounded-3xl object-cover animate-bounce shadow-2xl"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <h2 className="text-4xl font-black text-white">استعد للتحدي</h2>
            <p className="text-lg text-amber-300 font-bold">السؤال الأول ينطلق الآن...</p>
          </div>
        )}

        {/* Active Game — READ QUESTION / READ OPTIONS / QUESTION */}
        {roomState?.isActive &&
          hasConfirmedJoin &&
          (stage === 'read_question' || stage === 'read_options' || stage === 'question') &&
          currentQ && (() => {
            const isReadQ = stage === 'read_question';
            const isReadOpts = stage === 'read_options';
            const isGo = stage === 'question';
            const hlIndices: number[] = Array.isArray(roomState?.highlightedWordIndices) ? roomState.highlightedWordIndices : [];
            const hlColor: string = roomState?.answerKeyColor || '#fde047';
            const activeLaser = laserPos || roomState?.laserPos || null;
            const words = String(currentQ.question || '').split(/\s+/).filter(Boolean);
            return (
              <div className="w-full space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap bg-slate-950/80 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-indigo-200 tabular-nums">
                      سؤال {currentQIndex + 1} من {roomState.totalQuestions}
                    </span>
                    {isReadQ && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[11px] font-black">
                        اقرأ السؤال جيداً
                      </span>
                    )}
                    {isReadOpts && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] font-black inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        اقرأ الاختيارات
                      </span>
                    )}
                    {isGo && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black animate-pulse">
                        ابدأ الإجابة الآن!
                      </span>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-1.5 px-4 py-1 rounded-xl border font-mono text-2xl font-black tabular-nums ${
                      isGo && timerSeconds <= 5
                        ? 'bg-rose-600 border-rose-200 animate-pulse text-white'
                        : isGo
                        ? 'bg-emerald-950/80 border-emerald-400/60 text-emerald-300'
                        : 'bg-slate-900 border-amber-300/40 text-amber-300'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                    <span>{timerSeconds}s</span>
                  </div>

                  {assistLevel === 'exam_strict' ? (
                    <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      <span>وضع اختبار</span>
                    </span>
                  ) : currentQ.questionAr || currentQ.questionEn || currentQ.explanation ? (
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        showTranslation ? 'bg-emerald-600 text-white' : 'bg-white/10 hover:bg-white/20 text-slate-200'
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>{showTranslation ? 'إخفاء التوضيح' : 'ترجمة / توضيح'}</span>
                    </button>
                  ) : null}
                </div>

                <div className="relative overflow-hidden bg-slate-950/85 backdrop-blur-md border border-white/20 rounded-3xl p-6 sm:p-8 text-center space-y-2 shadow-2xl">
                  {activeLaser && (
                    <span
                      style={{ left: `${activeLaser.x}%`, top: `${activeLaser.y}%` }}
                      className="pointer-events-none absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_18px_6px_rgba(244,63,94,0.85)] ring-2 ring-white z-20 transition-all duration-75"
                    />
                  )}
                  <div className="text-4xl">{currentQ.emojiOrTheme || '🎯'}</div>
                  <h2 className="text-xl sm:text-3xl font-black leading-relaxed text-white flex flex-wrap items-center justify-center gap-x-2 gap-y-1" dir="auto">
                    {words.map((word, wIdx) => {
                      const isHl = hlIndices.includes(wIdx);
                      return (
                        <span
                          key={wIdx}
                          style={isHl ? { backgroundColor: `${hlColor}55`, boxShadow: `0 0 0 2px ${hlColor}aa` } : undefined}
                          className={isHl ? 'px-1.5 rounded-lg transition-colors' : ''}
                        >
                          {word}
                        </span>
                      );
                    })}
                  </h2>
                  {showTranslation && assistLevel !== 'exam_strict' && (
                    <div className="pt-3 mt-3 border-t border-white/10 text-sm text-emerald-200 space-y-1">
                      {currentQ.questionAr && currentQ.questionAr !== currentQ.question && <div>{currentQ.questionAr}</div>}
                      {currentQ.questionEn && currentQ.questionEn !== currentQ.question && <div dir="ltr">{currentQ.questionEn}</div>}
                      {(currentQ.explanationAr || currentQ.explanation) && (
                        <div className="text-xs text-amber-200">{currentQ.explanationAr || currentQ.explanation}</div>
                      )}
                    </div>
                  )}
                </div>

                {isReadQ ? (
                  <div className="bg-sky-950/60 border border-sky-400/30 rounded-2xl p-5 text-center text-sm font-bold text-sky-100">
                    ركز في قراءة السؤال أولاً — ستظهر منطقة الإجابة بعد لحظات...
                  </div>
                ) : currentQ.type === 'fill_blank' || currentQ.type === 'short_answer' ? (
                  <div className="bg-slate-950/85 border border-white/20 rounded-3xl p-5 space-y-3">
                    <input
                      type="text"
                      disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null}
                      value={textAnswerInput}
                      onChange={(e) => setTextAnswerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && textAnswerInput.trim()) {
                          e.preventDefault();
                          handleSubmitComplexAnswer({ textAnswer: textAnswerInput.trim() });
                        }
                      }}
                      dir="auto"
                      placeholder={isReadOpts ? 'مقفل حتى إشارة البدء...' : 'اكتب إجابتك هنا...'}
                      className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-400 rounded-2xl px-4 py-3.5 text-base font-bold text-white text-center outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null || !textAnswerInput.trim()}
                      onClick={() => handleSubmitComplexAnswer({ textAnswer: textAnswerInput.trim() })}
                      className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer disabled:opacity-50"
                    >
                      إرسال الإجابة
                    </button>
                  </div>
                ) : currentQ.type === 'matching' && Array.isArray(currentQ.leftItems) && Array.isArray(currentQ.rightPool) ? (
                  <div className="bg-slate-950/85 border border-white/20 rounded-3xl p-4 sm:p-5 space-y-3 text-right">
                    {currentQ.leftItems.map((leftText: string) => (
                      <div key={leftText} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                        <div className="text-xs sm:text-sm font-bold text-white" dir="auto">{leftText}</div>
                        <select
                          disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null}
                          value={matchingSelection[leftText] || ''}
                          onChange={(e) => setMatchingSelection((prev) => ({ ...prev, [leftText]: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-bold text-amber-200 outline-none disabled:opacity-60"
                        >
                          <option value="">اختر المطابق...</option>
                          {currentQ.rightPool.map((optRight: string) => (
                            <option key={optRight} value={optRight}>{optRight}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null}
                      onClick={() => handleSubmitComplexAnswer({ pairs: matchingSelection })}
                      className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer disabled:opacity-50"
                    >
                      إرسال التوصيل
                    </button>
                  </div>
                ) : currentQ.type === 'ordering' && orderingItems.length > 0 ? (
                  <div className="bg-slate-950/85 border border-white/20 rounded-3xl p-4 sm:p-5 space-y-2.5 text-right">
                    {orderingItems.map((itemText, oIdx) => (
                      <div key={`${itemText}-${oIdx}`} className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0 tabular-nums">{oIdx + 1}</span>
                          <span className="text-xs sm:text-sm font-bold text-white truncate" dir="auto">{itemText}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null || oIdx === 0}
                            onClick={() => moveOrderingItem(oIdx, -1)}
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null || oIdx === orderingItems.length - 1}
                            onClick={() => moveOrderingItem(oIdx, 1)}
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={isReadOpts || hasSubmittedComplex || selectedOption !== null}
                      onClick={() => handleSubmitComplexAnswer({ order: orderingItems })}
                      className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer disabled:opacity-50"
                    >
                      إرسال الترتيب
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(currentQ.options || []).map((opt: string, idx: number) => {
                      const st = OPTION_STYLES[idx % 4];
                      const isPicked = selectedOption === idx;
                      const lockedByPhase = isReadOpts;
                      const disabled = lockedByPhase || selectedOption !== null;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleAnswer(idx)}
                          className={`${st.bg} ${
                            lockedByPhase
                              ? 'opacity-70 grayscale-[20%]'
                              : isPicked
                              ? `ring-4 ${st.ring} scale-[1.02]`
                              : disabled
                              ? 'opacity-45'
                              : ''
                          } p-5 rounded-2xl shadow-xl flex items-center gap-3.5 text-right transition-all duration-150 cursor-pointer disabled:cursor-default min-h-[82px]`}
                        >
                          <span className="w-12 h-12 rounded-xl bg-black/25 flex items-center justify-center text-2xl font-black shrink-0">
                            {lockedByPhase ? <Lock className="w-5 h-5 opacity-80" /> : st.shape}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-base sm:text-xl font-black break-words" dir="auto">
                              {opt}
                            </div>
                            {showTranslation &&
                              assistLevel !== 'exam_strict' &&
                              currentQ.optionsAr?.[idx] &&
                              currentQ.optionsAr[idx] !== opt && (
                                <div className="text-xs opacity-90">{currentQ.optionsAr[idx]}</div>
                              )}
                          </div>
                          {isPicked && <CheckCircle2 className="w-7 h-7 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {isReadOpts && (
                  <div className="text-center text-xs sm:text-sm font-black text-amber-200 bg-slate-950/80 border border-amber-400/35 rounded-2xl py-2.5">
                    راجع الاختيارات بهدوء — الأزرار ستُفتح مع إشارة البدء!
                  </div>
                )}

                {isGo && selectedOption !== null && (
                  <div className="text-center text-sm font-black text-amber-300 bg-slate-950/80 border border-amber-400/40 rounded-2xl py-3">
                    تم استلام إجابتك — بانتظار كشف الإجابة الصحيحة...
                  </div>
                )}
              </div>
            );
          })()}

        {/* Active Game — REVEAL ANSWER */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'reveal_answer' && currentQ && (
          <div className="w-full max-w-2xl text-center space-y-4">
            {myPlayerRecord?.lastAnswerCorrect ? (
              <div className="bg-emerald-600/95 border-b-[6px] border-emerald-900 rounded-3xl p-6 space-y-2.5 shadow-2xl">
                <CheckCircle2 className="w-14 h-14 mx-auto text-white" />
                <h2 className="text-2xl sm:text-3xl font-black">أحسنت — إجابة صحيحة! 🎉</h2>
                <div className="text-2xl sm:text-3xl font-black font-mono text-amber-200 tabular-nums">
                  +{myPlayerRecord.lastEarnedPoints || 0} نقطة
                </div>
                {myRank && <div className="text-sm font-bold text-emerald-100 tabular-nums">ترتيبك الآن: المركز #{myRank}</div>}
              </div>
            ) : (
              <div className="bg-rose-700/95 border-b-[6px] border-rose-950 rounded-3xl p-6 space-y-2.5 shadow-2xl">
                <XCircle className="w-14 h-14 mx-auto text-white" />
                <h2 className="text-2xl font-black">
                  {selectedOption === null ? 'انتهى الوقت ⏰' : 'حظ أوفر في السؤال القادم 💪'}
                </h2>
                <div className="bg-black/30 rounded-2xl p-3 text-sm sm:text-base font-black text-white">
                  الإجابة الصحيحة:{' '}
                  <span className="text-amber-300" dir="auto">
                    {currentQ.type === 'fill_blank' || currentQ.type === 'short_answer'
                      ? (currentQ.acceptedAnswers?.[0] || currentQ.options?.[0] || '')
                      : currentQ.type === 'matching' && Array.isArray(currentQ.pairs)
                      ? currentQ.pairs.map((p: any) => `${p.left} ← ${p.right}`).join(' | ')
                      : currentQ.type === 'ordering' && Array.isArray(currentQ.orderItems)
                      ? currentQ.orderItems.join(' ← ')
                      : currentQ.options?.[currentQ.correctIndex]}
                  </span>
                </div>
              </div>
            )}

            {/* Full Question + All Options with Exact Texts & Winning Highlight */}
            <div className="bg-slate-950/90 backdrop-blur border border-white/15 rounded-3xl p-4 sm:p-5 space-y-3 text-right">
              <div className="text-sm sm:text-base font-black text-white text-center" dir="auto">
                {currentQ.question}
              </div>
              {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                <div className="text-xs font-bold text-emerald-300 text-center">{currentQ.questionAr}</div>
              )}
              {Array.isArray(currentQ.options) && currentQ.options.length > 0 && currentQ.type !== 'fill_blank' && currentQ.type !== 'short_answer' && currentQ.type !== 'matching' && currentQ.type !== 'ordering' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {currentQ.options.map((optText: string, idx: number) => {
                    const st = OPTION_STYLES[idx % 4];
                    const isCorrect = idx === currentQ.correctIndex;
                    const isMyPick = selectedOption === idx;
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 transition-all ${
                          isCorrect
                            ? 'bg-emerald-600/90 border-amber-300 text-white shadow-lg ring-2 ring-amber-300/60'
                            : isMyPick
                            ? 'bg-rose-900/70 border-rose-400 text-rose-100'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 opacity-75'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg bg-black/25 flex items-center justify-center text-sm font-black shrink-0">
                          {isCorrect ? '✓' : st.shape}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-black break-words" dir="auto">{optText}</div>
                          {currentQ.optionsAr?.[idx] && currentQ.optionsAr[idx] !== optText && (
                            <div className="text-[11px] opacity-90">{currentQ.optionsAr[idx]}</div>
                          )}
                        </div>
                        {isMyPick && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-black/35 shrink-0">
                            إجابتك
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {(currentQ.explanationAr || currentQ.explanation) && (
              <div className="bg-amber-500/15 backdrop-blur border border-amber-400/45 rounded-2xl p-4 text-xs sm:text-sm font-bold text-amber-100 text-right leading-relaxed">
                <span className="text-amber-300 font-black">💡 التوضيح والشرح: </span>
                {currentQ.explanationAr || currentQ.explanation}
              </div>
            )}
          </div>
        )}

        {/* Active Game — LEADERBOARD */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'leaderboard' && (
          <div className="w-full max-w-xl space-y-4 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-3xl p-6 shadow-2xl">
            <h2 className="text-2xl font-black text-center flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400" />
              <span>لوحة الأبطال</span>
            </h2>
            <div className="space-y-2.5">
              {sortedPlayers.slice(0, 6).map((p, idx) => (
                <div
                  key={p.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                    p.id === myPlayerRecord?.id
                      ? 'bg-indigo-600/60 border-amber-300 ring-2 ring-amber-300'
                      : 'bg-slate-900/80 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 tabular-nums ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    {renderAvatarCircle(p.avatar, p.hat, p.realPhotoUrl, p.useRealPhoto, 'w-11 h-11 text-2xl', p.id === myPlayerRecord?.id)}
                    <span className="font-black text-sm truncate">{p.nickname}</span>
                  </div>
                  <span className="font-mono font-black text-amber-300 text-base tabular-nums">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Game — PODIUM */}
        {isPodium && (
          <div className="w-full max-w-2xl text-center space-y-6 bg-slate-950/60 backdrop-blur-md border border-amber-300/40 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="space-y-1">
              <div className="text-xs font-black text-amber-300 flex items-center justify-center gap-1">
                <Sparkles className="w-4 h-4" />
                <span>انتهت المسابقة</span>
              </div>
              <h2 className="text-3xl font-black text-white">منصة تتويج الأبطال</h2>
              {myRank && (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-300 tabular-nums">
                    حققت المركز #{myRank} · نقاط اللعبة: {myPlayerRecord?.score || 0}
                  </p>
                  <p className="text-xs font-black text-amber-300 tabular-nums">
                    ★ نجوم الإنجاز المكتسبة: {myPlayerRecord?.starsEarned ?? 0} / {roomState?.maxStarsPerMatch ?? 10}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-end justify-center gap-3 sm:gap-5 pt-6">
              {sortedPlayers[1] && (
                <div className="flex-1 flex flex-col items-center gap-2">
                  {renderAvatarCircle(sortedPlayers[1].avatar, sortedPlayers[1].hat, sortedPlayers[1].realPhotoUrl, sortedPlayers[1].useRealPhoto, 'w-16 h-16 text-3xl')}
                  <span className="text-xs font-black truncate max-w-full">{sortedPlayers[1].nickname}</span>
                  <span className="text-xs font-mono text-amber-300 tabular-nums">{sortedPlayers[1].score}</span>
                  <span className="text-[11px] font-bold text-yellow-200 tabular-nums">★ {sortedPlayers[1].starsEarned ?? 0}/{roomState?.maxStarsPerMatch ?? 10}</span>
                  <div className="w-full h-24 rounded-t-2xl bg-slate-500/90 border border-slate-200/70 flex items-center justify-center text-2xl font-black shadow-xl">
                    2
                  </div>
                </div>
              )}
              {sortedPlayers[0] && (
                <div className="flex-1 flex flex-col items-center gap-2">
                  <div className="text-3xl animate-bounce">👑</div>
                  {renderAvatarCircle(sortedPlayers[0].avatar, sortedPlayers[0].hat, sortedPlayers[0].realPhotoUrl, sortedPlayers[0].useRealPhoto, 'w-20 h-20 text-4xl', true)}
                  <span className="text-sm font-black truncate max-w-full">{sortedPlayers[0].nickname}</span>
                  <span className="text-sm font-mono font-black text-amber-300 tabular-nums">{sortedPlayers[0].score}</span>
                  <span className="text-xs font-black text-yellow-200 tabular-nums">★ {sortedPlayers[0].starsEarned ?? 0}/{roomState?.maxStarsPerMatch ?? 10}</span>
                  <div className="w-full h-36 rounded-t-2xl bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 border border-amber-100 flex items-center justify-center text-4xl font-black shadow-2xl">
                    1
                  </div>
                </div>
              )}
              {sortedPlayers[2] && (
                <div className="flex-1 flex flex-col items-center gap-2">
                  {renderAvatarCircle(sortedPlayers[2].avatar, sortedPlayers[2].hat, sortedPlayers[2].realPhotoUrl, sortedPlayers[2].useRealPhoto, 'w-14 h-14 text-2xl')}
                  <span className="text-xs font-black truncate max-w-full">{sortedPlayers[2].nickname}</span>
                  <span className="text-xs font-mono text-amber-300 tabular-nums">{sortedPlayers[2].score}</span>
                  <span className="text-[11px] font-bold text-yellow-200 tabular-nums">★ {sortedPlayers[2].starsEarned ?? 0}/{roomState?.maxStarsPerMatch ?? 10}</span>
                  <div className="w-full h-20 rounded-t-2xl bg-amber-800/90 border border-amber-400/70 flex items-center justify-center text-xl font-black shadow-xl">
                    3
                  </div>
                </div>
              )}
            </div>

            {roomState?.gameMode === 'teams' && Array.isArray(roomState?.teamStandings) && roomState.teamStandings.length > 0 && (
              <div className="bg-slate-900/80 border border-amber-400/30 rounded-2xl p-3 text-right space-y-1.5">
                <div className="text-xs font-black text-amber-300">ترتيب الفرق</div>
                {roomState.teamStandings.slice(0, 4).map((t: any, idx: number) => (
                  <div key={t.teamName} className="flex items-center justify-between text-xs font-bold text-slate-100">
                    <span>#{idx + 1} · {t.teamName} ({t.playersCount})</span>
                    <span className="font-mono text-amber-300 tabular-nums">{t.totalScore}</span>
                  </div>
                ))}
              </div>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 font-black text-sm cursor-pointer"
              >
                العودة لشاشة المعمل
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NagahHootPlayerArena;
