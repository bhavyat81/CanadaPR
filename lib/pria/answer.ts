import { PRIA_DISCLAIMER } from '@/lib/disclaimer';
import { PRIA_FAQ } from './faq';
import { PRIA_NAV } from './nav';
import type { PriaFaqItem, PriaLang, PriaNavItem } from './types';

export interface PriaReply {
  text: string;
  disclaimer: string;
  links: Array<{ href: string; label: string }>;
  route?: string;
  matchedId?: string;
}

function normalize(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function scoreItem(query: string, tags: string[], question: string): number {
  const q = normalize(query);
  if (!q) return 0;
  let score = 0;
  if (normalize(question).includes(q) || q.includes(normalize(question))) score += 8;
  for (const tag of tags) {
    if (q.includes(normalize(tag))) score += 4;
  }
  for (const word of q.split(' ')) {
    if (word.length < 3) continue;
    if (normalize(question).includes(word)) score += 1;
    if (tags.some((tag) => normalize(tag).includes(word))) score += 2;
  }
  return score;
}

export function findFaq(query: string, lang: PriaLang): PriaFaqItem | null {
  let best: PriaFaqItem | null = null;
  let bestScore = 0;
  for (const item of PRIA_FAQ) {
    const score = scoreItem(query, item.tags, item.question[lang] || item.question.en);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return bestScore >= 3 ? best : null;
}

export function findNav(query: string, lang: PriaLang): PriaNavItem | null {
  let best: PriaNavItem | null = null;
  let bestScore = 0;
  for (const item of PRIA_NAV) {
    const score = scoreItem(query, item.tags, item.title[lang] || item.title.en);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return bestScore >= 3 ? best : null;
}

export function answerFromKnowledge(query: string, lang: PriaLang): PriaReply {
  const faq = findFaq(query, lang);
  if (faq) {
    return {
      text: faq.answer[lang] || faq.answer.en,
      disclaimer: PRIA_DISCLAIMER,
      links: (faq.links ?? []).map((link) => ({ href: link.href, label: link.label[lang] || link.label.en })),
      route: faq.route,
      matchedId: faq.id,
    };
  }

  const nav = findNav(query, lang);
  if (nav) {
    return {
      text: nav.summary[lang] || nav.summary.en,
      disclaimer: PRIA_DISCLAIMER,
      links: [],
      route: nav.route,
      matchedId: nav.id,
    };
  }

  const fallback: Record<PriaLang, string> = {
    en: 'I can help with AOR, biometrics, medicals, PPR, CRS, Express Entry versus non-EE, and how to use Canada Chat. For official rules, open canada.ca.',
    hi: 'मैं AOR, बायोमेट्रिक्स, मेडिकल, PPR, CRS, Express Entry बनाम non-EE, और ऐप इस्तेमाल में मदद कर सकती हूँ। आधिकारिक नियम canada.ca पर देखें।',
    pa: 'ਮੈਂ AOR, ਬਾਇਓਮੈਟ੍ਰਿਕਸ, ਮੈਡੀਕਲ, PPR, CRS, Express Entry ਬਨਾਮ non-EE, ਅਤੇ ਐਪ ਵਰਤਣ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦੀ ਹਾਂ। ਅਧਿਕਾਰਤ ਨਿਯਮ canada.ca ਤੇ ਵੇਖੋ।',
    fr: "Je peux aider avec l'AOR, la biométrie, le médical, le PPR, le CRS, Entrée express ou non, et l'utilisation de Canada Chat. Pour les règles officielles, ouvrez canada.ca.",
  };

  return {
    text: fallback[lang],
    disclaimer: PRIA_DISCLAIMER,
    links: [{ href: 'https://www.canada.ca/en/immigration-refugees-citizenship.html', label: 'canada.ca' }],
  };
}

export function faqContextForAi(lang: PriaLang): string {
  return PRIA_FAQ.map((item) => `${item.question[lang]} ${item.answer[lang]}`).join('\n');
}
