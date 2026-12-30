export type EducationLevel =
  | 'none'
  | 'secondary'
  | 'one_year'
  | 'two_year'
  | 'bachelors'
  | 'two_plus'
  | 'masters'
  | 'phd';

export type CanadianWorkYears = '0' | '1' | '2' | '3' | '4' | '5plus';
export type ForeignWorkYears = '0' | '1to2' | '3plus';
export type HighWageLevel = 'none' | '1.3' | '1.5' | '2';
export type JobOfferLevel = 'none' | 'not_high_wage' | '1.3' | '1.5' | '2';
export type CanadianEducation = 'none' | 'one_or_two' | 'three_plus';
export type OfficialLanguage = 'english' | 'french';
export type LanguageTest = 'CELPIP' | 'IELTS' | 'PTE' | 'TEF' | 'TCF' | 'CLB';

export interface AbilityScores {
  speaking: number;
  listening: number;
  reading: number;
  writing: number;
}

export interface LanguageProfile {
  language: OfficialLanguage;
  test: LanguageTest;
  scores: AbilityScores;
}

export interface CRSInput {
  /** True when a spouse or common-law partner is accompanying the applicant and is not a Canadian citizen or permanent resident. */
  withSpouse: boolean;
  age: number;
  education: EducationLevel;
  firstLanguage: LanguageProfile;
  secondLanguage: LanguageProfile | null;
  canadianWorkYears: CanadianWorkYears;
  highWageExperience: HighWageLevel;
  foreignWorkYears: ForeignWorkYears;
  jobOffer: JobOfferLevel;
  certificateOfQualification: boolean;
  spouseEducation: EducationLevel;
  spouseCanadianWorkYears: CanadianWorkYears;
  spouseLanguage: LanguageProfile | null;
  provincialNomination: boolean;
  siblingInCanada: boolean;
  canadianEducation: CanadianEducation;
}

export interface CRSBreakdown {
  age: number;
  education: number;
  firstLanguage: number;
  secondLanguage: number;
  labourMarket: number;
  labourMarketSource: 'canadian_work' | 'job_offer' | 'none';
  canadianWorkLength: number;
  highWageExperience: number;
  jobOffer: number;
  spouseEducation: number;
  spouseLanguage: number;
  spouseWork: number;
  spouseTotal: number;
  transferEducation: number;
  transferForeign: number;
  transferCertificate: number;
  transferTotal: number;
  sibling: number;
  french: number;
  canadianEducation: number;
  provincialNomination: number;
  additionalTotal: number;
  coreTotal: number;
  total: number;
}

export const EDUCATION_OPTIONS: { value: EducationLevel; label: string }[] = [
  { value: 'none', label: 'Less than secondary school' },
  { value: 'secondary', label: 'Secondary diploma (high school)' },
  { value: 'one_year', label: 'One-year post-secondary program' },
  { value: 'two_year', label: 'Two-year post-secondary program' },
  { value: 'bachelors', label: "Bachelor's degree or 3+ year program" },
  { value: 'two_plus', label: 'Two or more credentials, one of them 3+ years' },
  { value: 'masters', label: "Master's or professional degree" },
  { value: 'phd', label: 'Doctoral degree (PhD)' },
];
