import React from 'react';

export interface KahootCharacterMeta {
  id: string;
  emoji: string;
  label: string;
  bg: string;
  backdropFrom: string;
  backdropTo: string;
}

export interface KahootAccessoryMeta {
  id: string;
  emoji: string;
  label: string;
}

export const NAGAHHOOT_CHARACTERS: KahootCharacterMeta[] = [
  { id: 'lion', emoji: '🦁', label: 'أسد', bg: 'from-amber-400 to-orange-600', backdropFrom: '#fef08a', backdropTo: '#f97316' },
  { id: 'fox', emoji: '🦊', label: 'ثعلب', bg: 'from-orange-500 to-rose-600', backdropFrom: '#fed7aa', backdropTo: '#ea580c' },
  { id: 'panda', emoji: '🐼', label: 'باندا', bg: 'from-emerald-400 to-teal-600', backdropFrom: '#d1fae5', backdropTo: '#0d9488' },
  { id: 'cat', emoji: '🐱', label: 'قط', bg: 'from-rose-400 to-pink-600', backdropFrom: '#fecdd3', backdropTo: '#db2777' },
  { id: 'owl', emoji: '🦉', label: 'بومة', bg: 'from-cyan-400 to-blue-600', backdropFrom: '#cffafe', backdropTo: '#2563eb' },
  { id: 'robot', emoji: '🤖', label: 'روبوت', bg: 'from-sky-400 to-indigo-600', backdropFrom: '#bae6fd', backdropTo: '#4f46e5' },
  { id: 'dragon', emoji: '🐉', label: 'تنين', bg: 'from-emerald-400 to-green-700', backdropFrom: '#bbf7d0', backdropTo: '#15803d' },
  { id: 'unicorn', emoji: '🦄', label: 'يونيكورن', bg: 'from-pink-400 to-purple-600', backdropFrom: '#fbcfe8', backdropTo: '#9333ea' },
  { id: 'tiger', emoji: '🐯', label: 'نمر', bg: 'from-yellow-400 to-amber-600', backdropFrom: '#fef08a', backdropTo: '#d97706' },
  { id: 'eagle', emoji: '🦅', label: 'صقر', bg: 'from-blue-500 to-slate-800', backdropFrom: '#bfdbfe', backdropTo: '#1e3a8a' },
  { id: 'wolf', emoji: '🐺', label: 'ذئب', bg: 'from-slate-500 to-indigo-800', backdropFrom: '#cbd5e1', backdropTo: '#3730a3' },
  { id: 'dino', emoji: '🦖', label: 'ديناصور', bg: 'from-lime-400 to-emerald-600', backdropFrom: '#d9f99d', backdropTo: '#059669' },
  { id: 'octopus', emoji: '🐙', label: 'أخطبوط', bg: 'from-fuchsia-400 to-purple-700', backdropFrom: '#f5d0fe', backdropTo: '#7e22ce' },
  { id: 'astronaut', emoji: '🚀', label: 'رائد فضاء', bg: 'from-indigo-500 to-violet-700', backdropFrom: '#c7d2fe', backdropTo: '#4338ca' },
  { id: 'genius', emoji: '🧠', label: 'عبقري', bg: 'from-pink-500 to-rose-600', backdropFrom: '#fbcfe8', backdropTo: '#e11d48' },
  { id: 'hero', emoji: '⚡', label: 'بطل البرق', bg: 'from-amber-300 to-yellow-600', backdropFrom: '#fef9c3', backdropTo: '#ca8a04' }
];

const FLAGSHIP_IDS = ['lion', 'fox', 'panda', 'robot', 'dragon', 'owl', 'unicorn', 'eagle'] as const;

export const NAGAHHOOT_FLAGSHIP_CHARACTERS: KahootCharacterMeta[] = FLAGSHIP_IDS
  .map((id) => NAGAHHOOT_CHARACTERS.find((c) => c.id === id))
  .filter((c): c is KahootCharacterMeta => Boolean(c));

export const NAGAHHOOT_ACCESSORIES: KahootAccessoryMeta[] = [
  { id: '', emoji: '', label: 'بدون' },
  { id: '🎧', emoji: '🎧', label: 'سماعة أذن' },
  { id: '🕶️', emoji: '🕶️', label: 'نظارة شمس' },
  { id: '👓', emoji: '👓', label: 'نظارة ذكية' },
  { id: '👑', emoji: '👑', label: 'تاج ملكي' },
  { id: '🧢', emoji: '🧢', label: 'كاب رياضي' },
  { id: '🎓', emoji: '🎓', label: 'قبعة تخرج' },
  { id: '🎩', emoji: '🎩', label: 'قبعة ساحر' },
  { id: '🦸', emoji: '🦸', label: 'قناع بطل' },
  { id: '🎀', emoji: '🎀', label: 'فيونكة' },
  { id: '🪄', emoji: '🪄', label: 'قبعة سحرية' },
  { id: '⭐', emoji: '⭐', label: 'عصابة نجم' },
  { id: '🏅', emoji: '🏅', label: 'نظارة فضاء' },
  { id: '🔥', emoji: '🔥', label: 'تاج اللهب' }
];

export function resolveCharacterMeta(raw?: string): KahootCharacterMeta {
  if (!raw) return NAGAHHOOT_CHARACTERS[0];
  const found = NAGAHHOOT_CHARACTERS.find((c) => c.emoji === raw || c.id === raw);
  return found || NAGAHHOOT_CHARACTERS[0];
}

export function resolveAccessoryMeta(raw?: string): KahootAccessoryMeta {
  if (!raw) return NAGAHHOOT_ACCESSORIES[0];
  const found = NAGAHHOOT_ACCESSORIES.find((a) => a.emoji === raw || a.id === raw);
  return found || NAGAHHOOT_ACCESSORIES[0];
}

const renderCharacterFace = (charId: string) => {
  switch (charId) {
    case 'lion':
      return (
        <g>
          {/* Fluffy Mane */}
          <g fill="#b45309" stroke="#78350f" strokeWidth="2.5">
            {Array.from({ length: 12 }).map((_, i) => {
              const ang = (i * 30 * Math.PI) / 180;
              const cx = 60 + Math.cos(ang) * 35;
              const cy = 67 + Math.sin(ang) * 35;
              return <circle key={i} cx={cx} cy={cy} r="13" />;
            })}
          </g>
          {/* Ears */}
          <circle cx="32" cy="40" r="10" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="32" cy="40" r="5" fill="#fde68a" />
          <circle cx="88" cy="40" r="10" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="88" cy="40" r="5" fill="#fde68a" />
          {/* Face */}
          <circle cx="60" cy="67" r="32" fill="#fbbf24" stroke="#78350f" strokeWidth="2.8" />
          {/* Muzzle */}
          <ellipse cx="60" cy="77" rx="16" ry="12" fill="#fef3c7" />
          {/* Cheeks */}
          <circle cx="38" cy="72" r="5" fill="#fb7185" opacity="0.45" />
          <circle cx="82" cy="72" r="5" fill="#fb7185" opacity="0.45" />
          {/* Eyes */}
          <circle cx="47" cy="61" r="6" fill="#1e293b" />
          <circle cx="49" cy="59" r="2.2" fill="#ffffff" />
          <circle cx="73" cy="61" r="6" fill="#1e293b" />
          <circle cx="75" cy="59" r="2.2" fill="#ffffff" />
          {/* Nose & Smile */}
          <path d="M 54 71 Q 60 67 66 71 L 60 77 Z" fill="#78350f" />
          <path d="M 52 81 Q 60 87 68 81" fill="none" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'fox':
      return (
        <g>
          {/* Tall Fox Ears */}
          <polygon points="24,56 30,22 50,42" fill="#f97316" stroke="#7c2d12" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="29,50 33,30 44,43" fill="#ffedd5" />
          <polygon points="96,56 90,22 70,42" fill="#f97316" stroke="#7c2d12" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="91,50 87,30 76,43" fill="#ffedd5" />
          {/* Face */}
          <path d="M 24 66 Q 24 34 60 34 Q 96 34 96 66 Q 94 98 60 100 Q 26 98 24 66 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="2.8" />
          {/* White Cheek Fur */}
          <path d="M 25 69 Q 38 66 49 78 Q 60 88 60 99 Q 30 96 25 69 Z" fill="#fff7ed" />
          <path d="M 95 69 Q 82 66 71 78 Q 60 88 60 99 Q 90 96 95 69 Z" fill="#fff7ed" />
          {/* Eyes */}
          <circle cx="46" cy="61" r="6" fill="#0f172a" />
          <circle cx="48" cy="59" r="2.2" fill="#ffffff" />
          <circle cx="74" cy="61" r="6" fill="#0f172a" />
          <circle cx="76" cy="59" r="2.2" fill="#ffffff" />
          {/* Nose & Grin */}
          <ellipse cx="60" cy="75" rx="6" ry="4.5" fill="#1e293b" />
          <path d="M 52 83 Q 60 89 68 83" fill="none" stroke="#7c2d12" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case 'panda':
      return (
        <g>
          {/* Round Black Ears */}
          <circle cx="31" cy="39" r="12" fill="#1e293b" />
          <circle cx="89" cy="39" r="12" fill="#1e293b" />
          {/* White Face */}
          <circle cx="60" cy="67" r="34" fill="#ffffff" stroke="#1e293b" strokeWidth="2.8" />
          {/* Panda Eye Patches */}
          <ellipse cx="45" cy="62" rx="11" ry="13" transform="rotate(-14 45 62)" fill="#1e293b" />
          <ellipse cx="75" cy="62" rx="11" ry="13" transform="rotate(14 75 62)" fill="#1e293b" />
          {/* Eyes */}
          <circle cx="46" cy="61" r="4.5" fill="#ffffff" />
          <circle cx="47" cy="61" r="2.4" fill="#0f172a" />
          <circle cx="74" cy="61" r="4.5" fill="#ffffff" />
          <circle cx="73" cy="61" r="2.4" fill="#0f172a" />
          {/* Rosy Cheeks */}
          <circle cx="35" cy="75" r="5" fill="#fda4af" opacity="0.7" />
          <circle cx="85" cy="75" r="5" fill="#fda4af" opacity="0.7" />
          {/* Nose & Smile */}
          <ellipse cx="60" cy="73" rx="6" ry="4.2" fill="#1e293b" />
          <path d="M 52 81 Q 60 88 68 81" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'cat':
      return (
        <g>
          {/* Cat Ears */}
          <polygon points="27,56 30,24 51,41" fill="#fb7185" stroke="#881337" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="32,50 34,32 45,42" fill="#ffe4e6" />
          <polygon points="93,56 90,24 69,41" fill="#fb7185" stroke="#881337" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="88,50 86,32 75,42" fill="#ffe4e6" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#fda4af" stroke="#881337" strokeWidth="2.8" />
          {/* Forehead Stripes */}
          <path d="M 60 35 L 60 45 M 52 37 L 54 45 M 68 37 L 66 45" stroke="#be123c" strokeWidth="3" strokeLinecap="round" />
          {/* Muzzle */}
          <ellipse cx="60" cy="77" rx="14" ry="10" fill="#fff1f2" />
          {/* Eyes */}
          <circle cx="46" cy="61" r="6" fill="#0f172a" />
          <circle cx="48" cy="59" r="2.3" fill="#ffffff" />
          <circle cx="74" cy="61" r="6" fill="#0f172a" />
          <circle cx="76" cy="59" r="2.3" fill="#ffffff" />
          {/* Nose & Whiskers */}
          <polygon points="56,72 64,72 60,77" fill="#e11d48" />
          <path d="M 53 81 Q 60 86 67 81" fill="none" stroke="#881337" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 22 70 L 36 72 M 22 77 L 36 76 M 98 70 L 84 72 M 98 77 L 84 76" stroke="#881337" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'owl':
      return (
        <g>
          {/* Feathery Ear Tufts */}
          <polygon points="28,48 24,25 46,38" fill="#0284c7" stroke="#0c4a6e" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="92,48 96,25 74,38" fill="#0284c7" stroke="#0c4a6e" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Face */}
          <circle cx="60" cy="67" r="34" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2.8" />
          {/* Big Owl Eye Discs */}
          <circle cx="46" cy="62" r="14" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.2" />
          <circle cx="74" cy="62" r="14" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.2" />
          {/* Pupils */}
          <circle cx="47" cy="62" r="6.8" fill="#0f172a" />
          <circle cx="49" cy="60" r="2.5" fill="#ffffff" />
          <circle cx="73" cy="62" r="6.8" fill="#0f172a" />
          <circle cx="75" cy="60" r="2.5" fill="#ffffff" />
          {/* Golden Beak */}
          <polygon points="54,71 66,71 60,82" fill="#f59e0b" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" />
          {/* Belly Feathers */}
          <path d="M 44 88 Q 52 93 60 88 Q 68 93 76 88" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'robot':
      return (
        <g>
          {/* Antenna */}
          <line x1="60" y1="35" x2="60" y2="21" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="60" cy="18" r="5.5" fill="#facc15" stroke="#1e293b" strokeWidth="2.2" />
          {/* Side Ear Bolts */}
          <rect x="19" y="57" width="9" height="20" rx="4" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.4" />
          <rect x="92" y="57" width="9" height="20" rx="4" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.4" />
          {/* Rounded Tech Head */}
          <rect x="26" y="34" width="68" height="66" rx="22" fill="#e2e8f0" stroke="#1e293b" strokeWidth="3" />
          {/* Dark Screen Visor */}
          <rect x="33" y="46" width="54" height="30" rx="12" fill="#0f172a" />
          {/* Glowing Eyes */}
          <circle cx="47" cy="61" r="6.5" fill="#38bdf8" />
          <circle cx="49" cy="59" r="2.2" fill="#e0f2fe" />
          <circle cx="73" cy="61" r="6.5" fill="#38bdf8" />
          <circle cx="75" cy="59" r="2.2" fill="#e0f2fe" />
          {/* Happy Digital Mouth */}
          <rect x="44" y="83" width="32" height="8" rx="4" fill="#1e293b" />
          <line x1="52" y1="83" x2="52" y2="91" stroke="#38bdf8" strokeWidth="2" />
          <line x1="60" y1="83" x2="60" y2="91" stroke="#38bdf8" strokeWidth="2" />
          <line x1="68" y1="83" x2="68" y2="91" stroke="#38bdf8" strokeWidth="2" />
        </g>
      );

    case 'dragon':
      return (
        <g>
          {/* Golden Dragon Horns */}
          <path d="M 38 40 Q 28 24 36 18 Q 44 26 48 36 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2.3" />
          <path d="M 82 40 Q 92 24 84 18 Q 76 26 72 36 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2.3" />
          {/* Side Scales */}
          <circle cx="26" cy="64" r="7" fill="#10b981" stroke="#064e3b" strokeWidth="2.2" />
          <circle cx="94" cy="64" r="7" fill="#10b981" stroke="#064e3b" strokeWidth="2.2" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#34d399" stroke="#064e3b" strokeWidth="2.8" />
          {/* Lighter Snout */}
          <ellipse cx="60" cy="79" rx="22" ry="14" fill="#a7f3d0" />
          {/* Eyes */}
          <circle cx="46" cy="60" r="6.2" fill="#0f172a" />
          <circle cx="48" cy="58" r="2.3" fill="#ffffff" />
          <circle cx="74" cy="60" r="6.2" fill="#0f172a" />
          <circle cx="76" cy="58" r="2.3" fill="#ffffff" />
          {/* Nostrils & Grin */}
          <circle cx="52" cy="75" r="2.4" fill="#064e3b" />
          <circle cx="68" cy="75" r="2.4" fill="#064e3b" />
          <path d="M 48 84 Q 60 91 72 84" fill="none" stroke="#064e3b" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'unicorn':
      return (
        <g>
          {/* Ears */}
          <polygon points="28,54 32,27 49,42" fill="#f5d0fe" stroke="#701a75" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="92,54 88,27 71,42" fill="#f5d0fe" stroke="#701a75" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Spiral Golden Horn */}
          <polygon points="53,38 60,12 67,38" fill="#fde047" stroke="#a16207" strokeWidth="2.3" strokeLinejoin="round" />
          <line x1="56" y1="30" x2="64" y2="27" stroke="#ca8a04" strokeWidth="2" />
          <line x1="57" y1="22" x2="63" y2="20" stroke="#ca8a04" strokeWidth="2" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#ffffff" stroke="#701a75" strokeWidth="2.8" />
          {/* Rainbow Forelock */}
          <path d="M 44 37 Q 58 29 73 39 Q 62 46 49 44 Z" fill="#ec4899" />
          <path d="M 52 36 Q 64 31 76 41 Q 67 45 57 42 Z" fill="#38bdf8" />
          {/* Muzzle */}
          <ellipse cx="60" cy="79" rx="19" ry="12" fill="#fce7f3" />
          {/* Eyes */}
          <circle cx="46" cy="61" r="6" fill="#1e1b4b" />
          <circle cx="48" cy="59" r="2.4" fill="#ffffff" />
          <circle cx="74" cy="61" r="6" fill="#1e1b4b" />
          <circle cx="76" cy="59" r="2.4" fill="#ffffff" />
          {/* Smile */}
          <path d="M 52 82 Q 60 88 68 82" fill="none" stroke="#9d174d" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case 'tiger':
      return (
        <g>
          {/* Round Ears */}
          <circle cx="32" cy="40" r="10" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="32" cy="40" r="4.5" fill="#fef3c7" />
          <circle cx="88" cy="40" r="10" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="88" cy="40" r="4.5" fill="#fef3c7" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#f59e0b" stroke="#78350f" strokeWidth="2.8" />
          {/* Bold Tiger Stripes */}
          <path d="M 60 34 L 60 46 M 50 36 L 53 45 M 70 36 L 67 45" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 28 60 L 38 62 M 28 69 L 37 69 M 92 60 L 82 62 M 92 69 L 83 69" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" />
          {/* Muzzle */}
          <ellipse cx="60" cy="78" rx="17" ry="12" fill="#fffbeb" />
          {/* Eyes */}
          <circle cx="46" cy="61" r="6" fill="#0f172a" />
          <circle cx="48" cy="59" r="2.2" fill="#ffffff" />
          <circle cx="74" cy="61" r="6" fill="#0f172a" />
          <circle cx="76" cy="59" r="2.2" fill="#ffffff" />
          {/* Nose & Smile */}
          <polygon points="55,72 65,72 60,77" fill="#db2777" />
          <path d="M 52 82 Q 60 88 68 82" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case 'eagle':
      return (
        <g>
          {/* Head Crest Feathers */}
          <path d="M 46 36 L 54 22 L 60 33 L 68 23 L 73 36 Z" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="2.3" strokeLinejoin="round" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="2.8" />
          {/* Heroic Dark Brows */}
          <path d="M 38 54 L 54 57" stroke="#0f172a" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M 82 54 L 66 57" stroke="#0f172a" strokeWidth="3.6" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="46" cy="62" r="5.8" fill="#0f172a" />
          <circle cx="48" cy="60" r="2.1" fill="#ffffff" />
          <circle cx="74" cy="62" r="5.8" fill="#0f172a" />
          <circle cx="76" cy="60" r="2.1" fill="#ffffff" />
          {/* Curved Golden Beak */}
          <path d="M 50 70 Q 60 66 70 70 Q 66 86 60 88 Q 54 86 50 70 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2.3" />
        </g>
      );

    case 'wolf':
      return (
        <g>
          {/* Pointed Wolf Ears */}
          <polygon points="26,55 31,23 50,41" fill="#64748b" stroke="#1e293b" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="32,49 35,31 44,42" fill="#cbd5e1" />
          <polygon points="94,55 89,23 70,41" fill="#64748b" stroke="#1e293b" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="88,49 85,31 76,42" fill="#cbd5e1" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#64748b" stroke="#1e293b" strokeWidth="2.8" />
          {/* Light Mask */}
          <path d="M 30 68 Q 44 62 60 67 Q 76 62 90 68 Q 88 97 60 99 Q 32 97 30 68 Z" fill="#e2e8f0" />
          {/* Eyes */}
          <circle cx="46" cy="60" r="6" fill="#0f172a" />
          <circle cx="48" cy="58" r="2.2" fill="#38bdf8" />
          <circle cx="74" cy="60" r="6" fill="#0f172a" />
          <circle cx="76" cy="58" r="2.2" fill="#38bdf8" />
          {/* Nose & Smile */}
          <ellipse cx="60" cy="75" rx="6.5" ry="4.5" fill="#0f172a" />
          <path d="M 51 84 Q 60 90 69 84" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case 'dino':
      return (
        <g>
          {/* Cute Dino Ridge */}
          <circle cx="47" cy="34" r="6" fill="#fbbf24" stroke="#365314" strokeWidth="2.2" />
          <circle cx="60" cy="31" r="7" fill="#fbbf24" stroke="#365314" strokeWidth="2.2" />
          <circle cx="73" cy="34" r="6" fill="#fbbf24" stroke="#365314" strokeWidth="2.2" />
          {/* Face */}
          <circle cx="60" cy="67" r="33" fill="#84cc16" stroke="#365314" strokeWidth="2.8" />
          {/* Lighter Belly Jaw */}
          <ellipse cx="60" cy="83" rx="22" ry="12" fill="#ecfccb" />
          {/* Eyes */}
          <circle cx="46" cy="60" r="6.2" fill="#0f172a" />
          <circle cx="48" cy="58" r="2.4" fill="#ffffff" />
          <circle cx="74" cy="60" r="6.2" fill="#0f172a" />
          <circle cx="76" cy="58" r="2.4" fill="#ffffff" />
          {/* Cute Teeth Smile */}
          <path d="M 44 79 Q 60 88 76 79" fill="none" stroke="#365314" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="50,82 54,87 57,83" fill="#ffffff" />
          <polygon points="63,83 66,87 70,82" fill="#ffffff" />
        </g>
      );

    case 'octopus':
      return (
        <g>
          {/* Cute Curled Tentacles at bottom */}
          <circle cx="33" cy="95" r="9" fill="#c084fc" stroke="#581c87" strokeWidth="2.4" />
          <circle cx="50" cy="99" r="9" fill="#c084fc" stroke="#581c87" strokeWidth="2.4" />
          <circle cx="70" cy="99" r="9" fill="#c084fc" stroke="#581c87" strokeWidth="2.4" />
          <circle cx="87" cy="95" r="9" fill="#c084fc" stroke="#581c87" strokeWidth="2.4" />
          {/* Big Round Octopus Head */}
          <circle cx="60" cy="65" r="34" fill="#d946ef" stroke="#581c87" strokeWidth="2.8" />
          {/* Shine Spot */}
          <ellipse cx="44" cy="45" rx="7" ry="4" transform="rotate(-25 44 45)" fill="#f5d0fe" opacity="0.7" />
          {/* Big Sparkling Eyes */}
          <circle cx="46" cy="62" r="7.5" fill="#ffffff" />
          <circle cx="47" cy="62" r="4.8" fill="#1e1b4b" />
          <circle cx="49" cy="60" r="2" fill="#ffffff" />
          <circle cx="74" cy="62" r="7.5" fill="#ffffff" />
          <circle cx="73" cy="62" r="4.8" fill="#1e1b4b" />
          <circle cx="75" cy="60" r="2" fill="#ffffff" />
          {/* Cheeks & Smile */}
          <circle cx="35" cy="73" r="4.5" fill="#fbcfe8" opacity="0.7" />
          <circle cx="85" cy="73" r="4.5" fill="#fbcfe8" opacity="0.7" />
          <path d="M 52 77 Q 60 84 68 77" fill="none" stroke="#581c87" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'astronaut':
      return (
        <g>
          {/* Space Helmet Rim */}
          <circle cx="60" cy="67" r="36" fill="#f8fafc" stroke="#312e81" strokeWidth="3" />
          {/* Ear Comms */}
          <rect x="20" y="57" width="8" height="20" rx="4" fill="#6366f1" stroke="#312e81" strokeWidth="2.2" />
          <rect x="92" y="57" width="8" height="20" rx="4" fill="#6366f1" stroke="#312e81" strokeWidth="2.2" />
          {/* Inner Helmet Visor Glass */}
          <ellipse cx="60" cy="66" rx="27" ry="24" fill="#1e1b4b" stroke="#6366f1" strokeWidth="2.5" />
          {/* Friendly Face Inside */}
          <circle cx="49" cy="63" r="5" fill="#38bdf8" />
          <circle cx="50.5" cy="61.5" r="1.8" fill="#ffffff" />
          <circle cx="71" cy="63" r="5" fill="#38bdf8" />
          <circle cx="72.5" cy="61.5" r="1.8" fill="#ffffff" />
          <path d="M 52 75 Q 60 81 68 75" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          {/* Visor Glint */}
          <path d="M 41 50 Q 48 45 58 46" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        </g>
      );

    case 'genius':
      return (
        <g>
          {/* Ears */}
          <circle cx="26" cy="67" r="7.5" fill="#fed7aa" stroke="#9a3412" strokeWidth="2.4" />
          <circle cx="94" cy="67" r="7.5" fill="#fed7aa" stroke="#9a3412" strokeWidth="2.4" />
          {/* Face */}
          <circle cx="60" cy="68" r="32" fill="#ffedd5" stroke="#9a3412" strokeWidth="2.8" />
          {/* Energetic Hair */}
          <path d="M 29 58 Q 34 32 60 32 Q 86 32 91 58 Q 82 46 68 47 Q 58 39 46 47 Q 36 46 29 58 Z" fill="#4f46e5" stroke="#1e1b4b" strokeWidth="2.4" />
          {/* Eyes */}
          <circle cx="47" cy="63" r="5.8" fill="#0f172a" />
          <circle cx="49" cy="61" r="2.2" fill="#ffffff" />
          <circle cx="73" cy="63" r="5.8" fill="#0f172a" />
          <circle cx="75" cy="61" r="2.2" fill="#ffffff" />
          {/* Cheeks & Big Smile */}
          <circle cx="37" cy="73" r="4.5" fill="#fb7185" opacity="0.45" />
          <circle cx="83" cy="73" r="4.5" fill="#fb7185" opacity="0.45" />
          <path d="M 49 78 Q 60 88 71 78" fill="none" stroke="#9a3412" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'hero':
    default:
      return (
        <g>
          {/* Ears */}
          <circle cx="26" cy="67" r="7.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.4" />
          <circle cx="94" cy="67" r="7.5" fill="#fde68a" stroke="#78350f" strokeWidth="2.4" />
          {/* Face */}
          <circle cx="60" cy="68" r="32" fill="#fef3c7" stroke="#78350f" strokeWidth="2.8" />
          {/* Spiky Hero Hair */}
          <path d="M 28 57 L 35 35 L 48 41 L 60 26 L 72 41 L 85 35 L 92 57 Q 76 46 60 47 Q 44 46 28 57 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Eyes */}
          <circle cx="47" cy="63" r="6" fill="#0f172a" />
          <circle cx="49" cy="61" r="2.2" fill="#ffffff" />
          <circle cx="73" cy="63" r="6" fill="#0f172a" />
          <circle cx="75" cy="61" r="2.2" fill="#ffffff" />
          {/* Heroic Smile */}
          <path d="M 48 77 Q 60 88 72 77 Z" fill="#ffffff" stroke="#78350f" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      );
  }
};

/**
 * Anatomically fitted wearable accessories aligned directly to the shared head/eye/ear coordinates:
 * - Head center: (60, 67), Head top: y=33, Eye line: y=61, Left ear: x=24, Right ear: x=96
 */
const renderFittedAccessory = (accEmoji?: string) => {
  switch (accEmoji) {
    case '🎧': // Headphones over top of head + earcups directly on both ears
      return (
        <g>
          {/* Curved Headband Arch */}
          <path
            d="M 20 62 C 20 20, 100 20, 100 62"
            fill="none"
            stroke="#1e293b"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M 21 60 C 21 22, 99 22, 99 60"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Left Earcup */}
          <rect x="11" y="51" width="14" height="27" rx="7" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2.6" />
          <rect x="21" y="54" width="6" height="21" rx="3" fill="#1e293b" />
          {/* Right Earcup */}
          <rect x="95" y="51" width="14" height="27" rx="7" fill="#0ea5e9" stroke="#0f172a" strokeWidth="2.6" />
          <rect x="93" y="54" width="6" height="21" rx="3" fill="#1e293b" />
        </g>
      );

    case '🕶️': // Cool Sunglasses fitted squarely over both eyes
      return (
        <g>
          {/* Temples */}
          <line x1="25" y1="60" x2="34" y2="60" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
          <line x1="86" y1="60" x2="95" y2="60" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
          {/* Bridge */}
          <path d="M 55 59 Q 60 56 65 59" fill="none" stroke="#0f172a" strokeWidth="3.8" />
          {/* Left Lens */}
          <rect x="33" y="53" width="23" height="16" rx="5" fill="#0f172a" stroke="#f8fafc" strokeWidth="2" />
          <line x1="38" y1="56" x2="43" y2="66" stroke="#38bdf8" strokeWidth="2.4" opacity="0.7" strokeLinecap="round" />
          {/* Right Lens */}
          <rect x="64" y="53" width="23" height="16" rx="5" fill="#0f172a" stroke="#f8fafc" strokeWidth="2" />
          <line x1="69" y1="56" x2="74" y2="66" stroke="#38bdf8" strokeWidth="2.4" opacity="0.7" strokeLinecap="round" />
        </g>
      );

    case '👓': // Smart Transparent Glasses fitted right over eyes
      return (
        <g>
          <line x1="25" y1="61" x2="34" y2="61" stroke="#312e81" strokeWidth="3.2" />
          <line x1="86" y1="61" x2="95" y2="61" stroke="#312e81" strokeWidth="3.2" />
          <path d="M 55 60 Q 60 57 65 60" fill="none" stroke="#312e81" strokeWidth="3.2" />
          <circle cx="45" cy="61" r="10.5" fill="#e0f2fe" fillOpacity="0.28" stroke="#312e81" strokeWidth="3.2" />
          <circle cx="75" cy="61" r="10.5" fill="#e0f2fe" fillOpacity="0.28" stroke="#312e81" strokeWidth="3.2" />
        </g>
      );

    case '👑': // Royal Gold Crown resting snugly on top of head
      return (
        <g>
          <path
            d="M 33 38 L 36 16 L 50 28 L 60 11 L 70 28 L 84 16 L 87 38 Z"
            fill="#facc15"
            stroke="#92400e"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="33" y="34" width="54" height="7" rx="3" fill="#eab308" stroke="#92400e" strokeWidth="2.2" />
          <circle cx="60" cy="27" r="3.4" fill="#ef4444" />
          <circle cx="44" cy="30" r="2.6" fill="#38bdf8" />
          <circle cx="76" cy="30" r="2.6" fill="#38bdf8" />
        </g>
      );

    case '🧢': // Sporty Baseball Cap fitted onto forehead
      return (
        <g>
          {/* Cap Crown */}
          <path d="M 27 45 C 29 19, 91 19, 93 45 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.6" />
          <path d="M 48 45 C 50 23, 70 23, 72 45 Z" fill="#60a5fa" opacity="0.55" />
          {/* Cap Visor Brim */}
          <path d="M 25 45 Q 60 36 102 47 Q 86 53 60 49 Q 36 49 25 45 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2.4" />
          <circle cx="60" cy="21" r="3.5" fill="#facc15" stroke="#1e3a8a" strokeWidth="1.8" />
        </g>
      );

    case '🎓': // Graduation Mortarboard Cap on head with gold tassel
      return (
        <g>
          <rect x="39" y="29" width="42" height="12" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="18,28 60,14 102,28 60,40" fill="#0f172a" stroke="#334155" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M 60 27 L 91 31 L 91 49" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <circle cx="91" cy="51" r="3.8" fill="#facc15" />
        </g>
      );

    case '🎩': // Magician Top Hat sitting cleanly on top
      return (
        <g>
          <rect x="37" y="10" width="46" height="28" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="37" y="29" width="46" height="7" fill="#e11d48" />
          <ellipse cx="60" cy="38" rx="34" ry="5.5" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        </g>
      );

    case '🦸': // Superhero Domino Mask across the eyes
      return (
        <g>
          <path
            d="M 26 57 Q 42 49 60 55 Q 78 49 94 57 Q 92 71 76 70 Q 65 69 60 64 Q 55 69 44 70 Q 28 71 26 57 Z"
            fill="#e11d48"
            stroke="#881337"
            strokeWidth="2.4"
          />
          <ellipse cx="46" cy="61" rx="7.5" ry="5" fill="#ffffff" />
          <circle cx="47" cy="61" r="3" fill="#0f172a" />
          <ellipse cx="74" cy="61" rx="7.5" ry="5" fill="#ffffff" />
          <circle cx="73" cy="61" r="3" fill="#0f172a" />
        </g>
      );

    case '🎀': // Cute Satin Bow on top of head
      return (
        <g>
          <path d="M 56 32 Q 34 15 32 34 Q 34 45 56 36 Z" fill="#fb7185" stroke="#9f1239" strokeWidth="2.4" />
          <path d="M 64 32 Q 86 15 88 34 Q 86 45 64 36 Z" fill="#fb7185" stroke="#9f1239" strokeWidth="2.4" />
          <circle cx="60" cy="34" r="6" fill="#f43f5e" stroke="#9f1239" strokeWidth="2.2" />
        </g>
      );

    case '🪄': // Starry Wizard Hat
      return (
        <g>
          <path d="M 33 38 L 57 5 L 87 38 Z" fill="#4f46e5" stroke="#1e1b4b" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="60" cy="38" rx="34" ry="6.5" fill="#3730a3" stroke="#1e1b4b" strokeWidth="2.2" />
          <circle cx="58" cy="24" r="3" fill="#fde047" />
          <circle cx="67" cy="31" r="2.2" fill="#fde047" />
          <circle cx="48" cy="32" r="2.2" fill="#38bdf8" />
        </g>
      );

    case '⭐': // Athletic Star Headband across forehead
      return (
        <g>
          <path d="M 27 49 Q 60 41 93 49 L 91 56 Q 60 48 29 56 Z" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <polygon
            points="60,39 62.5,45 69,45 63.8,49 65.8,55 60,51.2 54.2,55 56.2,49 51,45 57.5,45"
            fill="#facc15"
            stroke="#92400e"
            strokeWidth="1.4"
          />
        </g>
      );

    case '🏅': // Futuristic Cyber Space Visor across eyes
      return (
        <g>
          <path
            d="M 25 56 Q 60 48 95 56 L 91 69 Q 60 65 29 69 Z"
            fill="#06b6d4"
            fillOpacity="0.82"
            stroke="#cffafe"
            strokeWidth="2.4"
          />
          <path d="M 35 58 L 54 56" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        </g>
      );

    case '🔥': // Radiant Heroic Flame Crown atop head
      return (
        <g>
          <path
            d="M 35 39 Q 34 22 45 27 Q 48 12 60 8 Q 72 12 75 27 Q 86 22 85 39 Q 60 33 35 39 Z"
            fill="#f97316"
            stroke="#9a3412"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M 45 36 Q 52 21 60 17 Q 68 21 75 36 Q 60 32 45 36 Z"
            fill="#fde047"
          />
        </g>
      );

    default:
      return null;
  }
};

export type NagahHootAvatarMood = 'idle' | 'happy' | 'streak' | 'oops' | 'thinking';

export interface NagahHootAvatarProps {
  avatar?: string;
  hat?: string;
  photoUrl?: string;
  useRealPhoto?: boolean;
  className?: string;
  ringClassName?: string;
  showBackdrop?: boolean;
  title?: string;
  mood?: NagahHootAvatarMood;
}

const getMoodClasses = (mood?: NagahHootAvatarMood): string => {
  switch (mood) {
    case 'streak':
      return 'animate-bounce motion-reduce:animate-none ring-4 ring-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.75)]';
    case 'happy':
      return 'scale-105 transition-transform duration-300 ring-4 ring-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.65)]';
    case 'oops':
      return 'opacity-95 ring-4 ring-rose-400/80 shadow-[0_0_18px_rgba(244,63,94,0.45)]';
    case 'thinking':
      return 'animate-pulse motion-reduce:animate-none ring-4 ring-cyan-300/85 shadow-[0_0_22px_rgba(34,211,238,0.5)]';
    default:
      return '';
  }
};

const getMoodBadge = (mood?: NagahHootAvatarMood): string | null => {
  switch (mood) {
    case 'streak':
      return '🔥';
    case 'happy':
      return '🌟';
    case 'oops':
      return '💪';
    case 'thinking':
      return '💡';
    default:
      return null;
  }
};

export const NagahHootAvatar: React.FC<NagahHootAvatarProps> = ({
  avatar,
  hat,
  photoUrl,
  useRealPhoto = false,
  className = 'w-16 h-16',
  ringClassName = 'ring-2 ring-white/50 shadow-lg',
  showBackdrop = true,
  title,
  mood = 'idle'
}) => {
  const char = resolveCharacterMeta(avatar);
  const acc = resolveAccessoryMeta(hat);
  const uid = React.useId().replace(/:/g, '');
  const moodClass = getMoodClasses(mood);
  const moodBadge = getMoodBadge(mood);

  if (useRealPhoto && photoUrl) {
    return (
      <div className={`relative ${className} shrink-0 select-none`} title={title || char.label}>
        <img
          src={photoUrl}
          alt={title || char.label}
          referrerPolicy="no-referrer"
          className={`w-full h-full rounded-full object-cover ${moodClass || ringClassName}`}
        />
        {acc.emoji && (
          <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute -inset-[10%] w-[120%] h-[120%] overflow-visible drop-shadow"
            aria-hidden="true"
          >
            {renderFittedAccessory(acc.emoji)}
          </svg>
        )}
        {moodBadge && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 text-base sm:text-lg leading-none drop-shadow-md pointer-events-none"
          >
            {moodBadge}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative ${className} rounded-full shrink-0 select-none flex items-center justify-center ${
        showBackdrop ? `bg-gradient-to-br ${char.bg}` : ''
      } ${moodClass || ringClassName}`}
      title={title || char.label}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-[106%] h-[106%] overflow-visible drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`nh-bg-${uid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor={char.backdropFrom} stopOpacity="0.5" />
            <stop offset="100%" stopColor={char.backdropTo} stopOpacity="0.08" />
          </radialGradient>
        </defs>
        {showBackdrop && <circle cx="60" cy="60" r="56" fill={`url(#nh-bg-${uid})`} />}
        {renderCharacterFace(char.id)}
        {acc.emoji && renderFittedAccessory(acc.emoji)}
      </svg>
      {moodBadge && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 text-base sm:text-lg leading-none drop-shadow-md pointer-events-none"
        >
          {moodBadge}
        </span>
      )}
    </div>
  );
};
