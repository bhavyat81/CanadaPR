import { PR_CATEGORIES, type PRCategory } from './categories';
import { PNP_PROVINCES } from './onboarding';

export type StreamSectionId = 'express-entry' | 'non-express-entry' | 'others';

export interface StreamSection {
  id: StreamSectionId;
  label: string;
  description: string;
}

export interface StreamBranch {
  id: string;
  section: StreamSectionId;
  label: string;
  description: string;
  /** Existing category keys shown in this branch. Empty when the branch is province-based PNP. */
  categoryKeys: string[];
  byProvince?: boolean;
}

export const STREAM_SECTIONS: StreamSection[] = [
  {
    id: 'express-entry',
    label: 'Express Entry',
    description: 'Federal Express Entry programs, category-based draws, and enhanced PNP.',
  },
  {
    id: 'non-express-entry',
    label: 'Non-Express Entry',
    description: 'Base provincial streams and other economic programs outside Express Entry.',
  },
  {
    id: 'others',
    label: 'Others',
    description: 'Family, community pilots, and every other group already in the app.',
  },
];

export const STREAM_BRANCHES: StreamBranch[] = [
  {
    id: 'federal',
    section: 'express-entry',
    label: 'Federal programs',
    description: 'Canadian Experience Class, Federal Skilled Worker, and Federal Skilled Trades.',
    categoryKeys: ['ee-cec', 'ee-fsw', 'ee-fst'],
  },
  {
    id: 'category-draws',
    section: 'express-entry',
    label: 'Category-based draws',
    description: 'French, healthcare, STEM, trades, education, and transport.',
    categoryKeys: ['ee-french', 'ee-healthcare', 'ee-stem', 'ee-trades', 'ee-education', 'ee-transport'],
  },
  {
    id: 'enhanced-pnp',
    section: 'express-entry',
    label: 'Enhanced PNP',
    description: 'Express Entry-aligned provincial nominations, grouped by province.',
    categoryKeys: ['pnp'],
    byProvince: true,
  },
  {
    id: 'base-pnp',
    section: 'non-express-entry',
    label: 'Base PNP',
    description: 'Paper-based provincial nominations, grouped by province.',
    categoryKeys: ['pnp'],
    byProvince: true,
  },
  {
    id: 'economic',
    section: 'non-express-entry',
    label: 'Other economic streams',
    description: 'Economic programs currently listed outside Express Entry.',
    categoryKeys: ['quebec', 'startup', 'self-employed'],
  },
  {
    id: 'family',
    section: 'others',
    label: 'Family sponsorship',
    description: 'Spousal and parent or grandparent sponsorship.',
    categoryKeys: ['family-spousal', 'family-pgp'],
  },
  {
    id: 'community',
    section: 'others',
    label: 'Community and regional pilots',
    description: 'Atlantic, rural, and francophone community programs.',
    categoryKeys: ['aip', 'rnip', 'rcip', 'fcip'],
  },
  {
    id: 'more',
    section: 'others',
    label: 'Caregiver and other',
    description: 'Caregiver pathways and any other existing group.',
    categoryKeys: ['caregiver', 'other'],
  },
];

export const STREAM_PROVINCES = PNP_PROVINCES;

export function getCategory(value: string): PRCategory | undefined {
  return PR_CATEGORIES.find((category) => category.value === value);
}

export function branchesForSection(section: StreamSectionId): StreamBranch[] {
  return STREAM_BRANCHES.filter((branch) => branch.section === section);
}

export function sectionForCategory(category: string): StreamSectionId {
  const branch = STREAM_BRANCHES.find((item) => item.categoryKeys.includes(category));
  return branch?.section ?? 'others';
}

export function categoriesForBranch(branch: StreamBranch, includeArchivedFor?: string | null): PRCategory[] {
  return branch.categoryKeys
    .map((key) => getCategory(key))
    .filter((category): category is PRCategory => {
      if (!category) return false;
      if (category.status === 'active') return true;
      return includeArchivedFor === category.value;
    });
}

/** Every existing category key is mapped into exactly one navigation home, except shared PNP. */
export function mappedCategoryKeys(): string[] {
  return Array.from(new Set(STREAM_BRANCHES.flatMap((branch) => branch.categoryKeys)));
}
