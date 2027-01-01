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
import {
  NagahHootAvatar,
  NagahHootAvatarMood,
  NAGAHHOOT_CHARACTERS,
  NAGAHHOOT_FLAGSHIP_CHARACTERS,
  NAGAHHOOT_ACCESSORIES,
  resolveCharacterMeta
} from './NagahHootAvatar';

export const NAGAHHOOT_AVATARS: Array<{ emoji: string; label: string; bg: string }> = NAGAHHOOT_CHARACTERS.map((c) => ({
  emoji: c.emoji,
  label: c.label,
  bg: c.bg
}));

export const NAGAHHOOT_HATS = NAGAHHOOT_ACCESSORIES.map((a) => a.emoji);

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
  const c = resolveCharacterMeta(emoji);
  return { emoji: c.emoji, label: c.label, bg: c.bg };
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
    this.playTone(330, 0.12, 'triangle', 0.055);
    setTimeout(() => this.playTone(262, 0.16, 'sine', 0.05), 110);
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
  const lastAppliedNhRef = useRef<{
    roomId: string;
    updatedAt: number;
    masteryRoundCount: number;
    questionEpoch: number;
    questionIndex: number;
  }>({ roomId: '', updatedAt: 0, masteryRoundCount: 0, questionEpoch: 0, questionIndex: 0 });
  const [internalConnected, setInternalConnected] = useState(false);
  const [internalLatencyMs, setInternalLatencyMs] = useState<number | null>(null);
  const [internalState, setInternalState] = useState<any>(null);
  const [internalTimer, setInternalTimer] = useState<number>(20);
  const [kickedNotice, setKickedNotice] = useState<string>('');
  const kickedRoomIdRef = useRef<string>('');

  const applyInternalState = (next: any) => {
    if (!next || typeof next !== 'object') return;
    const nextRoomId = String(next.roomId || '');
    const nextUpdatedAt = Number(next.updatedAt || 0);
    const nextMastery = Number(next.masteryRoundCount ?? 0);
    const nextEpoch = Number(next.questionEpoch ?? 0);
    const nextQIdx = Number(next.currentQuestionIndex ?? 0);

    const kickedList: string[] = Array.isArray(next.kickedPlayerIds)
      ? next.kickedPlayerIds.map((k: any) => String(k || '').toUpperCase())
      : [];
    const upperCode = String(presetStudent?.traineeCode || '').trim().toUpperCase();
    const myIdUpper = String(presetStudent?.traineeId || '').trim().toUpperCase();
    const guestIdUpper = String(stableGuestIdRef.current || '').trim().toUpperCase();
    if (
      next.isActive &&
      kickedList.length > 0 &&
      ((upperCode && kickedList.includes(upperCode)) ||
        (myIdUpper && kickedList.includes(myIdUpper)) ||
        (guestIdUpper && kickedList.includes(guestIdUpper)))
    ) {
      kickedRoomIdRef.current = nextRoomId;
      setInternalState(null);
      setKickedNotice('تم إخراجك من قاعة المسابقة بواسطة المدرب.');
      onClose?.();
      return;
    }
    if (nextRoomId && kickedRoomIdRef.current === nextRoomId) {
      return;
    }

    if (
      next.isActive &&
      nextRoomId &&
      nextRoomId === lastAppliedNhRef.current.roomId
    ) {
      if (nextUpdatedAt > 0 && nextUpdatedAt < lastAppliedNhRef.current.updatedAt) {
        return;
      }
      if (nextMastery < lastAppliedNhRef.current.masteryRoundCount) return;
      if (nextMastery === lastAppliedNhRef.current.masteryRoundCount && nextEpoch < lastAppliedNhRef.current.questionEpoch) {
        return;
      }
      if (
        nextMastery === lastAppliedNhRef.current.masteryRoundCount &&
        nextEpoch === lastAppliedNhRef.current.questionEpoch &&
        nextQIdx < lastAppliedNhRef.current.questionIndex
      ) {
        return;
      }
      const stageRank: Record<string, number> = {
        lobby: 0,
        get_ready: 1,
        read_question: 2,
        read_options: 3,
        question: 4,
        reveal_answer: 5,
        leaderboard: 6,
        podium: 7
      };
      if (
        nextMastery === lastAppliedNhRef.current.masteryRoundCount &&
        nextEpoch === lastAppliedNhRef.current.questionEpoch &&
        nextQIdx === lastAppliedNhRef.current.questionIndex &&
        (stageRank[String(next.stage || 'lobby')] ?? 0) < (stageRank[String(stageRef.current || 'lobby')] ?? 0)
      ) {
        return;
      }
    }
    if (next.isActive) {
      if (kickedRoomIdRef.current && kickedRoomIdRef.current !== nextRoomId) {
        kickedRoomIdRef.current = '';
        setKickedNotice('');
      }
      lastAppliedNhRef.current = {
        roomId: nextRoomId || lastAppliedNhRef.current.roomId,
        updatedAt: Math.max(nextUpdatedAt, lastAppliedNhRef.current.updatedAt),
        masteryRoundCount: Math.max(nextMastery, lastAppliedNhRef.current.masteryRoundCount),
        questionEpoch: nextMastery > lastAppliedNhRef.current.masteryRoundCount
          ? nextEpoch
          : Math.max(nextEpoch, lastAppliedNhRef.current.questionEpoch),
        questionIndex: nextQIdx
      };
    } else if (
      next?.closedByHost === true ||
      (nextUpdatedAt > 0 && nextUpdatedAt >= lastAppliedNhRef.current.updatedAt) ||
      !lastAppliedNhRef.current.roomId
    ) {
      lastAppliedNhRef.current = {
        roomId: '',
        updatedAt: nextUpdatedAt,
        masteryRoundCount: 0,
        questionEpoch: 0,
        questionIndex: 0
      };
    } else {
      return;
    }
    setInternalState(next);
    if (typeof next?.timerSeconds === 'number') {
      setInternalTimer(next.timerSeconds);
    }
  };

  const roomState = isExternalManaged ? externalState : internalState;
  const connected = isExternalManaged ? Boolean(externalConnected) : internalConnected;
  const baseTimerSeconds = isExternalManaged
    ? typeof externalTimer === 'number'
      ? externalTimer
      : Number(roomState?.timerSeconds ?? 20)
    : internalTimer;

  // Monotonic wall-clock countdown fallback so timer never visually freezes at 2s if a WS tick drops
  const [wallClockTimer, setWallClockTimer] = useState<number | null>(null);
  useEffect(() => {
    const st = roomState?.stage;
    const isTimedStage = st === 'read_question' || st === 'read_options' || st === 'question';
    const stageStart = Number(roomState?.stageStartedAt || 0);
    const durSec = Number(roomState?.activeStageDurationSec || roomState?.currentMaxDurationSec || 0);
    if (!roomState?.isActive || !isTimedStage || roomState?.gameMode === 'trainer_paced' || !stageStart || durSec <= 0) {
      setWallClockTimer(null);
      return;
    }
    const compute = () => {
      const rem = Math.max(0, Math.ceil((durSec * 1000 - Math.max(0, Date.now() - stageStart)) / 1000));
      setWallClockTimer(rem);
    };
    compute();
    const id = setInterval(compute, 500);
    return () => clearInterval(id);
  }, [roomState?.isActive, roomState?.stage, roomState?.stageStartedAt, roomState?.activeStageDurationSec, roomState?.currentMaxDurationSec, roomState?.gameMode]);

  const timerSeconds =
    wallClockTimer !== null && Math.abs(wallClockTimer - baseTimerSeconds) <= 4
      ? Math.min(baseTimerSeconds, wallClockTimer)
      : wallClockTimer !== null && baseTimerSeconds <= 3 && wallClockTimer < baseTimerSeconds
      ? wallClockTimer
      : baseTimerSeconds;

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
    if (presetName) return presetName.split(/\s+/).slice(0, 2).join(' ');
    const presetCode = (presetStudent?.traineeCode || '').trim().toUpperCase();
    try {
      if (presetCode) {
        return localStorage.getItem(`${STORAGE_NICK_KEY}_${presetCode}`) || '';
      }
      return localStorage.getItem(STORAGE_NICK_KEY) || '';
    } catch {
      return '';
    }
  });
  const [manualCode, setManualCode] = useState<string>(presetStudent?.traineeCode || '');
  const [hasConfirmedJoin, setHasConfirmedJoin] = useState<boolean>(
    Boolean(presetStudent?.traineeCode || presetStudent?.realName)
  );

  // Strictly re-sync player identity on shared lab PCs whenever logged-in student changes
  useEffect(() => {
    const presetCode = (presetStudent?.traineeCode || '').trim();
    const presetName = (presetStudent?.realName || '').trim();
    if (!presetCode && !presetName) return;
    if (presetCode) setManualCode(presetCode);
    if (presetName) {
      setNickname(presetName.split(/\s+/).slice(0, 2).join(' '));
    }
    setHasConfirmedJoin(true);
  }, [presetStudent?.traineeCode, presetStudent?.realName, presetStudent?.traineeId]);
  const [showAvatarPicker, setShowAvatarPicker] = useState<boolean>(false);
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [autoExplainMap, setAutoExplainMap] = useState<Record<string, { translationAr?: string; explanationAr?: string; loading?: boolean }>>({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswerInput, setTextAnswerInput] = useState<string>('');
  const [matchingSelection, setMatchingSelection] = useState<Record<string, string>>({});
  const [orderingItems, setOrderingItems] = useState<string[]>([]);
  const [wordBankSlots, setWordBankSlots] = useState<string[]>([]);
  const [hasSubmittedComplex, setHasSubmittedComplex] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [lastAckKey, setLastAckKey] = useState<string>('');
  const [localLifelineRes, setLocalLifelineRes] = useState<{
    questionIndex: number;
    hiddenOptions?: number[];
    audienceVotes?: number[];
    skipped?: boolean;
  } | null>(null);
  const lastAckKeyRef = useRef<string>('');
  const answerFallbackTimerRef = useRef<any>(null);
  const [restoredRoundNotice, setRestoredRoundNotice] = useState<string>('');
  const [liveReactions, setLiveReactions] = useState<Array<{ id: string; emoji: string; fromName: string }>>([]);
  const reactionCooldownRef = useRef<number>(0);
  const lastFeedbackQRef = useRef<string>('');
  const lastQuestionRoundRef = useRef<string>('');
  const lastQuestionStartedAtRef = useRef<number>(0);
  const prevStageForResetRef = useRef<string>('lobby');
  const stableGuestIdRef = useRef<string>('');
  const stageRef = useRef<string>('lobby');
  const qIndexRef = useRef<number>(0);
  const qEpochRef = useRef<number>(0);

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

  const submitAnswerHttpFallback = (payload: any, ackKey: string) => {
    fetch('/api/lab/nagahhoot/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          lastAckKeyRef.current = ackKey;
          setLastAckKey(ackKey);
          if (json?.state && !isExternalManaged) {
            applyInternalState(json.state);
          }
        }
      })
      .catch(() => {});
  };

  const sendEvent = (event: string, data?: any) => {
    if (event === 'nagahhoot:answer') {
      const ackKey = `${roomState?.roomId || ''}:${data?.questionIndex ?? qIndexRef.current}`;
      if (answerFallbackTimerRef.current) {
        clearTimeout(answerFallbackTimerRef.current);
      }
      answerFallbackTimerRef.current = setTimeout(() => {
        if (lastAckKeyRef.current !== ackKey) {
          submitAnswerHttpFallback(data, ackKey);
        }
      }, 450);
    }

    if (onSendEvent) {
      const ok = onSendEvent(event, data);
      if (!ok && event === 'nagahhoot:answer') {
        const ackKey = `${roomState?.roomId || ''}:${data?.questionIndex ?? qIndexRef.current}`;
        submitAnswerHttpFallback(data, ackKey);
      }
      return ok;
    }

    const sentWs = wsRef.current ? wsRef.current.send(event, data) : false;
    if (!sentWs && (event === 'nagahhoot:join' || event === 'nagahhoot:answer' || event === 'nagahhoot:use_lifeline')) {
      const endpoint =
        event === 'nagahhoot:join'
          ? '/api/lab/nagahhoot/join'
          : event === 'nagahhoot:use_lifeline'
          ? '/api/lab/nagahhoot/lifeline'
          : '/api/lab/nagahhoot/answer';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data || {})
      })
        .then((r) => r.json())
        .then((json) => {
          if (event === 'nagahhoot:join' && json?.kicked) {
            kickedRoomIdRef.current = String(json?.roomId || roomState?.roomId || '');
            setInternalState(null);
            setKickedNotice('تم إخراجك من قاعة المسابقة بواسطة المدرب.');
            onClose?.();
            return;
          }
          if (event === 'nagahhoot:use_lifeline' && json?.success && json?.result?.activeLifelineResult) {
            setLocalLifelineRes(json.result.activeLifelineResult);
          }
          if (json?.success && json?.state) {
            applyInternalState(json.state);
            if (event === 'nagahhoot:join' && json?.reconnected && (json?.restoredScore > 0 || json?.restoredAnsweredCurrent)) {
              setRestoredRoundNotice('تمت استعادة جولتك ونقاطك بنجاح');
              setTimeout(() => setRestoredRoundNotice(''), 4000);
            }
            if (event === 'nagahhoot:answer') {
              const ackKey = `${roomState?.roomId || ''}:${data?.questionIndex ?? qIndexRef.current}`;
              lastAckKeyRef.current = ackKey;
              setLastAckKey(ackKey);
            }
          }
        })
        .catch(() => {});
      return true;
    }
    return sentWs;
  };

  const emitReaction = (emoji: string) => {
    const now = Date.now();
    if (now - reactionCooldownRef.current < 900) return;
    reactionCooldownRef.current = now;
    playerAudio.playClick();
    const senderName = (nickname || presetStudent?.realName || 'بطل النجاح').trim();
    sendEvent('nagahhoot:react', { emoji, nickname: senderName });
  };

  useEffect(() => {
    if (isExternalManaged) return;
    let cancelled = false;
    fetch('/api/nagahhoot/state?role=student')
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json?.state) {
          applyInternalState(json.state);
        }
      })
      .catch(() => {});

    const conn = connectLabWebSocket({
      role: 'student',
      branchId: presetStudent?.branchId || 'global',
      studentCode: effectiveCode || undefined,
      studentName: nickname || presetStudent?.realName || undefined,
      onStatusChange: setInternalConnected,
      onLatencyChange: setInternalLatencyMs,
      onEvent: (event, data) => {
        if (event === 'lab:init' && data?.nagahhootState) {
          applyInternalState(data.nagahhootState);
        } else if (event === 'nagahhoot:state') {
          applyInternalState(data);
        } else if (event === 'nagahhoot:closed') {
          lastAppliedNhRef.current = {
            roomId: '',
            updatedAt: Math.max(Number(data?.ts || Date.now()), lastAppliedNhRef.current.updatedAt),
            masteryRoundCount: 0,
            questionEpoch: 0,
            questionIndex: 0
          };
          setInternalState(null);
          setLaserPos(null);
          onClose?.();
        } else if (event === 'nagahhoot:kicked') {
          kickedRoomIdRef.current = String(data?.roomId || lastAppliedNhRef.current.roomId || '');
          setInternalState(null);
          setKickedNotice('تم إخراجك من قاعة المسابقة بواسطة المدرب.');
          onClose?.();
        } else if (event === 'nagahhoot:tick' && typeof data?.timerSeconds === 'number') {
          if (data.stage && data.stage !== stageRef.current) return;
          if (typeof data.questionIndex === 'number' && data.questionIndex !== qIndexRef.current) return;
          if (typeof data.questionEpoch === 'number' && data.questionEpoch !== qEpochRef.current) return;
          setInternalTimer(data.timerSeconds);
        } else if (event === 'nagahhoot:laser') {
          setLaserPos(data?.pos || null);
        } else if (event === 'nagahhoot:answer_ack' && data?.accepted) {
          if (answerFallbackTimerRef.current) {
            clearTimeout(answerFallbackTimerRef.current);
            answerFallbackTimerRef.current = null;
          }
          const ackKey = `${data?.roomId || lastAppliedNhRef.current.roomId || ''}:${data.questionIndex ?? qIndexRef.current}`;
          lastAckKeyRef.current = ackKey;
          setLastAckKey(ackKey);
        } else if (event === 'nagahhoot:lifeline_result' && data?.activeLifelineResult) {
          setLocalLifelineRes(data.activeLifelineResult);
        } else if (event === 'nagahhoot:reaction' && data?.emoji) {
          const item = {
            id: String(data.id || `${Date.now()}-${Math.random()}`),
            emoji: String(data.emoji),
            fromName: String(data.fromName || 'بطل النجاح')
          };
          setLiveReactions((prev) => [...prev.slice(-4), item]);
          setTimeout(() => {
            setLiveReactions((prev) => prev.filter((r) => r.id !== item.id));
          }, 2600);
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
            applyInternalState(json.state);
          }
        })
        .catch(() => {});
    }, 3500);
    return () => clearInterval(timer);
  }, [isExternalManaged, internalConnected]);

  const currentQIndex = Number(roomState?.currentQuestionIndex ?? 0);
  const currentQ = roomState?.currentQuestion || null;
  const stage: string = roomState?.stage || 'lobby';
  stageRef.current = stage;
  qIndexRef.current = currentQIndex;
  qEpochRef.current = Number(roomState?.questionEpoch || 0);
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
    const qEpoch = Number(roomState?.questionEpoch || 0);
    const masteryCount = Number(roomState?.masteryRoundCount || 0);
    const roundKey = `${roomState?.roomId || ''}:${currentQIndex}:${masteryCount}`;
    const startedAt = Number(roomState?.questionStartedAt || roomState?.stageStartedAt || 0);
    const isReopened =
      stage === 'question' &&
      (prevStageForResetRef.current === 'reveal_answer' ||
        prevStageForResetRef.current === 'leaderboard' ||
        prevStageForResetRef.current === 'podium') &&
      startedAt > 0 &&
      startedAt !== lastQuestionStartedAtRef.current;
    const isRestartGetReady = stage === 'get_ready' && prevStageForResetRef.current !== 'get_ready';
    const isNewQuestion =
      Boolean(roomState?.roomId) &&
      (lastQuestionRoundRef.current !== roundKey || isReopened || isRestartGetReady);

    if (isNewQuestion) {
      lastQuestionRoundRef.current = roundKey;
      lastAckKeyRef.current = '';
      if (answerFallbackTimerRef.current) {
        clearTimeout(answerFallbackTimerRef.current);
        answerFallbackTimerRef.current = null;
      }
      setSelectedOption(null);
      setLocalLifelineRes(null);
      setTextAnswerInput('');
      setMatchingSelection({});
      setHasSubmittedComplex(false);
      setLastAckKey('');
      setOrderingItems(Array.isArray(currentQ?.orderPool) ? [...currentQ.orderPool] : []);
      const slotCount = Math.max(1, Number(currentQ?.wordBankSlotCount) || (Array.isArray(currentQ?.wordBankAnswers) ? currentQ.wordBankAnswers.length : 1));
      setWordBankSlots(currentQ?.type === 'word_bank' ? Array.from({ length: slotCount }, () => '') : []);
      setShowTranslation(assistLevel === 'training');
    } else if (stage === 'question' || stage === 'reveal_answer') {
      const answeredIds: string[] = Array.isArray(roomState?.answeredPlayerIds) ? roomState.answeredPlayerIds : [];
      const serverRecordedMe =
        Boolean(myPlayerRecord?.id && answeredIds.includes(myPlayerRecord.id)) ||
        Boolean(myPlayerId && answeredIds.includes(myPlayerId)) ||
        Boolean(myPlayerRecord?.answeredCurrent);
      if (serverRecordedMe) {
        if (answerFallbackTimerRef.current) {
          clearTimeout(answerFallbackTimerRef.current);
          answerFallbackTimerRef.current = null;
        }
        const ackKey = `${roomState?.roomId || ''}:${currentQIndex}`;
        lastAckKeyRef.current = ackKey;
        setLastAckKey((prev) => prev || ackKey);
        if (typeof myPlayerRecord?.lastAnswerIndex === 'number') {
          setSelectedOption((prev) => (prev !== null ? prev : myPlayerRecord.lastAnswerIndex));
        } else if (
          currentQ &&
          currentQ.type !== 'mcq' &&
          currentQ.type !== 'true_false' &&
          currentQ.type !== 'poll' &&
          !hasSubmittedComplex
        ) {
          setHasSubmittedComplex(true);
        }
        if (stage === 'question' && (myPlayerRecord?.score ?? 0) > 0 && !restoredRoundNotice) {
          setRestoredRoundNotice('تمت استعادة جولتك ونقاطك بنجاح');
          setTimeout(() => setRestoredRoundNotice(''), 4000);
        }
      }
      if (stage === 'question' && Array.isArray(currentQ?.orderPool) && orderingItems.length === 0) {
        setOrderingItems([...currentQ.orderPool]);
      }
    }

    if (stage === 'read_question' || stage === 'read_options' || stage === 'question') {
      if (startedAt > 0) lastQuestionStartedAtRef.current = startedAt;
    }
    prevStageForResetRef.current = stage;

    if (stage === 'reveal_answer') {
      setLaserPos(null);
      const key = `${roomState?.roomId}-${currentQIndex}-${qEpoch}`;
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
    } else if (stage !== 'read_question' && stage !== 'read_options' && stage !== 'question') {
      setLaserPos(null);
    }
  }, [stage, currentQIndex, roomState?.roomId, roomState?.questionEpoch, roomState?.masteryRoundCount, roomState?.questionStartedAt, roomState?.stageStartedAt, roomState?.answeredPlayerIds, myPlayerRecord?.lastAnswerIndex, myPlayerRecord?.answeredCurrent, assistLevel]);

  useEffect(() => {
    if (
      roomState?.laserPos === null ||
      (roomState?.laserPos !== undefined && stage !== 'read_question' && stage !== 'read_options' && stage !== 'question')
    ) {
      setLaserPos(null);
    }
  }, [roomState?.laserPos, stage]);

  const persistCustomization = (nextAvatar: string, nextHat: string, nextFrame: string, nextNick: string) => {
    try {
      localStorage.setItem(STORAGE_AVATAR_KEY, nextAvatar);
      localStorage.setItem(STORAGE_HAT_KEY, nextHat);
      localStorage.setItem(STORAGE_FRAME_KEY, nextFrame);
      const codeUpper = (presetStudent?.traineeCode || '').trim().toUpperCase();
      if (nextNick.trim()) {
        if (codeUpper) {
          localStorage.setItem(`${STORAGE_NICK_KEY}_${codeUpper}`, nextNick.trim());
        } else {
          localStorage.setItem(STORAGE_NICK_KEY, nextNick.trim());
        }
      }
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
    if (stage !== 'question' || selectedOption === optIdx) return;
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
      traineeId: presetStudent?.traineeId,
      traineeCode: effectiveCode || undefined,
      nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
      avatar,
      hat,
      optionIndex: optIdx,
      questionIndex: currentQIndex,
      questionId: currentQ?.id,
      questionEpoch: Number(roomState?.questionEpoch || 0),
      roundId: roomState?.roundId
    });
  };

  const handleSubmitComplexAnswer = (payload: { textAnswer?: string; pairs?: Record<string, string>; order?: string[]; wordBank?: string[] }) => {
    if (stage !== 'question') return;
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
      traineeId: presetStudent?.traineeId,
      traineeCode: effectiveCode || undefined,
      nickname: (nickname || presetStudent?.realName || 'بطل النجاح').trim(),
      avatar,
      hat,
      questionIndex: currentQIndex,
      questionId: currentQ?.id,
      questionEpoch: Number(roomState?.questionEpoch || 0),
      roundId: roomState?.roundId,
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
    size = 'w-16 h-16',
    highlightSelf = false,
    mood: NagahHootAvatarMood = 'idle'
  ) => {
    const ringStyle = highlightSelf ? `ring-4 ${currentFrame.ring} shadow-xl` : 'ring-2 ring-white/45 shadow-lg';
    return (
      <NagahHootAvatar
        avatar={pAvatar}
        hat={pHat}
        photoUrl={pPhoto}
        useRealPhoto={Boolean(pUsePhoto)}
        className={size}
        ringClassName={ringStyle}
        mood={mood}
      />
    );
  };

  const sortedPlayers: any[] = Array.isArray(roomState?.players) ? roomState.players : [];
  const activeAvatar = myPlayerRecord?.avatar || avatar;
  const activeHat = myPlayerRecord?.hat !== undefined ? myPlayerRecord.hat : hat;
  const isPodium = stage === 'podium' && Boolean(roomState?.isActive);

  const getTextDirection = (text?: string): 'ltr' | 'auto' => {
    const s = String(text || '');
    const enCount = (s.match(/[A-Za-z]/g) || []).length;
    const arCount = (s.match(/[\u0600-\u06FF]/g) || []).length;
    return enCount > arCount ? 'ltr' : 'auto';
  };

  const getQuestionSizeClass = (text?: string) => {
    const len = String(text || '').trim().length;
    if (len <= 65) return 'text-[clamp(1.35rem,3vw,3rem)]';
    if (len <= 130) return 'text-[clamp(1.15rem,2.4vw,2.35rem)]';
    return 'text-[clamp(1rem,1.9vw,1.9rem)]';
  };

  const getOptionSizeClass = (text?: string) => {
    const len = String(text || '').trim().length;
    if (len <= 36) return 'text-[clamp(1rem,1.75vw,1.95rem)]';
    if (len <= 85) return 'text-[clamp(0.9rem,1.4vw,1.5rem)]';
    return 'text-[clamp(0.82rem,1.15vw,1.2rem)]';
  };

  return (
    <div
      dir="rtl"
      data-no-autofit="true"
      className={`${
        standalone ? 'relative h-[100dvh] w-full' : 'fixed inset-0 z-[160] h-[100dvh]'
      } bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col overflow-hidden`}
    >
      {/* Joyful Studio Backdrop Artwork */}
      <img
        src={isPodium ? '/assets/nagahhoot/podium_stage.jpg' : '/assets/nagahhoot/studio_backdrop.jpg'}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none fixed inset-0 w-full h-full object-cover opacity-10 dark:opacity-55"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-indigo-100/80 via-slate-50/85 to-slate-100/95 dark:from-indigo-950/75 dark:via-slate-950/55 dark:to-slate-950/90" />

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

      {/* Subtle Live Reactions Floating Strip */}
      {liveReactions.length > 0 && (
        <div className="pointer-events-none fixed top-16 left-4 z-30 flex flex-col gap-1.5 items-start">
          {liveReactions.map((r) => (
            <div
              key={r.id}
              className="px-3 py-1.5 rounded-full bg-slate-900/90 border border-amber-300/40 shadow-lg flex items-center gap-2 text-xs sm:text-sm font-black text-white animate-bounce"
            >
              <span className="text-lg leading-none">{r.emoji}</span>
              <span className="truncate max-w-[140px]">{r.fromName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Top HUD Bar — adapts to Day/Light Mode and Dark Mode */}
      <div className="relative z-20 px-3 py-1.5 sm:px-5 sm:py-2 bg-white/95 dark:bg-slate-950/95 border-b border-slate-200 dark:border-white/15 flex items-center justify-between gap-2 shrink-0 text-slate-900 dark:text-white shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {renderAvatarCircle(activeAvatar, activeHat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-9 h-9 sm:w-11 sm:h-11 lg:w-12 lg:h-12 text-lg sm:text-2xl', true)}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-sm sm:text-lg lg:text-xl truncate text-slate-900 dark:text-white">
                {myPlayerRecord?.nickname || nickname || presetStudent?.realName || 'بطل النجاح'}
              </span>
              {connected ? (
                <span
                  title={`سرعة الاتصال: ${myPlayerRecord?.latencyMs ?? internalLatencyMs ?? '--'}ms`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0"
                >
                  <Wifi className="w-4 h-4 shrink-0" />
                  <span>
                    {typeof (myPlayerRecord?.latencyMs ?? internalLatencyMs) === 'number'
                      ? `${myPlayerRecord?.latencyMs ?? internalLatencyMs}ms`
                      : 'متصل'}
                  </span>
                </span>
              ) : (
                <WifiOff className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
              )}
              {(roomState?.masteryRoundCount ?? 0) > 0 && (
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-400/50 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0">
                  🛡️ حارس الإتقان 2x
                </span>
              )}
              {restoredRoundNotice && (
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-400/40 text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-200 whitespace-nowrap shrink-0">
                  {restoredRoundNotice}
                </span>
              )}
            </div>
            <div className="text-sm sm:text-base lg:text-lg text-indigo-700 dark:text-indigo-200 font-black flex items-center gap-2.5 tabular-nums leading-tight">
              <span className="font-mono text-amber-600 dark:text-amber-300">{myPlayerRecord?.score ?? 0} نقطة</span>
              {myRank && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300">المركز #{myRank}</span>
                </>
              )}
              {(stage === 'read_question' || stage === 'read_options' || stage === 'question') &&
                roomState?.showLiveScoresDuringQuestion === false && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-xs sm:text-sm text-amber-200/90 inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      <span>نقاط السؤال مخفية حتى نهايته</span>
                    </span>
                  </>
                )}
              {(myPlayerRecord?.streak ?? 0) > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-orange-300 inline-flex items-center gap-1">
                    <Flame className="w-5 h-5" />x{myPlayerRecord.streak}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAvatarPicker((v) => !v)}
            className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm sm:text-base font-black flex items-center gap-2 cursor-pointer whitespace-nowrap shadow"
            title="خزانة الشخصيات والإكسسوارات"
          >
            <Palette className="w-5 h-5" />
            <span className="hidden sm:inline">شخصيتي</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {isMuted ? <VolumeX className="w-6 h-6 text-rose-400" /> : <Volume2 className="w-6 h-6 text-emerald-400" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-white/10 hover:bg-rose-600 text-sm sm:text-base font-black flex items-center gap-2 cursor-pointer whitespace-nowrap"
              title="تصغير والعودة للمعمل"
            >
              <Minimize2 className="w-5 h-5" />
              <span className="hidden sm:inline">تصغير</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Character & Accessory Wardrobe Drawer */}
      {showAvatarPicker && (
        <div className="relative z-20 bg-slate-900/98 backdrop-blur-md border-b-2 border-amber-400/50 px-4 py-5 space-y-4 max-h-[75dvh] overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-20 h-20 sm:w-24 sm:h-24', true)}
                <div>
                  <h3 className="text-base sm:text-lg font-black text-amber-300">خزانة الأبطال — صمّم شخصيتك!</h3>
                  <p className="text-xs sm:text-sm text-slate-300 font-bold">اختر وجه شخصيتك وألبسها سماعة أو نظارة أو تاجاً مباشراً</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarPicker(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {NAGAHHOOT_FLAGSHIP_CHARACTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handlePickAvatar(c.emoji)}
                  className={`p-2.5 rounded-2xl flex flex-col items-center gap-1.5 transition-all cursor-pointer border-2 ${
                    avatar === c.emoji && !useRealPhoto
                      ? 'bg-amber-400/25 border-amber-300 scale-105 shadow-xl'
                      : 'bg-slate-800/85 border-slate-700/80 hover:border-white/50 hover:scale-105'
                  }`}
                  title={c.label}
                >
                  <NagahHootAvatar avatar={c.emoji} className="w-14 h-14 sm:w-16 sm:h-16" ringClassName="ring-2 ring-white/50 shadow-lg" />
                  <span className="text-xs font-black text-white truncate max-w-full">{c.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-black text-amber-200">ألبِس شخصيتك الإكسسوار المناسب:</div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {NAGAHHOOT_ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id || 'none'}
                    type="button"
                    onClick={() => handlePickHat(acc.emoji)}
                    className={`p-2 rounded-2xl flex flex-col items-center gap-1 cursor-pointer border-2 transition-all ${
                      hat === acc.emoji
                        ? 'bg-amber-400 text-slate-950 border-white scale-105 font-black shadow-lg'
                        : 'bg-slate-800/90 text-slate-100 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <NagahHootAvatar
                      avatar={avatar}
                      hat={acc.emoji}
                      className="w-11 h-11 sm:w-12 sm:h-12"
                      ringClassName="ring-1 ring-white/30"
                    />
                    <span className="text-[11px] font-black truncate max-w-full">{acc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-black text-slate-300">الإطار:</span>
                {NAGAHHOOT_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handlePickFrame(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border ${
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
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border ${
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

      {/* Main Arena Content — Fluid Full-Viewport Layout across mobile, laptop & 15"-22" screens */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y flex flex-col items-center px-2.5 py-2 pb-4 sm:px-4 sm:py-3 lg:px-6 lg:py-4 w-full max-w-none mx-auto">
        {/* Waiting Room */}
        {!roomState?.isActive && (
          <div className="text-center space-y-6 max-w-2xl w-full bg-white dark:bg-slate-950/88 border-2 border-slate-200 dark:border-white/15 rounded-3xl p-8 sm:p-12 shadow-2xl my-auto">
            <img
              src="/assets/nagahhoot/mascot_emblem.jpg"
              alt="نجاح هوت"
              referrerPolicy="no-referrer"
              className="w-28 h-28 sm:w-32 sm:h-32 mx-auto rounded-3xl object-cover shadow-xl ring-2 ring-amber-300/60"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white">استوديو نجاح هوت للأبطال</h1>
              {kickedNotice ? (
                <div className="px-4 py-3 rounded-2xl bg-rose-100 dark:bg-rose-600/25 border border-rose-400/50 text-rose-700 dark:text-rose-200 text-base sm:text-lg font-black">
                  {kickedNotice}
                </div>
              ) : (
                <p className="text-base sm:text-xl text-indigo-700 dark:text-indigo-100 leading-relaxed font-bold">
                  {connected
                    ? 'أنت جاهز! بمجرد أن يبدأ المدرب المسابقة ستظهر هنا فوراً بدون كود.'
                    : 'جاري الاتصال بسيرفر المعمل...'}
                </p>
              )}
            </div>

            <div className="flex flex-col items-center gap-4 pt-2">
              {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-32 h-32 sm:w-36 sm:h-36', true)}
              <button
                type="button"
                onClick={() => setShowAvatarPicker(true)}
                className="px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base sm:text-xl inline-flex items-center gap-2.5 cursor-pointer shadow-lg"
              >
                <Palette className="w-6 h-6" />
                <span>تجهيز شخصيتي وإكسسواراتها</span>
              </button>
            </div>

            {standalone && (
              <button
                type="button"
                onClick={() => {
                  window.location.href = `${window.location.origin}/?view=kiosk`;
                }}
                className="w-full py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-base sm:text-lg font-black text-slate-100 cursor-pointer"
              >
                العودة لشاشة المعمل
              </button>
            )}
          </div>
        )}

        {/* Quick Name Setup (Standalone guests without kiosk login) */}
        {roomState?.isActive && !hasConfirmedJoin && stage !== 'podium' && (
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-3xl bg-slate-950/90 border-2 border-amber-300/45 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5 text-center my-auto"
          >
            <div className="flex items-center justify-center gap-5">
              {renderAvatarCircle(avatar, hat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-24 h-24 sm:w-28 sm:h-28', true)}
              <div className="text-right">
                <h2 className="text-xl sm:text-3xl font-black text-white">{roomState.title || 'تحدي نجاح هوت'}</h2>
                <p className="text-sm sm:text-base text-indigo-200 font-bold">اختر اسمك وشخصيتك وإكسسوارك وادخل مباشرة</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-right">
              <input
                type="text"
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="اسمك في المسابقة..."
                autoComplete="off"
                className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 focus:border-amber-400 rounded-2xl px-4 py-3 text-base sm:text-lg font-bold text-slate-900 dark:text-white outline-none"
              />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                placeholder="كود الطالب (اختياري)"
                autoComplete="off"
                className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 focus:border-amber-400 rounded-2xl px-4 py-3 text-base sm:text-lg font-mono text-slate-900 dark:text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {NAGAHHOOT_FLAGSHIP_CHARACTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handlePickAvatar(c.emoji)}
                  className={`p-2 rounded-2xl flex flex-col items-center gap-1.5 cursor-pointer border-2 transition-all ${
                    avatar === c.emoji ? 'bg-amber-100 dark:bg-amber-400/25 border-amber-400 dark:border-amber-300 scale-105 shadow-xl' : 'bg-slate-50 dark:bg-slate-900/85 border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-white/50 hover:scale-105'
                  }`}
                  title={c.label}
                >
                  <NagahHootAvatar avatar={c.emoji} className="w-14 h-14 sm:w-16 sm:h-16" ringClassName="ring-2 ring-white/40 shadow-md" />
                  <span className="text-xs font-black text-slate-900 dark:text-white truncate max-w-full">{c.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {NAGAHHOOT_ACCESSORIES.map((acc) => (
                <button
                  key={acc.id || 'none'}
                  type="button"
                  onClick={() => handlePickHat(acc.emoji)}
                  className={`p-1.5 rounded-2xl flex flex-col items-center gap-1 cursor-pointer border-2 transition-all ${
                    hat === acc.emoji ? 'bg-amber-400 text-slate-950 border-amber-500 dark:border-white font-black scale-105' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <NagahHootAvatar avatar={avatar} hat={acc.emoji} className="w-10 h-10 sm:w-12 sm:h-12" ringClassName="ring-1 ring-white/30" />
                  <span className="text-[10px] font-black truncate max-w-full">{acc.label}</span>
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-800 active:border-b-0 active:translate-y-0.5 text-slate-950 font-black text-lg sm:text-xl flex items-center justify-center gap-2.5 shadow-xl cursor-pointer transition-all"
            >
              <Play className="w-6 h-6 fill-current" />
              <span>دخول المسابقة الآن</span>
            </button>
          </form>
        )}

        {/* Active Game — LOBBY (Full-screen distributed hero lobby) */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'lobby' && (
          <div className="w-full max-w-6xl flex flex-col lg:flex-row gap-4 sm:gap-6 items-stretch my-auto">
            <div className="flex-1 min-w-0 bg-white/95 dark:bg-slate-950/88 border-2 border-slate-200 dark:border-white/15 rounded-3xl p-5 sm:p-7 space-y-5 shadow-2xl text-center">
              <div className="flex items-center justify-center gap-5">
                {renderAvatarCircle(activeAvatar, activeHat, presetStudent?.realPhotoUrl, useRealPhoto, 'w-24 h-24 sm:w-28 sm:h-28', true)}
                <div className="text-right">
                  <p className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-300">✅ تم انضمامك للمسابقة — استعد للانطلاق</p>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white leading-tight">{roomState.title}</h2>
                  <p className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-200 mt-1">اختر وجه شخصيتك وألبسها سماعة أو نظارة أو تاجاً مباشراً!</p>
                </div>
              </div>

              {/* Big Kahoot-Style Character & Fitted Accessory Picker */}
              <div className="bg-slate-50 dark:bg-slate-900/80 border border-amber-300 dark:border-amber-400/30 rounded-2xl p-3.5 sm:p-4 space-y-3.5">
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {NAGAHHOOT_FLAGSHIP_CHARACTERS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handlePickAvatar(c.emoji)}
                      className={`p-2 rounded-2xl flex flex-col items-center gap-1.5 transition-all cursor-pointer border-2 ${
                        avatar === c.emoji && !useRealPhoto
                          ? 'bg-amber-100 dark:bg-amber-400/25 border-amber-400 dark:border-amber-300 scale-105 shadow-xl'
                          : 'bg-white dark:bg-slate-950/75 border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-white/50 hover:scale-105'
                      }`}
                      title={c.label}
                    >
                      <NagahHootAvatar avatar={c.emoji} className="w-14 h-14 sm:w-16 sm:h-16" ringClassName="ring-2 ring-white/40 shadow-md" />
                      <span className="text-xs font-black text-slate-900 dark:text-white truncate max-w-full">{c.label}</span>
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {NAGAHHOOT_ACCESSORIES.map((acc) => (
                      <button
                        key={acc.id || 'none'}
                        type="button"
                        onClick={() => handlePickHat(acc.emoji)}
                        className={`p-1.5 rounded-2xl flex flex-col items-center gap-1 cursor-pointer border-2 transition-all ${
                          hat === acc.emoji
                            ? 'bg-amber-400 text-slate-950 border-amber-500 dark:border-white font-black scale-105 shadow-lg'
                            : 'bg-white dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <NagahHootAvatar avatar={avatar} hat={acc.emoji} className="w-10 h-10 sm:w-12 sm:h-12" ringClassName="ring-1 ring-white/30" />
                        <span className="text-[10px] font-black truncate max-w-full">{acc.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker((v) => !v)}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm sm:text-base font-black inline-flex items-center gap-2 cursor-pointer"
                >
                  <Palette className="w-5 h-5" />
                  <span>تخصيص الإطار والصورة</span>
                </button>
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/85 border border-slate-200 dark:border-white/15 rounded-2xl px-3 py-1.5">
                  {['👏', '🔥', '🎉', '⭐', '💪'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => emitReaction(em)}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl hover:bg-slate-200 dark:hover:bg-white/15 active:scale-90 text-2xl cursor-pointer transition-transform"
                      title="إرسال تفاعل حي للمدرب والزملاء"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Side Panel: Joined Heroes */}
            <div className="w-full lg:w-80 shrink-0 bg-white dark:bg-slate-950/85 border-2 border-slate-200 dark:border-white/15 rounded-3xl p-4 sm:p-5 flex flex-col gap-3 shadow-lg">
              <div className="flex items-center justify-center gap-2 text-base sm:text-lg font-black text-amber-600 dark:text-amber-300 pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
                <Users className="w-5 h-5" />
                <span className="tabular-nums">أبطال الغرفة ({sortedPlayers.length})</span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 max-h-44 lg:max-h-96 overflow-y-auto">
                {sortedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`px-3 py-2 rounded-xl border flex items-center gap-2.5 ${
                      p.id === myPlayerRecord?.id
                        ? 'bg-indigo-100 dark:bg-indigo-600/50 border-indigo-500 dark:border-amber-300 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white'
                    }`}
                  >
                    {renderAvatarCircle(p.avatar, p.hat, p.realPhotoUrl, p.useRealPhoto, 'w-9 h-9 text-lg', p.id === myPlayerRecord?.id)}
                    <span className="text-sm sm:text-base font-black truncate">{p.nickname}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Game — GET READY */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'get_ready' && (
          <div className="text-center space-y-6 bg-white dark:bg-slate-950/85 rounded-3xl p-10 sm:p-14 border-2 border-amber-400/60 dark:border-amber-300/45 shadow-2xl max-w-3xl w-full my-auto">
            <img
              src="/assets/nagahhoot/mascot_emblem.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="w-32 h-32 mx-auto rounded-3xl object-cover animate-bounce shadow-2xl"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-black text-slate-900 dark:text-white">استعد للتحدي</h2>
            <p className="text-xl sm:text-2xl lg:text-3xl text-amber-600 dark:text-amber-300 font-bold">السؤال الأول ينطلق الآن...</p>
          </div>
        )}

        {/* Active Game — READ QUESTION / READ OPTIONS / QUESTION */}
        {roomState?.isActive &&
          hasConfirmedJoin &&
          (stage === 'read_question' || stage === 'read_options' || stage === 'question') &&
          currentQ && (() => {
            const isReadQ = stage === 'read_question';
            const isUnifiedPreview = isReadQ && Number(roomState?.phaseDurations?.readOptions ?? 0) <= 0;
            const isReadOpts = stage === 'read_options' || isUnifiedPreview;
            const isReadQOnly = isReadQ && !isUnifiedPreview;
            const isGo = stage === 'question';
            const hlIndices: number[] = Array.isArray(roomState?.highlightedWordIndices) ? roomState.highlightedWordIndices : [];
            const hlColor: string = roomState?.answerKeyColor || '#fde047';
            const activeLaser = laserPos || roomState?.laserPos || null;
            const words = String(currentQ.question || '').split(/\s+/).filter(Boolean);
            const qDir = getTextDirection(currentQ.question);
            const isNoSpeedQ =
              currentQ.useSpeed === false ||
              (currentQ.useSpeed === undefined && (roomState?.gameMode === 'accuracy' || roomState?.gameMode === 'mastery'));
            const isSpeedQ =
              currentQ.useSpeed === true ||
              (currentQ.useSpeed === undefined && roomState?.gameMode === 'speed');
            const myStreak = Number(myPlayerRecord?.streak || 0);
            const hasPicked = selectedOption !== null || hasSubmittedComplex;
            const companionMood: NagahHootAvatarMood =
              myStreak >= 3
                ? 'streak'
                : hasPicked
                ? 'happy'
                : isReadQOnly || isReadOpts
                ? 'thinking'
                : 'idle';
            const companionMessage =
              myStreak >= 3
                ? 'سلسلة نارية! 🔥'
                : hasPicked
                ? 'إجابتك جاهزة! 🔒'
                : isReadQOnly
                ? 'ركّز في السؤال 👀'
                : isReadOpts
                ? 'اقرأ الخيارات بهدوء ✨'
                : isGo && timerSeconds <= 5
                ? 'بسرعة يا بطل! ⏰'
                : myPlayerRecord?.lastAnswerCorrect
                ? 'عاش يا نجم! 🌟'
                : 'أنت تقدر! 💪';
            const activeCharMeta = resolveCharacterMeta(activeAvatar);
            const hideLiveScore = roomState?.showLiveScoresDuringQuestion === false;
            return (
              <div className="w-full flex-1 min-h-0 flex flex-col lg:flex-row gap-3 lg:gap-4 pb-2 items-stretch">
                {/* BIG Expressive Side Hero Mascot Companion (Desktop) */}
                <aside className="hidden lg:flex lg:w-52 xl:w-60 shrink-0 flex-col items-center justify-between gap-3 bg-white/95 dark:bg-slate-950/90 border-2 border-amber-400/45 rounded-3xl p-4 shadow-2xl">
                  <div className="flex flex-col items-center gap-3 w-full">
                    <div className="relative bg-indigo-600 dark:bg-amber-400 text-white dark:text-slate-950 text-xs xl:text-sm font-black px-3.5 py-2 rounded-2xl shadow-lg text-center w-full">
                      {companionMessage}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAvatarPicker(true)}
                      className="cursor-pointer transition-transform hover:scale-105 focus:outline-none"
                      title="تغيير الشخصية أو الإكسسوار"
                    >
                      {renderAvatarCircle(
                        activeAvatar,
                        activeHat,
                        presetStudent?.realPhotoUrl,
                        useRealPhoto,
                        'w-28 h-28 xl:w-32 xl:h-32',
                        true,
                        companionMood
                      )}
                    </button>
                    <div className="text-center space-y-0.5 w-full">
                      <div className="text-base xl:text-lg font-black text-slate-900 dark:text-white truncate">
                        {myPlayerRecord?.nickname || nickname || presetStudent?.realName || 'بطل النجاح'}
                      </div>
                      <div className="text-xs font-bold text-indigo-600 dark:text-amber-300">
                        {activeCharMeta.label}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 w-full tabular-nums">
                    <div className="bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl px-2 py-2 text-center">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">النقاط</div>
                      <div className="text-base xl:text-lg font-black font-mono text-amber-600 dark:text-amber-300">
                        {hideLiveScore ? '🔒' : myPlayerRecord?.score ?? 0}
                      </div>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl px-2 py-2 text-center">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">الترتيب</div>
                      <div className="text-base xl:text-lg font-black font-mono text-emerald-600 dark:text-emerald-300">
                        {hideLiveScore || !myRank ? '—' : `#${myRank}`}
                      </div>
                    </div>
                  </div>

                  {myStreak > 0 && (
                    <div className="w-full py-1.5 px-3 rounded-xl bg-orange-500/15 border border-orange-400/50 text-orange-700 dark:text-orange-200 text-xs font-black flex items-center justify-center gap-1.5 tabular-nums">
                      <Flame className="w-4 h-4 shrink-0" />
                      <span>سلسلة {myStreak}×</span>
                    </div>
                  )}

                  <div className="w-full pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="text-[11px] font-black text-center text-slate-500 dark:text-slate-400">شجّع نفسك وزملاءك</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['🔥', '👏', '⭐', '🎉'].map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => emitReaction(em)}
                          className="h-9 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-amber-400/30 active:scale-90 text-lg cursor-pointer transition-transform flex items-center justify-center"
                          title="إرسال تفاعل حي"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>

                {/* Main Question & Options Arena */}
                <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 sm:gap-3 lg:gap-3.5">
                  {/* Compact Proud Hero Strip (Mobile/Tablet) */}
                  <div className="flex lg:hidden items-center justify-between gap-2.5 bg-white/95 dark:bg-slate-950/90 border border-amber-400/40 rounded-2xl px-3 py-1.5 shrink-0 shadow">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setShowAvatarPicker(true)}
                        className="cursor-pointer shrink-0"
                        title="تغيير الشخصية"
                      >
                        {renderAvatarCircle(
                          activeAvatar,
                          activeHat,
                          presetStudent?.realPhotoUrl,
                          useRealPhoto,
                          'w-12 h-12',
                          true,
                          companionMood
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-indigo-700 dark:text-amber-300 truncate">{companionMessage}</div>
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate tabular-nums">
                          {activeCharMeta.label}
                          {!hideLiveScore ? ` · ${myPlayerRecord?.score ?? 0} نقطة` : ''}
                          {!hideLiveScore && myRank ? ` · #${myRank}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {['🔥', '👏'].map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => emitReaction(em)}
                          className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/10 active:scale-90 text-base cursor-pointer"
                          title="إرسال تفاعل حي"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                {(() => {
                  const maxDur = Math.max(1, Number(roomState?.currentMaxDurationSec || roomState?.defaultTimeLimit || 15));
                  const pct = Math.max(0, Math.min(100, Math.round((timerSeconds / maxDur) * 100)));
                  return (
                    <div className="bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-white/15 rounded-2xl overflow-hidden shrink-0 shadow-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-1.5 sm:px-4 sm:py-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <span className="text-sm sm:text-lg font-black text-indigo-800 dark:text-indigo-200 bg-indigo-100 dark:bg-indigo-600/35 border border-indigo-300 dark:border-indigo-400/50 px-3 py-0.5 rounded-xl tabular-nums">
                            {currentQIndex + 1}/{roomState.totalQuestions}
                          </span>
                          {roomState?.gameMode === 'millionaire' ? (() => {
                            const ladder: Array<{ stepNumber: number; prize: number; isSafeCheckpoint: boolean }> =
                              Array.isArray(roomState?.millionaireLadder) ? roomState.millionaireLadder : [];
                            const currRung = roomState?.currentMillionaireRung || ladder[currentQIndex];
                            return (
                              <span className="px-3 py-1 rounded-xl text-sm sm:text-base font-black border bg-gradient-to-l from-amber-500/20 to-indigo-500/20 border-amber-400/60 text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                                <span>🏆 من سيربح النجاح</span>
                                {currRung && (
                                  <span className="font-mono">
                                    · {Number(currRung.prize).toLocaleString()} {currRung.isSafeCheckpoint ? '🛡️ أمان' : ''}
                                  </span>
                                )}
                              </span>
                            );
                          })() : (
                          <span
                            className={`px-3 py-1 rounded-xl text-sm sm:text-base font-black border ${
                              isNoSpeedQ
                                ? 'bg-cyan-100 dark:bg-cyan-500/20 border-cyan-400/50 text-cyan-800 dark:text-cyan-200'
                                : isSpeedQ
                                ? 'bg-orange-100 dark:bg-orange-500/20 border-orange-400/50 text-orange-800 dark:text-orange-200'
                                : 'bg-indigo-100 dark:bg-indigo-500/20 border-indigo-400/50 text-indigo-800 dark:text-indigo-200'
                            }`}
                          >
                            {isNoSpeedQ ? '🎯 دقة' : isSpeedQ ? '⚡ سرعة' : '⚖️ متوازن'}
                          </span>
                          )}
                          {isReadQOnly && (
                            <span className="px-3 py-1 rounded-xl bg-sky-100 dark:bg-sky-500/20 border border-sky-400/50 text-sky-800 dark:text-sky-200 text-sm sm:text-base font-black">
                              اقرأ السؤال
                            </span>
                          )}
                          {isUnifiedPreview && (
                            <span className="px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-amber-200 text-sm sm:text-base font-black inline-flex items-center gap-1.5">
                              <Lock className="w-4 h-4" />
                              اقرأ السؤال والإجابات — تفتح الإجابة خلال {timerSeconds}ث
                            </span>
                          )}
                          {!isUnifiedPreview && isReadOpts && (
                            <span className="px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-amber-200 text-sm sm:text-base font-black inline-flex items-center gap-1.5">
                              <Lock className="w-4 h-4" />
                              اقرأ الخيارات
                            </span>
                          )}
                          {isGo && (
                            <span className="px-4 py-1 rounded-xl bg-emerald-500 text-slate-950 text-sm sm:text-base font-black">
                              جاوب الآن!
                            </span>
                          )}
                        </div>

                        <div
                          className={`flex items-center gap-1.5 px-3 py-1 sm:px-4 sm:py-1 rounded-xl border-2 font-mono text-lg sm:text-2xl lg:text-3xl font-black tabular-nums ${
                            isGo && timerSeconds <= 5
                              ? 'bg-rose-600 border-rose-200 text-white animate-pulse'
                              : isGo
                              ? 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-500/70 dark:border-emerald-400/70 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-50 dark:bg-slate-900 border-amber-400/70 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          <Clock className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                          <span>{timerSeconds}s</span>
                        </div>

                        {assistLevel === 'exam_strict' ? (
                          <span className="text-sm sm:text-base font-black text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                            <Lock className="w-5 h-5" />
                            <span>وضع اختبار</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpen = !showTranslation;
                              setShowTranslation(nextOpen);
                              const qKey = String(currentQ.id || currentQ.question || '').trim();
                              if (
                                nextOpen &&
                                qKey &&
                                !currentQ.questionAr &&
                                !autoExplainMap[qKey]?.translationAr &&
                                !autoExplainMap[qKey]?.loading
                              ) {
                                setAutoExplainMap((prev) => ({ ...prev, [qKey]: { ...prev[qKey], loading: true } }));
                                const ctrl = new AbortController();
                                const t = setTimeout(() => ctrl.abort(), 12000);
                                fetch('/api/exams/explain-question', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  signal: ctrl.signal,
                                  body: JSON.stringify({
                                    questionText: currentQ.question,
                                    options: Array.isArray(currentQ.options) ? currentQ.options : [],
                                    showAnswer: false
                                  })
                                })
                                  .then((r) => (r.ok ? r.json() : null))
                                  .then((d) => {
                                    setAutoExplainMap((prev) => ({
                                      ...prev,
                                      [qKey]: {
                                        translationAr: String(d?.translationAr || '').trim(),
                                        explanationAr: String(d?.explanationAr || '').trim(),
                                        loading: false
                                      }
                                    }));
                                  })
                                  .catch(() => {
                                    setAutoExplainMap((prev) => ({ ...prev, [qKey]: { ...prev[qKey], loading: false } }));
                                  })
                                  .finally(() => clearTimeout(t));
                              }
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-sm sm:text-base font-black flex items-center gap-2 cursor-pointer border ${
                              showTranslation
                                ? 'bg-emerald-600 border-emerald-500 text-white'
                                : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <Languages className="w-5 h-5" />
                            <span>{showTranslation ? 'إخفاء الترجمة' : 'ترجمة'}</span>
                          </button>
                        )}
                      </div>
                      <div className="h-3 w-full bg-slate-200 dark:bg-slate-900/90">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full transition-all duration-500 ${
                            isGo && timerSeconds <= 5
                              ? 'bg-rose-500'
                              : isGo
                              ? 'bg-emerald-400'
                              : 'bg-amber-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Millionaire Mode: Prize Ladder + Safe Checkpoints + 3 Lifelines */}
                {roomState?.gameMode === 'millionaire' && (() => {
                  const ladder: Array<{ stepNumber: number; prize: number; isSafeCheckpoint: boolean }> =
                    Array.isArray(roomState?.millionaireLadder) ? roomState.millionaireLadder : [];
                  const lifelinesUsed = (myPlayerRecord?.lifelinesUsed || {}) as {
                    fiftyFifty?: boolean;
                    audience?: boolean;
                    skip?: boolean;
                  };
                  const activeLifeline =
                    myPlayerRecord?.activeLifelineResult?.questionIndex === currentQIndex
                      ? myPlayerRecord.activeLifelineResult
                      : localLifelineRes?.questionIndex === currentQIndex
                      ? localLifelineRes
                      : null;
                  const alreadyAnsweredOrSkipped = selectedOption !== null || hasSubmittedComplex || Boolean(activeLifeline?.skipped);
                  const triggerLifeline = (lifeline: 'fiftyFifty' | 'audience' | 'skip') => {
                    if (!isGo || alreadyAnsweredOrSkipped || lifelinesUsed[lifeline]) return;
                    playerAudio.playClick();
                    sendEvent('nagahhoot:use_lifeline', {
                      lifeline,
                      questionIndex: currentQIndex,
                      playerId: myPlayerId,
                      traineeId: presetStudent?.traineeId,
                      traineeCode: effectiveCode || undefined
                    });
                  };
                  return (
                    <div className="bg-gradient-to-l from-indigo-950 via-slate-900 to-amber-950/90 border border-amber-400/50 rounded-2xl p-2.5 sm:p-3 space-y-2 shrink-0 text-white shadow-md">
                      {ladder.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                          <span className="text-[11px] font-black text-amber-300 shrink-0">
                            🛡️ الرصيد الآمن: {Number(myPlayerRecord?.safeScore || 0).toLocaleString()}
                          </span>
                          <span className="text-white/30">·</span>
                          {ladder.map((rung, rIdx) => {
                            const isCurr = rIdx === currentQIndex;
                            const isPassed = rIdx < currentQIndex;
                            return (
                              <span
                                key={rung.stepNumber}
                                className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-xs font-mono font-black whitespace-nowrap shrink-0 border ${
                                  isCurr
                                    ? 'bg-amber-400 text-slate-950 border-white shadow-xs'
                                    : isPassed
                                    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40'
                                    : rung.isSafeCheckpoint
                                    ? 'bg-indigo-500/35 text-amber-200 border-amber-400/60'
                                    : 'bg-white/10 text-slate-300 border-white/15'
                                }`}
                              >
                                {rung.isSafeCheckpoint ? '🛡️ ' : ''}{Number(rung.prize).toLocaleString()}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {isGo && (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-amber-200">
                            {activeLifeline?.skipped
                              ? '✓ تم تخطي هذا السؤال بأمان مع الحفاظ على رصيدك'
                              : 'وسائل المساعدة المتاحة:'}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={alreadyAnsweredOrSkipped || Boolean(lifelinesUsed.fiftyFifty)}
                              onClick={() => triggerLifeline('fiftyFifty')}
                              className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-black cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              50:50 حذف إجابتين
                            </button>
                            <button
                              type="button"
                              disabled={alreadyAnsweredOrSkipped || Boolean(lifelinesUsed.audience)}
                              onClick={() => triggerLifeline('audience')}
                              className="px-3 py-1 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-black cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              👥 رأي الجمهور
                            </button>
                            <button
                              type="button"
                              disabled={alreadyAnsweredOrSkipped || Boolean(lifelinesUsed.skip)}
                              onClick={() => triggerLifeline('skip')}
                              className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-black cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              ⏭️ تخطي السؤال
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Question Prompt — Big Crisp Typography + Day/Dark Mode */}
                <div className="relative overflow-hidden bg-white dark:bg-slate-950/95 border-2 border-indigo-300 dark:border-indigo-400/45 rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 text-center space-y-2 sm:space-y-3 shadow-xl flex flex-col items-center justify-center shrink-0">
                  {activeLaser && (
                    <span
                      style={{ left: `${activeLaser.x}%`, top: `${activeLaser.y}%` }}
                      className="pointer-events-none absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_24px_8px_rgba(244,63,94,0.95)] ring-2 ring-white z-20 transition-all duration-75"
                    />
                  )}
                  <h2
                    className={`block w-full text-center font-black leading-snug text-slate-900 dark:text-white ${getQuestionSizeClass(currentQ.question)}`}
                    dir={qDir}
                  >
                    {hlIndices.length === 0 ? (
                      currentQ.question
                    ) : (
                      words.map((word, wIdx) => {
                        const isHl = hlIndices.includes(wIdx);
                        return (
                          <React.Fragment key={wIdx}>
                            {wIdx > 0 ? ' ' : ''}
                            <span
                              style={
                                isHl
                                  ? {
                                      color: hlColor,
                                      textDecorationColor: hlColor
                                    }
                                  : undefined
                              }
                              className={`inline transition-colors ${isHl ? 'underline decoration-4 underline-offset-8' : ''}`}
                            >
                              {word}
                            </span>
                          </React.Fragment>
                        );
                      })
                    )}
                  </h2>
                  {showTranslation && assistLevel !== 'exam_strict' && (() => {
                    const qKey = String(currentQ.id || currentQ.question || '').trim();
                    const dyn = autoExplainMap[qKey];
                    const trAr = currentQ.questionAr || dyn?.translationAr || '';
                    const expAr = currentQ.explanationAr || currentQ.explanation || dyn?.explanationAr || '';
                    return (
                      <div className="w-full pt-3 mt-2 border-t border-slate-200 dark:border-white/15 text-lg sm:text-2xl font-bold text-emerald-700 dark:text-emerald-200 space-y-1.5">
                        {dyn?.loading && !trAr && (
                          <div className="text-sm sm:text-base text-indigo-600 dark:text-indigo-200 animate-pulse">جاري ترجمة وتوضيح السؤال...</div>
                        )}
                        {trAr && trAr !== currentQ.question && <div dir="rtl">{trAr}</div>}
                        {currentQ.questionEn && currentQ.questionEn !== currentQ.question && <div dir="ltr">{currentQ.questionEn}</div>}
                        {expAr && <div className="text-base sm:text-xl text-amber-700 dark:text-amber-200" dir="rtl">{expAr}</div>}
                        {!dyn?.loading && !trAr && !expAr && (
                          <div className="text-sm sm:text-base text-slate-500 dark:text-slate-300" dir="rtl">تعذّر جلب الترجمة التلقائية حالياً — أعد الضغط على زر «ترجمة» للمحاولة مجدداً.</div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {isReadQOnly ? (
                  <div className="flex-1 flex items-center justify-center bg-sky-50 dark:bg-sky-950/65 border-2 border-sky-300 dark:border-sky-400/40 rounded-3xl p-6 text-center text-lg sm:text-2xl font-black text-sky-900 dark:text-sky-100">
                    ركز في قراءة السؤال أولاً — ستظهر منطقة الإجابة بعد لحظات...
                  </div>
                ) : currentQ.type === 'fill_blank' || currentQ.type === 'short_answer' ? (
                  hasSubmittedComplex || selectedOption !== null ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950/90 border-2 border-slate-300 dark:border-slate-700 rounded-3xl p-6 text-center space-y-3">
                      <Lock className="w-10 h-10 text-slate-600 dark:text-slate-300 mx-auto" />
                      <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">تم حفظ إجابتك بسرية</div>
                      <button
                        type="button"
                        onClick={() => { setHasSubmittedComplex(false); setSelectedOption(null); }}
                        className="px-5 py-2.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        تغيير الإجابة
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-center bg-white dark:bg-slate-950/90 border-2 border-slate-200 dark:border-white/20 rounded-3xl p-5 sm:p-7 space-y-4">
                      <input
                        type="text"
                        disabled={isReadOpts}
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
                        className="w-full bg-slate-50 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 focus:border-emerald-400 rounded-2xl px-5 py-4 text-xl sm:text-2xl font-black text-slate-900 dark:text-white text-center outline-none disabled:opacity-60"
                      />
                      <button
                        type="button"
                        disabled={isReadOpts || !textAnswerInput.trim()}
                        onClick={() => handleSubmitComplexAnswer({ textAnswer: textAnswerInput.trim() })}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-lg sm:text-xl cursor-pointer disabled:opacity-50 shadow-xl"
                      >
                        إرسال الإجابة
                      </button>
                    </div>
                  )
                ) : currentQ.type === 'matching' && Array.isArray(currentQ.leftItems) && Array.isArray(currentQ.rightPool) ? (
                  hasSubmittedComplex || selectedOption !== null ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950/90 border-2 border-slate-300 dark:border-slate-700 rounded-3xl p-6 text-center space-y-3">
                      <Lock className="w-10 h-10 text-slate-600 dark:text-slate-300 mx-auto" />
                      <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">تم حفظ التوصيل بسرية</div>
                      <button
                        type="button"
                        onClick={() => { setHasSubmittedComplex(false); setSelectedOption(null); }}
                        className="px-5 py-2.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        تغيير الإجابة
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 bg-white dark:bg-slate-950/90 border-2 border-slate-200 dark:border-white/20 rounded-3xl p-4 sm:p-6 space-y-3 text-right overflow-y-auto">
                      {currentQ.leftItems.map((leftText: string) => (
                        <div key={leftText} className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5">
                          <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white" dir={getTextDirection(leftText)}>{leftText}</div>
                          <select
                            disabled={isReadOpts}
                            value={matchingSelection[leftText] || ''}
                            onChange={(e) => setMatchingSelection((prev) => ({ ...prev, [leftText]: e.target.value }))}
                            className="w-full bg-white dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-base sm:text-lg font-black text-slate-900 dark:text-amber-200 outline-none disabled:opacity-60"
                          >
                            <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">اختر المطابق...</option>
                            {currentQ.rightPool.map((optRight: string) => (
                              <option key={optRight} value={optRight} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{optRight}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                      <button
                        type="button"
                        disabled={isReadOpts}
                        onClick={() => handleSubmitComplexAnswer({ pairs: matchingSelection })}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-lg cursor-pointer disabled:opacity-50"
                      >
                        إرسال التوصيل
                      </button>
                    </div>
                  )
                ) : currentQ.type === 'word_bank' && Array.isArray(currentQ.wordBankPool) && currentQ.wordBankPool.length > 0 ? (
                  hasSubmittedComplex || selectedOption !== null ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950/90 border-2 border-slate-300 dark:border-slate-700 rounded-3xl p-6 text-center space-y-3">
                      <Lock className="w-10 h-10 text-slate-600 dark:text-slate-300 mx-auto" />
                      <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">تم حفظ إجابتك من بنك الكلمات بسرية</div>
                      <button
                        type="button"
                        onClick={() => { setHasSubmittedComplex(false); setSelectedOption(null); }}
                        className="px-5 py-2.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        تغيير الإجابة
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between bg-white dark:bg-slate-950/90 border-2 border-teal-400/50 dark:border-teal-400/40 rounded-3xl p-5 sm:p-6 space-y-4 text-right">
                      <div className="text-sm sm:text-base font-black text-teal-800 dark:text-teal-200 text-center">
                        اسحب الكلمة إلى الفراغ أو اضغط عليها لتعبئة الفراغ التالي (اضغط على الفراغ لإزالتها)
                      </div>
                      {/* Drop / Tap Slots */}
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {wordBankSlots.map((slotVal, sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            disabled={isReadOpts}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              const dropped = e.dataTransfer.getData('text/plain');
                              if (!dropped || isReadOpts) return;
                              setWordBankSlots((prev) => prev.map((v, idx) => (idx === sIdx ? dropped : v)));
                            }}
                            onClick={() => {
                              if (isReadOpts || !slotVal) return;
                              setWordBankSlots((prev) => prev.map((v, idx) => (idx === sIdx ? '' : v)));
                            }}
                            className={`min-w-[130px] px-5 py-3 rounded-2xl border-2 border-dashed text-base sm:text-lg font-black transition-all cursor-pointer ${
                              slotVal
                                ? 'bg-teal-600/90 border-teal-400 text-white'
                                : 'bg-slate-100 dark:bg-slate-900/90 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {slotVal ? `${sIdx + 1}. ${slotVal} ✕` : `فراغ ${sIdx + 1}`}
                          </button>
                        ))}
                      </div>
                      {/* Word Bank Pool */}
                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        {currentQ.wordBankPool.map((word: string, wIdx: number) => {
                          const alreadyUsed = wordBankSlots.includes(word);
                          return (
                            <button
                              key={`${word}-${wIdx}`}
                              type="button"
                              draggable={!isReadOpts && !alreadyUsed}
                              disabled={isReadOpts || alreadyUsed}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', word);
                              }}
                              onClick={() => {
                                if (isReadOpts || alreadyUsed) return;
                                setWordBankSlots((prev) => {
                                  const emptyIdx = prev.findIndex((s) => !s);
                                  if (emptyIdx === -1) return prev;
                                  const next = [...prev];
                                  next[emptyIdx] = word;
                                  return next;
                                });
                              }}
                              className={`px-5 py-2.5 rounded-2xl border-2 text-base sm:text-lg font-black transition-all ${
                                alreadyUsed
                                  ? 'bg-slate-200 dark:bg-slate-900/40 border-slate-300 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-default'
                                  : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400 text-white cursor-grab active:scale-95'
                              }`}
                              dir={getTextDirection(word)}
                            >
                              {word}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={isReadOpts || wordBankSlots.some((s) => !s)}
                        onClick={() => handleSubmitComplexAnswer({ wordBank: wordBankSlots })}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-lg cursor-pointer disabled:opacity-50"
                      >
                        إرسال إجابة بنك الكلمات
                      </button>
                    </div>
                  )
                ) : (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && orderingItems.length > 0 ? (
                  hasSubmittedComplex || selectedOption !== null ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950/90 border-2 border-slate-300 dark:border-slate-700 rounded-3xl p-6 text-center space-y-3">
                      <Lock className="w-10 h-10 text-slate-600 dark:text-slate-300 mx-auto" />
                      <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                        {currentQ.type === 'puzzle' ? 'تم حفظ حل اللغز بسرية' : 'تم حفظ الترتيب بسرية'}
                      </div>
                      <button
                        type="button"
                        onClick={() => { setHasSubmittedComplex(false); setSelectedOption(null); }}
                        className="px-5 py-2.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        تغيير الإجابة
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 bg-white dark:bg-slate-950/90 border-2 border-slate-200 dark:border-white/20 rounded-3xl p-4 sm:p-6 space-y-2.5 text-right overflow-y-auto">
                      {orderingItems.map((itemText, oIdx) => (
                        <div key={`${itemText}-${oIdx}`} className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white text-base font-black flex items-center justify-center shrink-0 tabular-nums">{oIdx + 1}</span>
                            <span className="text-base sm:text-xl font-black text-slate-900 dark:text-white break-words" dir={getTextDirection(itemText)}>{itemText}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isReadOpts || oIdx === 0}
                              onClick={() => moveOrderingItem(oIdx, -1)}
                              className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-lg cursor-pointer disabled:opacity-40"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={isReadOpts || oIdx === orderingItems.length - 1}
                              onClick={() => moveOrderingItem(oIdx, 1)}
                              className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black text-lg cursor-pointer disabled:opacity-40"
                            >
                              ↓
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        disabled={isReadOpts}
                        onClick={() => handleSubmitComplexAnswer({ order: orderingItems })}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-lg cursor-pointer disabled:opacity-50"
                      >
                        {currentQ.type === 'puzzle' ? 'إرسال حل اللغز' : 'إرسال الترتيب'}
                      </button>
                    </div>
                  )
                ) : (
                  <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                    <div className="min-h-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 content-stretch">
                    {(currentQ.options || []).map((opt: string, idx: number) => {
                      const st = OPTION_STYLES[idx % 4];
                      const activeLifeline =
                        myPlayerRecord?.activeLifelineResult?.questionIndex === currentQIndex
                          ? myPlayerRecord.activeLifelineResult
                          : localLifelineRes?.questionIndex === currentQIndex
                          ? localLifelineRes
                          : null;
                      const isHiddenBy5050 = Array.isArray(activeLifeline?.hiddenOptions) && activeLifeline!.hiddenOptions!.includes(idx);
                      const isSkippedQ = Boolean(activeLifeline?.skipped);
                      const audiencePct = Array.isArray(activeLifeline?.audienceVotes) ? activeLifeline!.audienceVotes![idx] : undefined;
                      const lockedByPhase = isReadOpts || isHiddenBy5050 || isSkippedQ;
                      const isPicked = isGo && selectedOption === idx;
                      const optDir = getTextDirection(opt);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={lockedByPhase}
                          onClick={() => handleAnswer(idx)}
                          className={`relative ${st.bg} text-white ${
                            isHiddenBy5050
                              ? 'opacity-20 grayscale line-through'
                              : lockedByPhase
                              ? 'opacity-70 grayscale-[20%]'
                              : 'hover:brightness-105 active:scale-[0.98]'
                          } shadow-lg p-3 sm:p-4 rounded-2xl border-b-[4px] border-black/30 flex items-center gap-3 transition-all duration-100 cursor-pointer disabled:cursor-default min-h-[56px] sm:min-h-[68px] lg:min-h-[78px] h-full overflow-hidden`}
                        >
                          <span className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl sm:rounded-2xl bg-black/25 flex items-center justify-center text-xl sm:text-2xl lg:text-3xl font-black shrink-0">
                            {isReadOpts ? <Lock className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 opacity-85" /> : st.shape}
                          </span>
                          <div className={`flex-1 min-w-0 ${optDir === 'ltr' ? 'text-left' : 'text-right'}`}>
                            <div className={`${getOptionSizeClass(opt)} font-black break-words leading-snug text-white`} dir={optDir}>
                              {opt}
                            </div>
                            {typeof audiencePct === 'number' && !isHiddenBy5050 && (
                              <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black/35 text-[11px] font-mono font-black text-amber-200">
                                <span>👥 الجمهور: {audiencePct}%</span>
                              </div>
                            )}
                            {showTranslation &&
                              assistLevel !== 'exam_strict' &&
                              currentQ.optionsAr?.[idx] &&
                              currentQ.optionsAr[idx] !== opt && (
                                <div className="text-xs sm:text-sm lg:text-base font-bold opacity-95 leading-snug mt-1 text-white" dir="rtl">{currentQ.optionsAr[idx]}</div>
                              )}
                          </div>
                          {isPicked && (
                            <span
                              aria-label="اختيارك"
                              className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-white/80 pointer-events-none"
                            />
                          )}
                        </button>
                      );
                    })}
                    </div>
                  </div>
                )}

                {isReadOpts && (
                  <div className="text-center text-sm sm:text-lg font-black text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-slate-950/90 border border-amber-400/50 rounded-2xl py-2.5 shrink-0">
                    راجع الاختيارات بهدوء — الأزرار ستُفتح مع إشارة البدء!
                  </div>
                )}

                {isGo && selectedOption !== null && (
                  <div className="flex items-center justify-center gap-2.5 flex-wrap py-1 shrink-0">
                    {lastAckKey === `${roomState?.roomId || ''}:${currentQIndex}` && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                        تم تسجيل اختيارك بهدوء
                      </span>
                    )}
                    <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                      يمكنك تغيير اختيارك قبل انتهاء الوقت
                    </span>
                  </div>
                )}
                </div>
              </div>
            );
          })()}

        {/* Active Game — REVEAL ANSWER */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'reveal_answer' && currentQ && (
          <div className="w-full max-w-6xl text-center space-y-5 my-auto">
            {myPlayerRecord?.lastAnswerCorrect ? (
              <div className="bg-emerald-600/95 border-b-[6px] border-emerald-900 rounded-3xl p-6 sm:p-8 space-y-3 shadow-2xl flex flex-col items-center">
                {renderAvatarCircle(
                  activeAvatar,
                  activeHat,
                  presetStudent?.realPhotoUrl,
                  useRealPhoto,
                  'w-28 h-28 sm:w-32 sm:h-32',
                  true,
                  (myPlayerRecord?.streak || 0) >= 3 ? 'streak' : 'happy'
                )}
                <CheckCircle2 className="w-10 h-10 text-white" />
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black">أحسنت — إجابة صحيحة! 🎉</h2>
                <div className="text-3xl sm:text-4xl font-black font-mono text-amber-200 tabular-nums">
                  +{myPlayerRecord.lastEarnedPoints || 0} نقطة
                </div>
                {myRank && <div className="text-base sm:text-xl font-bold text-emerald-100 tabular-nums">ترتيبك الآن: المركز #{myRank}</div>}
              </div>
            ) : myPlayerRecord?.lastAnswerPartial ? (
              <div className="bg-amber-600/95 border-b-[6px] border-amber-900 rounded-3xl p-6 sm:p-8 space-y-3 shadow-2xl flex flex-col items-center">
                {renderAvatarCircle(
                  activeAvatar,
                  activeHat,
                  presetStudent?.realPhotoUrl,
                  useRealPhoto,
                  'w-24 h-24 sm:w-28 sm:h-28',
                  true,
                  'happy'
                )}
                <Sparkles className="w-10 h-10 text-white" />
                <h2 className="text-3xl sm:text-4xl font-black">إجابة قريبة جداً — أحسنت المحاولة! ⭐</h2>
                <div className="text-3xl font-black font-mono text-amber-100 tabular-nums">
                  +{myPlayerRecord.lastEarnedPoints || 0} نقطة (تطابق جزئي)
                </div>
                {myRank && <div className="text-base sm:text-xl font-bold text-amber-50 tabular-nums">ترتيبك الآن: المركز #{myRank}</div>}
              </div>
            ) : (
              <div className="bg-rose-700/95 border-b-[6px] border-rose-950 rounded-3xl p-6 sm:p-8 space-y-3 shadow-2xl flex flex-col items-center">
                {renderAvatarCircle(
                  activeAvatar,
                  activeHat,
                  presetStudent?.realPhotoUrl,
                  useRealPhoto,
                  'w-24 h-24 sm:w-28 sm:h-28',
                  true,
                  'oops'
                )}
                <XCircle className="w-10 h-10 text-white" />
                <h2 className="text-3xl sm:text-4xl font-black">
                  {selectedOption === null && !hasSubmittedComplex ? 'انتهى الوقت ⏰' : 'حظ أوفر في السؤال القادم 💪'}
                </h2>
                <div className="bg-black/30 rounded-2xl px-5 py-3.5 text-lg sm:text-2xl font-black text-white w-full">
                  الإجابة الصحيحة:{' '}
                  <span className="text-amber-300" dir={getTextDirection(currentQ.options?.[currentQ.correctIndex])}>
                    {currentQ.type === 'fill_blank' || currentQ.type === 'short_answer'
                      ? (currentQ.acceptedAnswers?.[0] || currentQ.options?.[currentQ.correctIndex] || currentQ.options?.[0] || '')
                      : currentQ.type === 'word_bank' && Array.isArray(currentQ.wordBankAnswers)
                      ? currentQ.wordBankAnswers.join(' ← ')
                      : currentQ.type === 'matching' && Array.isArray(currentQ.pairs)
                      ? currentQ.pairs.map((p: any) => `${p.left} ← ${p.right}`).join(' | ')
                      : (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && Array.isArray(currentQ.orderItems)
                      ? currentQ.orderItems.join(' ← ')
                      : currentQ.type === 'poll'
                      ? 'تم تسجيل رأيك بنجاح في الاستطلاع'
                      : currentQ.options?.[currentQ.correctIndex]}
                  </span>
                </div>
              </div>
            )}

            {/* Full Question + All Options with Exact Texts & Winning Highlight */}
            <div className="bg-white dark:bg-slate-950/92 border-2 border-slate-200 dark:border-white/15 rounded-3xl p-6 sm:p-8 space-y-4 text-right shadow-xl">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white text-center leading-snug" dir={getTextDirection(currentQ.question)}>
                {currentQ.question}
              </div>
              {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-300 text-center" dir="rtl">{currentQ.questionAr}</div>
              )}
              {Array.isArray(currentQ.options) && currentQ.options.length > 0 && currentQ.type !== 'fill_blank' && currentQ.type !== 'short_answer' && currentQ.type !== 'word_bank' && currentQ.type !== 'matching' && currentQ.type !== 'ordering' && currentQ.type !== 'puzzle' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {currentQ.options.map((optText: string, idx: number) => {
                    const st = OPTION_STYLES[idx % 4];
                    const isCorrect = idx === currentQ.correctIndex;
                    const isMyPick = selectedOption === idx;
                    const optDir = getTextDirection(optText);
                    return (
                      <div
                        key={idx}
                        className={`p-5 sm:p-6 rounded-2xl border-2 flex items-center gap-4 transition-all ${
                          isCorrect
                            ? 'bg-emerald-600 dark:bg-emerald-600/90 border-amber-300 text-white shadow-lg ring-2 ring-amber-300/60'
                            : isMyPick
                            ? 'bg-rose-100 dark:bg-rose-900/75 border-rose-400 text-rose-900 dark:text-rose-100'
                            : 'bg-slate-100 dark:bg-slate-900/75 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 opacity-80'
                        }`}
                      >
                        <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-black/15 dark:bg-black/25 flex items-center justify-center text-2xl sm:text-3xl font-black shrink-0">
                          {isCorrect ? '✓' : st.shape}
                        </span>
                        <div className={`flex-1 min-w-0 ${optDir === 'ltr' ? 'text-left' : 'text-right'}`}>
                          <div className="text-lg sm:text-2xl lg:text-3xl font-black break-words leading-snug" dir={optDir}>{optText}</div>
                          {currentQ.optionsAr?.[idx] && currentQ.optionsAr[idx] !== optText && (
                            <div className="text-base font-bold opacity-90 mt-1" dir="rtl">{currentQ.optionsAr[idx]}</div>
                          )}
                        </div>
                        {isMyPick && (
                          <span className="text-sm font-black px-3 py-1 rounded-xl bg-black/15 dark:bg-black/35 shrink-0">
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
              <div className="bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/45 rounded-2xl px-6 py-4 text-base sm:text-lg font-bold text-amber-950 dark:text-amber-100 text-right leading-relaxed">
                <span className="text-amber-700 dark:text-amber-300 font-black">💡 التوضيح: </span>
                {currentQ.explanationAr || currentQ.explanation}
              </div>
            )}
          </div>
        )}

        {/* Active Game — LEADERBOARD */}
        {roomState?.isActive && hasConfirmedJoin && stage === 'leaderboard' && (
          <div className="w-full max-w-5xl max-h-full overflow-y-auto space-y-5 bg-white/95 dark:bg-slate-950/90 border-2 border-slate-200 dark:border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl my-auto text-slate-900 dark:text-white">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-center flex items-center justify-center gap-3.5">
              <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-amber-500 dark:text-amber-400" />
              <span>لوحة الأبطال</span>
            </h2>
            <div className="space-y-3">
              {sortedPlayers.slice(0, 8).map((p, idx) => (
                <div
                  key={p.id}
                  className={`px-5 py-4 rounded-2xl border-2 flex items-center justify-between gap-4 ${
                    p.id === myPlayerRecord?.id
                      ? 'bg-indigo-100 dark:bg-indigo-600/60 border-indigo-500 dark:border-amber-300 ring-2 ring-indigo-300 dark:ring-amber-300'
                      : 'bg-slate-50 dark:bg-slate-900/85 border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`w-12 h-12 rounded-xl font-black text-lg flex items-center justify-center shrink-0 tabular-nums ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    {renderAvatarCircle(p.avatar, p.hat, p.realPhotoUrl, p.useRealPhoto, 'w-14 h-14 text-2xl', p.id === myPlayerRecord?.id)}
                    <div className="min-w-0">
                      <div className="font-black text-xl sm:text-2xl truncate">{p.nickname}</div>
                      <div className="flex items-center gap-2.5 text-sm font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        {typeof p.accuracyPct === 'number' && p.answeredCount > 0 && (
                          <span className="text-emerald-700 dark:text-emerald-300">دقة {p.accuracyPct}%</span>
                        )}
                        {typeof p.rankDelta === 'number' && p.rankDelta !== 0 && (
                          <span className={p.rankDelta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                            {p.rankDelta > 0 ? `▲+${p.rankDelta}` : `▼${Math.abs(p.rankDelta)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono font-black text-amber-600 dark:text-amber-300 text-2xl sm:text-3xl tabular-nums">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Game — PODIUM */}
        {isPodium && (
          <div className="w-full max-w-4xl max-h-full overflow-y-auto text-center space-y-4 bg-white/95 dark:bg-slate-950/85 backdrop-blur-md border-2 border-amber-300 dark:border-amber-300/45 rounded-3xl p-5 sm:p-8 shadow-2xl my-auto text-slate-900 dark:text-white">
            <div className="space-y-1.5">
              <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-300 flex items-center justify-center gap-1.5 flex-wrap">
                <Sparkles className="w-4 h-4" />
                <span>
                  {roomState?.endedEarly
                    ? `تم إنهاء المسابقة وإعلان النتيجة (${roomState?.questionsPlayed || roomState?.totalQuestions}/${roomState?.totalQuestions})`
                    : 'انتهت المسابقة — النتيجة النهائية'}
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">منصة تتويج الأبطال 🏆</h2>
              {myRank && (
                <div className="flex items-center justify-center gap-3 flex-wrap text-sm sm:text-base font-black">
                  <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">
                    المركز #{myRank} · {myPlayerRecord?.score || 0} نقطة
                  </span>
                  {typeof myPlayerRecord?.accuracyPct === 'number' && (
                    <span className="text-sky-700 dark:text-sky-300 tabular-nums">
                      دقة {myPlayerRecord.accuracyPct}%
                    </span>
                  )}
                  <span className="text-amber-700 dark:text-amber-300 tabular-nums">
                    ★ {myPlayerRecord?.starsEarned ?? 0}/{roomState?.maxStarsPerMatch ?? 10}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-end justify-center gap-4 sm:gap-6 pt-3 max-w-2xl mx-auto">
              {sortedPlayers[1] && (
                <div className="flex-1 flex flex-col items-center gap-1.5">
                  {renderAvatarCircle(sortedPlayers[1].avatar, sortedPlayers[1].hat, sortedPlayers[1].realPhotoUrl, sortedPlayers[1].useRealPhoto, 'w-20 h-20 sm:w-24 sm:h-24')}
                  <span className="text-sm sm:text-base font-black truncate max-w-full">{sortedPlayers[1].nickname}</span>
                  <span className="text-sm font-mono font-bold text-slate-700 dark:text-amber-300 tabular-nums">{sortedPlayers[1].score}</span>
                  <div className="w-full h-24 sm:h-28 rounded-t-2xl bg-gradient-to-b from-slate-200 to-slate-400 dark:from-slate-600 dark:to-slate-700 text-slate-900 dark:text-white border-2 border-slate-300 dark:border-slate-200/70 flex items-center justify-center text-2xl sm:text-3xl font-black shadow-lg">
                    2
                  </div>
                </div>
              )}
              {sortedPlayers[0] && (
                <div className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="text-4xl leading-none animate-bounce">👑</div>
                  {renderAvatarCircle(sortedPlayers[0].avatar, sortedPlayers[0].hat, sortedPlayers[0].realPhotoUrl, sortedPlayers[0].useRealPhoto, 'w-24 h-24 sm:w-28 sm:h-28', true)}
                  <span className="text-base sm:text-xl font-black truncate max-w-full">{sortedPlayers[0].nickname}</span>
                  <span className="text-base sm:text-lg font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums">{sortedPlayers[0].score}</span>
                  <div className="w-full h-32 sm:h-40 rounded-t-2xl bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 border-2 border-amber-100 flex items-center justify-center text-4xl font-black shadow-2xl">
                    1
                  </div>
                </div>
              )}
              {sortedPlayers[2] && (
                <div className="flex-1 flex flex-col items-center gap-1.5">
                  {renderAvatarCircle(sortedPlayers[2].avatar, sortedPlayers[2].hat, sortedPlayers[2].realPhotoUrl, sortedPlayers[2].useRealPhoto, 'w-20 h-20 sm:w-24 sm:h-24')}
                  <span className="text-sm sm:text-base font-black truncate max-w-full">{sortedPlayers[2].nickname}</span>
                  <span className="text-sm font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">{sortedPlayers[2].score}</span>
                  <div className="w-full h-20 sm:h-24 rounded-t-2xl bg-gradient-to-b from-amber-200 to-amber-400 dark:from-amber-800 dark:to-amber-900 text-amber-950 dark:text-white border-2 border-amber-400 dark:border-amber-400/70 flex items-center justify-center text-2xl font-black shadow-lg">
                    3
                  </div>
                </div>
              )}
            </div>

            {/* Special Awards Row */}
            {Array.isArray(roomState?.specialAwards) && roomState.specialAwards.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-right">
                {roomState.specialAwards.slice(0, 3).map((aw: any) => (
                  <div
                    key={aw.key}
                    className="bg-slate-50 dark:bg-slate-900/85 border border-amber-300 dark:border-amber-400/30 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5"
                  >
                    <span className="text-2xl shrink-0">{aw.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-700 dark:text-amber-300 truncate">{aw.title}</div>
                      <div className="text-sm font-black text-slate-900 dark:text-white truncate">{aw.nickname}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">{aw.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Full Standings for Rank #4+ so every student sees their rank & stars */}
            {sortedPlayers.length > 3 && (
              <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl p-3 text-right max-h-44 overflow-y-auto space-y-1.5">
                {sortedPlayers.slice(3).map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm ${
                      p.id === myPlayerRecord?.id
                        ? 'bg-indigo-100 dark:bg-indigo-600/60 border border-indigo-400 dark:border-amber-300 text-indigo-950 dark:text-white font-black'
                        : 'bg-white dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 font-bold border border-slate-200/70 dark:border-transparent'
                    }`}
                  >
                    <span className="truncate tabular-nums">
                      #{idx + 4} · {p.avatar} {p.nickname}
                    </span>
                    <span className="flex items-center gap-2 shrink-0 font-mono text-xs sm:text-sm tabular-nums">
                      {typeof p.accuracyPct === 'number' && <span className="text-emerald-700 dark:text-emerald-300">{p.accuracyPct}%</span>}
                      <span className="text-amber-700 dark:text-amber-300">{p.score}ن</span>
                      {typeof p.starsEarned === 'number' && <span className="text-amber-600 dark:text-amber-200">★{p.starsEarned}</span>}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {myPlayerRecord && (() => {
              const totalQ = Math.max(1, roomState?.questionsPlayed || roomState?.totalQuestions || 1);
              const acc =
                typeof myPlayerRecord.accuracyPct === 'number'
                  ? myPlayerRecord.accuracyPct
                  : Math.min(100, Math.round(((myPlayerRecord.correctCount || 0) / totalQ) * 100));
              const topics: string[] = Array.isArray(myPlayerRecord.missedTopics) ? myPlayerRecord.missedTopics : [];
              const missedQs: Array<{ questionText: string }> = Array.isArray(myPlayerRecord.missedQuestions)
                ? myPlayerRecord.missedQuestions
                : [];
              const avgSec = myPlayerRecord.avgResponseMs ? (myPlayerRecord.avgResponseMs / 1000).toFixed(1) : null;
              let tipText = `دقتك في هذه الجولة ${acc}% (${myPlayerRecord.correctCount || 0}/${totalQ}) — واصل التقدم!`;
              if ((myPlayerRecord.answeredCount || 0) === 0) {
                tipText = 'لم تُسجّل إجاباتك في هذه الجولة — تأكد من اختيار الإجابة قبل انتهاء الوقت.';
              } else if (topics.length > 0) {
                tipText = `توصية مراجعة: ركّز على موضوع (${topics.slice(0, 2).join('، ')}) لرفع دقتك من ${acc}% إلى 100%.`;
              } else if (missedQs.length > 0) {
                const sample = String(missedQs[0].questionText || '').trim();
                tipText = `راجع السؤال الذي أخطأت فيه: «${sample.length > 55 ? `${sample.slice(0, 55)}...` : sample}» وجرّب جولة حارس الإتقان.`;
              } else if (acc >= 90 && avgSec && Number(avgSec) > 10) {
                tipText = `إتقان ممتاز (${acc}%) — تدرّب على تسريع الحل (متوسط ${avgSec}ث للسؤال).`;
              } else if (acc >= 90) {
                tipText = `أداء متقن (${acc}% · ${myPlayerRecord.correctCount || 0}/${totalQ}) — أحسنت يا بطل!`;
              }
              return (
                <div className="bg-sky-50 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-400/40 rounded-2xl p-3.5 text-right space-y-1">
                  <div className="text-xs sm:text-sm font-black text-sky-800 dark:text-sky-200">توصيتك التعليمية من هذه الجولة</div>
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed" dir="auto">
                    {tipText}
                  </p>
                </div>
              );
            })()}

            {roomState?.gameMode === 'teams' && Array.isArray(roomState?.teamStandings) && roomState.teamStandings.length > 0 && (
              <div className="bg-slate-50 dark:bg-slate-900/80 border border-amber-300 dark:border-amber-400/30 rounded-2xl p-3.5 text-right space-y-1.5">
                <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-300">ترتيب الفرق</div>
                {roomState.teamStandings.slice(0, 4).map((t: any, idx: number) => (
                  <div key={t.teamName} className="flex items-center justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
                    <span>#{idx + 1} · {t.teamName} ({t.playersCount})</span>
                    <span className="font-mono text-amber-700 dark:text-amber-300 tabular-nums">{t.totalScore}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-center gap-3 flex-wrap pt-1">
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-white/15 rounded-2xl px-3 py-1.5">
                {['👏', '🎉', '🔥', '🏆', '⭐'].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => emitReaction(em)}
                    className="w-9 h-9 rounded-xl hover:bg-slate-200 dark:hover:bg-white/15 active:scale-90 text-xl cursor-pointer transition-transform"
                    title="احتفل مع الأبطال"
                  >
                    {em}
                  </button>
                ))}
              </div>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-2xl bg-slate-200 dark:bg-white/15 hover:bg-slate-300 dark:hover:bg-white/25 text-slate-900 dark:text-white font-black text-sm sm:text-base cursor-pointer"
                >
                  العودة لشاشة المعمل
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NagahHootPlayerArena;
