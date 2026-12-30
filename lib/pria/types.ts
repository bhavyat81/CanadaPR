export type PriaLang = 'en' | 'hi' | 'pa' | 'fr';

export interface PriaFaqItem {
  id: string;
  tags: string[];
  question: Record<PriaLang, string>;
  answer: Record<PriaLang, string>;
  links?: Array<{ href: string; label: Record<PriaLang, string> }>;
  route?: string;
}

export interface PriaNavItem {
  id: string;
  route: string;
  tags: string[];
  title: Record<PriaLang, string>;
  summary: Record<PriaLang, string>;
}
