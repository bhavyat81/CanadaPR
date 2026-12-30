import { allAtLeast, minClb, profileToClb } from './language';
import type {
  AbilityScores,
  CRSBreakdown,
  CRSInput,
  CanadianWorkYears,
  EducationLevel,
  LanguageProfile,
} from './types';

const AGE_NO_SPOUSE: Record<number, number> = {
  18: 99, 19: 105, 20: 110, 21: 110, 22: 110, 23: 110, 24: 110, 25: 110, 26: 110, 27: 110, 28: 110, 29: 110,
  30: 105, 31: 99, 32: 94, 33: 88, 34: 83, 35: 77, 36: 72, 37: 66, 38: 61, 39: 55, 40: 50,
  41: 39, 42: 28, 43: 17, 44: 6,
};

const AGE_SPOUSE: Record<number, number> = {
  18: 90, 19: 95, 20: 100, 21: 100, 22: 100, 23: 100, 24: 100, 25: 100, 26: 100, 27: 100, 28: 100, 29: 100,
  30: 95, 31: 90, 32: 85, 33: 80, 34: 75, 35: 70, 36: 65, 37: 60, 38: 55, 39: 50, 40: 45,
  41: 35, 42: 25, 43: 15, 44: 5,
};

const EDU_NO_SPOUSE: Record<EducationLevel, number> = {
  none: 0, secondary: 30, one_year: 90, two_year: 98, bachelors: 120, two_plus: 128, masters: 135, phd: 150,
};

const EDU_SPOUSE: Record<EducationLevel, number> = {
  none: 0, secondary: 28, one_year: 84, two_year: 91, bachelors: 112, two_plus: 119, masters: 126, phd: 140,
};

const WORK_NO_SPOUSE: Record<CanadianWorkYears, number> = {
  '0': 0, '1': 40, '2': 53, '3': 64, '4': 72, '5plus': 80,
};

const WORK_SPOUSE: Record<CanadianWorkYears, number> = {
  '0': 0, '1': 35, '2': 46, '3': 56, '4': 63, '5plus': 70,
};

const SPOUSE_EDU: Record<EducationLevel, number> = {
  none: 0, secondary: 2, one_year: 6, two_year: 7, bachelors: 8, two_plus: 9, masters: 10, phd: 10,
};

const SPOUSE_WORK: Record<CanadianWorkYears, number> = {
  '0': 0, '1': 5, '2': 7, '3': 8, '4': 9, '5plus': 10,
};

const HIGH_WAGE_POINTS = { none: 0, '1.3': 20, '1.5': 40, '2': 70 } as const;
const JOB_OFFER_POINTS = { none: 0, not_high_wage: 0, '1.3': 50, '1.5': 70, '2': 100 } as const;

function agePoints(age: number, withSpouse: boolean): number {
  if (age < 18 || age >= 45) return 0;
  return (withSpouse ? AGE_SPOUSE : AGE_NO_SPOUSE)[age] ?? 0;
}

function firstLanguageAbilityPoints(clb: number, withSpouse: boolean): number {
  if (clb < 4) return 0;
  if (clb <= 5) return 6;
  if (clb === 6) return withSpouse ? 8 : 9;
  if (clb === 7) return withSpouse ? 16 : 17;
  if (clb === 8) return withSpouse ? 22 : 23;
  if (clb === 9) return withSpouse ? 29 : 31;
  return withSpouse ? 32 : 34;
}

function secondLanguageAbilityPoints(clb: number): number {
  if (clb <= 4) return 0;
  if (clb <= 6) return 1;
  if (clb <= 8) return 3;
  return 6;
}

function spouseLanguageAbilityPoints(clb: number): number {
  if (clb <= 4) return 0;
  if (clb <= 6) return 1;
  if (clb <= 8) return 3;
  return 5;
}

function sumAbilities(scores: AbilityScores, pointsFor: (clb: number) => number): number {
  return pointsFor(scores.speaking) + pointsFor(scores.listening) + pointsFor(scores.reading) + pointsFor(scores.writing);
}

function educationTransferBand(education: EducationLevel): 0 | 1 | 2 {
  if (education === 'none' || education === 'secondary') return 0;
  if (education === 'one_year' || education === 'two_year' || education === 'bachelors') return 1;
  return 2;
}

function languageBand(scores: AbilityScores): 0 | 7 | 9 {
  if (allAtLeast(scores, 9)) return 9;
  if (allAtLeast(scores, 7)) return 7;
  return 0;
}

function educationLanguagePoints(education: EducationLevel, scores: AbilityScores): number {
  const band = educationTransferBand(education);
  const lang = languageBand(scores);
  if (band === 0 || lang === 0) return 0;
  if (band === 1) return lang === 9 ? 25 : 13;
  return lang === 9 ? 50 : 25;
}

function educationWorkPoints(education: EducationLevel, years: CanadianWorkYears): number {
  const band = educationTransferBand(education);
  if (band === 0 || years === '0') return 0;
  const twoPlus = years !== '1';
  if (band === 1) return twoPlus ? 25 : 13;
  return twoPlus ? 50 : 25;
}

function foreignLanguagePoints(years: CRSInput['foreignWorkYears'], scores: AbilityScores): number {
  const lang = languageBand(scores);
  if (years === '0' || lang === 0) return 0;
  if (years === '1to2') return lang === 9 ? 25 : 13;
  return lang === 9 ? 50 : 25;
}

function foreignWorkPoints(foreign: CRSInput['foreignWorkYears'], canadian: CanadianWorkYears): number {
  if (foreign === '0' || canadian === '0') return 0;
  const twoPlus = canadian !== '1';
  if (foreign === '1to2') return twoPlus ? 25 : 13;
  return twoPlus ? 50 : 25;
}

function certificatePoints(hasCertificate: boolean, scores: AbilityScores): number {
  if (!hasCertificate) return 0;
  if (allAtLeast(scores, 7)) return 50;
  if (allAtLeast(scores, 5)) return 25;
  return 0;
}

function frenchPoints(first: LanguageProfile, firstClb: AbilityScores, second: LanguageProfile | null, secondClb: AbilityScores | null): number {
  const french = first.language === 'french' ? firstClb : second?.language === 'french' ? secondClb : null;
  if (!french || !allAtLeast(french, 7)) return 0;
  const english = first.language === 'english' ? firstClb : second?.language === 'english' ? secondClb : null;
  if (!english || minClb(english) <= 4) return 25;
  if (allAtLeast(english, 5)) return 50;
  return 0;
}

export function calculateCRS(input: CRSInput): CRSBreakdown {
  const withSpouse = input.withSpouse;
  const firstClb = profileToClb(input.firstLanguage);
  const secondClb = input.secondLanguage ? profileToClb(input.secondLanguage) : null;

  const age = agePoints(input.age, withSpouse);
  const education = (withSpouse ? EDU_SPOUSE : EDU_NO_SPOUSE)[input.education];
  const firstLanguage = sumAbilities(firstClb, (clb) => firstLanguageAbilityPoints(clb, withSpouse));
  const secondLanguage = secondClb
    ? Math.min(sumAbilities(secondClb, secondLanguageAbilityPoints), withSpouse ? 22 : 24)
    : 0;

  const canadianWorkLength = (withSpouse ? WORK_SPOUSE : WORK_NO_SPOUSE)[input.canadianWorkYears];
  const highWageExperience =
    input.canadianWorkYears === '0' ? 0 : HIGH_WAGE_POINTS[input.highWageExperience];
  const canadianWorkTotal = canadianWorkLength + highWageExperience;
  const jobOffer = JOB_OFFER_POINTS[input.jobOffer];
  const labourMarket = Math.max(canadianWorkTotal, jobOffer);
  const labourMarketSource =
    labourMarket === 0 ? 'none' : jobOffer > canadianWorkTotal ? 'job_offer' : 'canadian_work';

  let spouseEducation = 0;
  let spouseLanguage = 0;
  let spouseWork = 0;
  if (withSpouse) {
    spouseEducation = SPOUSE_EDU[input.spouseEducation];
    spouseWork = SPOUSE_WORK[input.spouseCanadianWorkYears];
    if (input.spouseLanguage) {
      spouseLanguage = Math.min(sumAbilities(profileToClb(input.spouseLanguage), spouseLanguageAbilityPoints), 20);
    }
  }
  const spouseTotal = Math.min(spouseEducation + spouseLanguage + spouseWork, 40);

  const transferEducation = Math.min(
    50,
    educationLanguagePoints(input.education, firstClb) + educationWorkPoints(input.education, input.canadianWorkYears)
  );
  const transferForeign = Math.min(
    50,
    foreignLanguagePoints(input.foreignWorkYears, firstClb) + foreignWorkPoints(input.foreignWorkYears, input.canadianWorkYears)
  );
  const transferCertificate = certificatePoints(input.certificateOfQualification, firstClb);
  const transferTotal = Math.min(100, transferEducation + transferForeign + transferCertificate);

  const sibling = input.siblingInCanada ? 15 : 0;
  const french = frenchPoints(input.firstLanguage, firstClb, input.secondLanguage, secondClb);
  const canadianEducation = input.canadianEducation === 'three_plus' ? 30 : input.canadianEducation === 'one_or_two' ? 15 : 0;
  const provincialNomination = input.provincialNomination ? 600 : 0;
  const additionalTotal = Math.min(600, sibling + french + canadianEducation + provincialNomination);

  const coreTotal = age + education + firstLanguage + secondLanguage + labourMarket;
  const total = Math.min(1270, coreTotal + spouseTotal + transferTotal + additionalTotal);

  return {
    age,
    education,
    firstLanguage,
    secondLanguage,
    labourMarket,
    labourMarketSource,
    canadianWorkLength,
    highWageExperience,
    jobOffer,
    spouseEducation,
    spouseLanguage,
    spouseWork,
    spouseTotal,
    transferEducation,
    transferForeign,
    transferCertificate,
    transferTotal,
    sibling,
    french,
    canadianEducation,
    provincialNomination,
    additionalTotal,
    coreTotal,
    total,
  };
}

export const CRS_DISCLAIMER = 'Estimate only, not legal advice. Verify on canada.ca.';
