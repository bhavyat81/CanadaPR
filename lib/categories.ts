export type PRCategoryStatus = "active" | "archived";

export type PRCategory = {
  value: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: string;
  status: PRCategoryStatus;
  archiveNote?: string;
};

export const PR_CATEGORIES: PRCategory[] = [
  {
    value: "ee-fsw",
    label: "Federal Skilled Worker (FSW)",
    shortLabel: "FSW",
    description: "Express Entry - Federal Skilled Worker (FSW)",
    icon: "🎯",
    status: "active",
  },
  {
    value: "ee-fst",
    label: "Federal Skilled Trades (FST)",
    shortLabel: "FST",
    description: "Express Entry - Federal Skilled Trades (FST)",
    icon: "🔧",
    status: "active",
  },
  {
    value: "ee-cec",
    label: "Canadian Experience Class (CEC)",
    shortLabel: "CEC",
    description: "Express Entry - Canadian Experience Class (CEC)",
    icon: "🍁",
    status: "active",
  },
  {
    value: "ee-french",
    label: "Express Entry - French-language proficiency",
    shortLabel: "EE French",
    description: "Express Entry category-based selection: French-language proficiency",
    icon: "🇫🇷",
    status: "active",
  },
  {
    value: "ee-healthcare",
    label: "Express Entry - Healthcare and social services",
    shortLabel: "EE Health",
    description: "Express Entry category-based selection: healthcare and social services",
    icon: "🩺",
    status: "active",
  },
  {
    value: "ee-stem",
    label: "Express Entry - STEM occupations",
    shortLabel: "EE STEM",
    description: "Express Entry category-based selection: STEM occupations",
    icon: "🔬",
    status: "active",
  },
  {
    value: "ee-trades",
    label: "Express Entry - Trade occupations",
    shortLabel: "EE Trades",
    description: "Express Entry category-based selection: trade occupations",
    icon: "🛠️",
    status: "active",
  },
  {
    value: "ee-education",
    label: "Express Entry - Education occupations",
    shortLabel: "EE Education",
    description: "Express Entry category-based selection: education occupations",
    icon: "📚",
    status: "active",
  },
  {
    value: "ee-transport",
    label: "Express Entry - Transport occupations",
    shortLabel: "EE Transport",
    description: "Express Entry category-based selection: transport occupations",
    icon: "✈️",
    status: "active",
  },
  {
    value: "pnp",
    label: "Provincial Nominee Program (PNP)",
    shortLabel: "PNP",
    description: "Provincial Nominee Program (PNP)",
    icon: "🏛️",
    status: "active",
  },
  {
    value: "family-spousal",
    label: "Spousal Sponsorship (Spousal)",
    shortLabel: "Spousal",
    description: "Family Sponsorship - Spousal/Partner",
    icon: "💍",
    status: "active",
  },
  {
    value: "family-pgp",
    label: "Parent & Grandparent Sponsorship (PGP)",
    shortLabel: "PGP",
    description: "Family Sponsorship - Parent & Grandparent",
    icon: "👨‍👩‍👧",
    status: "archived",
    archiveNote: "IRCC paused new PGP intake. Existing groups stay available.",
  },
  {
    value: "aip",
    label: "Atlantic Immigration Program (AIP)",
    shortLabel: "AIP",
    description: "Atlantic Immigration Program (AIP)",
    icon: "🌊",
    status: "active",
  },
  {
    value: "rnip",
    label: "Rural & Northern Immigration Pilot (RNIP)",
    shortLabel: "RNIP",
    description: "Rural & Northern Immigration Pilot (RNIP)",
    icon: "🌲",
    status: "archived",
    archiveNote: "RNIP closed on August 31, 2024. Existing groups stay available.",
  },
  {
    value: "rcip",
    label: "Rural Community Immigration Pilot (RCIP)",
    shortLabel: "RCIP",
    description: "Rural Community Immigration Pilot, transitioning to the Rural Community Immigration Program",
    icon: "🏡",
    status: "active",
  },
  {
    value: "fcip",
    label: "Francophone Community Immigration Pilot (FCIP)",
    shortLabel: "FCIP",
    description: "Francophone Community Immigration Pilot",
    icon: "🗣️",
    status: "active",
  },
  {
    value: "caregiver",
    label: "Caregiver Pathways (Caregiver)",
    shortLabel: "Caregiver",
    description: "Caregiver Pathways",
    icon: "❤️",
    status: "archived",
    archiveNote: "Caregiver and Home Care Worker pilots are closed to new applications. Existing groups stay available.",
  },
  {
    value: "startup",
    label: "Start-Up Visa (Start-Up)",
    shortLabel: "Start-Up",
    description: "Start-Up Visa",
    icon: "🚀",
    status: "archived",
    archiveNote: "Start-Up Visa intake is paused. Existing groups stay available.",
  },
  {
    value: "quebec",
    label: "Quebec Skilled Worker (Quebec)",
    shortLabel: "Quebec",
    description: "Quebec Skilled Worker (CSQ)",
    icon: "⚜️",
    status: "active",
  },
  {
    value: "self-employed",
    label: "Self-Employed Program (Self-Employed)",
    shortLabel: "Self-Employed",
    description: "Self-Employed Program",
    icon: "💼",
    status: "archived",
    archiveNote: "Self-Employed intake remains paused. Existing groups stay available.",
  },
  {
    value: "other",
    label: "Other",
    shortLabel: "Other",
    description: "Other",
    icon: "🌐",
    status: "active",
  },
];

export const ACTIVE_PR_CATEGORIES = PR_CATEGORIES.filter((category) => category.status === "active");
export const ARCHIVED_PR_CATEGORIES = PR_CATEGORIES.filter((category) => category.status === "archived");

export function isArchivedCategory(category: string): boolean {
  return PR_CATEGORIES.find((item) => item.value === category)?.status === "archived";
}

// --- Visa Offices ---
export const VISA_OFFICE_STEPS: string[] = ['PVO (Inland)', 'SVO (Inland)'];

export const VISA_OFFICES: string[] = [
  'Montreal',
  'Etobicoke',
  'Windsor',
  'Ottawa',
  'Sydney',
  'Winnipeg',
  'Edmonton',
  'Vancouver',
  'Whitehorse',
  'Calgary',
];

// --- Journey Steps ---
export const JOURNEY_STEPS: string[] = [
  "Filed PR Application",
  "Waiting AOR",
  "Received AOR",
  "AOR",
  "BIL Date",
  "ADR (If Any) / Return Date",
  "Biometrics Completed",
  "Medical Completed",
  "Medical Date (Outland)",
  "PVO (Inland)",
  "SVO (Inland)",
  "PAL",
  "Info Sharing",
  "Criminality",
  "Security",
  "Final Decision",
  "P1",
  "P2",
  "PPR",
  "ECOPR",
  "PR Card",
];

export const JOURNEY_STEP_EMOJIS: Record<string, string> = {
  "Filed PR Application": "📝",
  "Waiting AOR": "⏳",
  "Received AOR": "📬",
  "AOR": "📄",
  "BIL Date": "📋",
  "ADR (If Any) / Return Date": "📎",
  "Biometrics Completed": "🧬",
  "Medical Completed": "🩺",
  "Medical Date (Outland)": "🏥",
  "PVO (Inland)": "🔍",
  "SVO (Inland)": "📝",
  "PAL": "✈️",
  "Info Sharing": "🔗",
  "Criminality": "🔎",
  "Security": "🛡️",
  "Final Decision": "⚖️",
  "P1": "📨",
  "P2": "📩",
  "PPR": "✉️",
  "ECOPR": "🎉",
  "PR Card": "🏆",
};

// --- Group Key Helpers ---
export function buildGroupKey(category: string, month: string): string {
  return `${category}:${month}`;
}

export function getCategoryShortLabel(category: string): string {
  const cat = PR_CATEGORIES.find((c) => c.value === category);
  return cat?.shortLabel ?? category;
}

export function getCategoryLabel(category: string): string {
  const cat = PR_CATEGORIES.find((c) => c.value === category);
  return cat?.label ?? category;
}

/** Calculate the number of full days from a "YYYY-MM-DD" date string to today. */
export function daysSince(dateStr: string): number {
  const filed = new Date(dateStr);
  const today = new Date();
  return Math.floor((today.getTime() - filed.getTime()) / (1000 * 60 * 60 * 24));
}

/** Format a date string from "YYYY-MM-DD" to "dd.mm.yyyy". Returns the input unchanged for unrecognised formats. */
export function formatStepDate(date: string): string {
  const parts = date.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}.${month}.${year}`;
  }
  return date;
}