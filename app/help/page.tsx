'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Calculator,
  Camera,
  HelpCircle,
  MessageCircle,
  Moon,
  Shield,
  Sparkles,
  UserRound,
  Users,
  Crown,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { isAllowlistedAdminEmail } from '@/lib/admin';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';
import { navigateBack, parentRoute } from '@/lib/navigation';

const SECTIONS = [
  {
    title: 'Getting started',
    icon: Users,
    items: [
      'Sign up with your email, then complete onboarding: name, avatar, stream, and month.',
      'Pick a path, then a year and month. Non-Express Entry goes straight to year and month.',
      'If you are not in that month’s group, tap Join group. If you already joined, the chat opens.',
    ],
  },
  {
    title: 'Group chat',
    icon: MessageCircle,
    items: [
      'Send a text message from the box at the bottom.',
      'Tap + to share a photo from the camera or photo library, and add an optional caption.',
      'Long-press a message to reply, copy, delete it for you, or delete it for everyone when allowed.',
      'Date separators such as Today and Yesterday appear between days.',
      'Use the ⋮ menu to mute the group or leave it.',
      'Free members can send 100 messages a day across groups and DMs. A counter appears near the limit. Premium is unlimited.',
    ],
  },
  {
    title: 'Canada Chat Premium',
    icon: Crown,
    items: [
      'Premium is $4.99 USD per month and renews automatically until you cancel in Apple ID subscriptions.',
      'Open Settings > Canada Chat Premium to subscribe, restore purchases, or manage the subscription.',
      'Premium members can start 1:1 direct messages. Free members can reply when a premium member writes first.',
      'A Premium badge appears next to premium members’ names.',
    ],
  },
  {
    title: 'Direct messages, gifts, and safety',
    icon: MessageCircle,
    items: [
      'Long-press a member or open their profile, then tap Message. Premium is required to start a new DM.',
      'In a DM, a free member can tap Request premium. A premium member can buy a 1-month gift and assign it to that person.',
      'Refunds for gifts go to the buyer, following App Store rules.',
      'Block or report a user from their profile or from a DM. Reports go to the admin team.',
    ],
  },
  {
    title: 'PRia',
    icon: Sparkles,
    items: [
      'Tap the PRia button to ask about AOR, biometrics, medicals, PPR, CRS, Express Entry versus non-EE, or how to use a screen.',
      'PRia works offline from a curated FAQ and can open the matching screen.',
      'Premium members can use optional AI answers when an API key is set. If no key is set, PRia stays on the FAQ.',
      "PRia always shows: We don't provide legal advice, we just make groups so people can share their updates.",
    ],
  },
  {
    title: 'Languages',
    icon: HelpCircle,
    items: [
      'Settings > Language lets you choose English, Hindi, Punjabi, or French.',
      'PRia’s FAQ follows the same language.',
    ],
  },
  {
    title: 'Members and journeys',
    icon: UserRound,
    items: [
      'Long-press a member’s name or avatar in chat, or open them from the members list, to see their PR journey.',
      'Add your own milestones in Profile so others can compare timelines.',
    ],
  },
  {
    title: 'CRS calculator',
    icon: Calculator,
    items: [
      'Open CRS calculator from Home or Settings and answer the steps.',
      'The result is an estimate only. Verify the official score on canada.ca.',
    ],
  },
  {
    title: 'Updates and notifications',
    icon: Bell,
    items: [
      'Turn notifications on in Settings to collect group activity on the Updates tab.',
      'Mute one group from that group’s ⋮ menu.',
    ],
  },
  {
    title: 'Profile and avatar',
    icon: UserRound,
    items: [
      'Update your display name, stream, month, and journey dates in Profile.',
      'Choose an illustration or emoji avatar in Settings or during onboarding.',
    ],
  },
  {
    title: 'Appearance',
    icon: Moon,
    items: [
      'Settings > Appearance lets you choose Light, Dark, or System. New installs start in Light.',
      'The account sheet also has a quick light/dark toggle.',
    ],
  },
  {
    title: 'Account',
    icon: HelpCircle,
    items: [
      'Change your password in Settings.',
      'Use Forgot password on the login screen if you cannot sign in.',
      'Remember me keeps you signed in on this device.',
      'Log out or delete your account from Settings.',
    ],
  },
];

export default function HelpPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.rpc('is_app_admin').then(({ data, error }) => {
      setIsAdmin(!error ? !!data : isAllowlistedAdminEmail(user.email));
    });
  }, [user]);

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button onClick={() => navigateBack(router, parentRoute('/help/', ''))} className="min-h-[44px] text-red-600 font-semibold">Back</button>
        <div>
          <p className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">HELP</p>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">Welcome to your PR journey</h1>
          <p className="text-[14px] text-gray-500 mt-2">A short guide to the features in Canada Chat.</p>
        </div>

        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.title} className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950 text-red-600 inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <h2 className="text-[18px] font-bold">{section.title}</h2>
              </div>
              <ul className="space-y-2">
                {section.items.map((item) => (
                  <li key={item} className="text-[14px] text-gray-600 dark:text-slate-300 leading-relaxed">{item}</li>
                ))}
              </ul>
            </section>
          );
        })}

        {isAdmin && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-10 h-10 rounded-full bg-red-50 text-red-600 inline-flex items-center justify-center">
                <Shield className="w-5 h-5" strokeWidth={1.8} />
              </span>
              <h2 className="text-[18px] font-bold">Admin</h2>
            </div>
            <p className="text-[14px] text-gray-600 dark:text-slate-300">Admins can open the Admin tab to review signups, monitoring, reports, users, and group counts.</p>
          </section>
        )}

        <section className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] p-4">
          <div className="flex items-center gap-3 mb-2">
            <Camera className="w-5 h-5 text-red-600" strokeWidth={1.8} />
            <h2 className="text-[18px] font-bold">Disclaimer</h2>
          </div>
          <p className="text-[14px] text-gray-600 dark:text-slate-300">{DISCLAIMER_TEXT}</p>
        </section>
      </div>
    </div>
  );
}
