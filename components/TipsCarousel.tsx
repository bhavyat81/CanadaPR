'use client';

import { useState } from 'react';
import { BellOff, MessageCircle, Route, UserRound } from 'lucide-react';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';

const TIPS = [
  {
    icon: Route,
    title: 'See a member’s PR journey',
    body: 'Long-press any member to see their PR journey: PAL date, AOR, biometrics, medicals, background check, PPR/COPR and more.',
  },
  {
    icon: UserRound,
    title: 'Share your own timeline',
    body: 'Add your own journey updates in Profile so others can compare timelines.',
  },
  {
    icon: MessageCircle,
    title: 'Message actions',
    body: 'Long-press a message to reply, copy or delete.',
  },
  {
    icon: BellOff,
    title: 'Mute a group',
    body: 'Mute a group from the ⋮ menu.',
  },
];

export const TIPS_SEEN_KEY = 'canada-chat-tips-seen';

export function markTipsSeen() {
  try {
    localStorage.setItem(TIPS_SEEN_KEY, '1');
  } catch {
    // Ignore storage failures.
  }
}

export function hasSeenTips(): boolean {
  try {
    return localStorage.getItem(TIPS_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export default function TipsCarousel({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const tip = TIPS[index];
  const Icon = tip.icon;
  const last = index === TIPS.length - 1;

  const finish = () => {
    markTipsSeen();
    onDone();
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">TIPS</p>
        <button onClick={finish} className="min-h-[44px] text-[15px] font-semibold text-red-600">Skip</button>
      </div>
      <div className="min-h-[220px]">
        <span className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950 text-red-600 inline-flex items-center justify-center">
          <Icon className="w-6 h-6" strokeWidth={1.8} />
        </span>
        <h2 className="text-[22px] font-bold text-gray-900 dark:text-slate-100 mt-4">{tip.title}</h2>
        <p className="text-[15px] text-gray-600 dark:text-slate-300 mt-2 leading-relaxed">{tip.body}</p>
        {last && <p className="text-[13px] text-gray-500 mt-4">{DISCLAIMER_TEXT}</p>}
      </div>
      <div className="flex justify-center gap-1.5 my-4">
        {TIPS.map((item, tipIndex) => (
          <span key={item.title} className={`h-1.5 rounded-full ${tipIndex === index ? 'w-5 bg-red-600' : 'w-1.5 bg-gray-300'}`} />
        ))}
      </div>
      <button
        onClick={() => (last ? finish() : setIndex((value) => value + 1))}
        className="w-full min-h-[48px] rounded-full bg-red-600 text-white font-semibold"
      >
        {last ? 'Got it' : 'Next'}
      </button>
    </div>
  );
}
