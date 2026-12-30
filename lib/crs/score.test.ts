import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { scoreToClb } from './language';
import { calculateCRS } from './score';
import type { CRSInput, LanguageProfile } from './types';

const clb = (level: number, language: 'english' | 'french' = 'english'): LanguageProfile => ({
  language,
  test: 'CLB',
  scores: { speaking: level, listening: level, reading: level, writing: level },
});

function base(overrides: Partial<CRSInput> = {}): CRSInput {
  return {
    withSpouse: false,
    age: 29,
    education: 'bachelors',
    firstLanguage: clb(9),
    secondLanguage: null,
    canadianWorkYears: '0',
    highWageExperience: 'none',
    foreignWorkYears: '0',
    jobOffer: 'none',
    certificateOfQualification: false,
    spouseEducation: 'none',
    spouseCanadianWorkYears: '0',
    spouseLanguage: null,
    provincialNomination: false,
    siblingInCanada: false,
    canadianEducation: 'none',
    ...overrides,
  };
}

describe('language conversion', () => {
  it('maps IELTS General Training scores to CLB', () => {
    assert.equal(scoreToClb('IELTS', 'speaking', 6), 7);
    assert.equal(scoreToClb('IELTS', 'listening', 8), 9);
    assert.equal(scoreToClb('IELTS', 'reading', 7), 9);
    assert.equal(scoreToClb('IELTS', 'writing', 7.5), 10);
    assert.equal(scoreToClb('IELTS', 'listening', 6), 7);
  });

  it('maps CELPIP, PTE Core, TEF and TCF scores to CLB', () => {
    assert.equal(scoreToClb('CELPIP', 'speaking', 9), 9);
    assert.equal(scoreToClb('PTE', 'reading', 78), 9);
    assert.equal(scoreToClb('TEF', 'speaking', 371), 9);
    assert.equal(scoreToClb('TCF', 'listening', 503), 8);
  });
});

describe('CRS scoring', () => {
  it('scores a single applicant with a bachelor degree and CLB 9', () => {
    const result = calculateCRS(base());
    assert.equal(result.age, 110);
    assert.equal(result.education, 120);
    assert.equal(result.firstLanguage, 124);
    assert.equal(result.transferEducation, 25);
    assert.equal(result.total, 379);
  });

  it('scores a single applicant with Canadian study, work, and a sibling', () => {
    const result = calculateCRS(base({
      age: 30,
      education: 'masters',
      firstLanguage: clb(10),
      canadianWorkYears: '3',
      foreignWorkYears: '3plus',
      siblingInCanada: true,
      canadianEducation: 'three_plus',
    }));
    assert.equal(result.age, 105);
    assert.equal(result.education, 135);
    assert.equal(result.firstLanguage, 136);
    assert.equal(result.labourMarket, 64);
    assert.equal(result.transferTotal, 100);
    assert.equal(result.additionalTotal, 45);
    assert.equal(result.total, 585);
  });

  it('scores an accompanying spouse and caps second-language points', () => {
    const result = calculateCRS(base({
      withSpouse: true,
      age: 28,
      firstLanguage: clb(8),
      secondLanguage: clb(10, 'french'),
      spouseEducation: 'bachelors',
      spouseCanadianWorkYears: '1',
      spouseLanguage: clb(7),
    }));
    assert.equal(result.age, 100);
    assert.equal(result.education, 112);
    assert.equal(result.firstLanguage, 88);
    assert.equal(result.secondLanguage, 22);
    assert.equal(result.spouseTotal, 25);
    assert.equal(result.transferEducation, 13);
    assert.equal(result.french, 50);
    assert.equal(result.total, 410);
  });

  it('awards 600 for a provincial nomination and caps additional points', () => {
    const result = calculateCRS(base({
      provincialNomination: true,
      siblingInCanada: true,
      canadianEducation: 'three_plus',
    }));
    assert.equal(result.additionalTotal, 600);
    assert.equal(result.total, 979);
  });

  it('uses the higher of Canadian work or a high-wage job offer, and ignores the removed arranged-employment points', () => {
    const work = calculateCRS(base({
      canadianWorkYears: '1',
      highWageExperience: '1.3',
      jobOffer: 'none',
    }));
    assert.equal(work.labourMarket, 60);
    assert.equal(work.labourMarketSource, 'canadian_work');

    const offer = calculateCRS(base({
      canadianWorkYears: '1',
      highWageExperience: '1.3',
      jobOffer: '2',
    }));
    assert.equal(offer.jobOffer, 100);
    assert.equal(offer.labourMarket, 100);
    assert.equal(offer.labourMarketSource, 'job_offer');

    const oldOffer = calculateCRS(base({ jobOffer: 'not_high_wage' }));
    assert.equal(oldOffer.jobOffer, 0);
    assert.equal(oldOffer.labourMarket, 0);
  });

  it('reaches the 1,270 maximum for a nominated single applicant', () => {
    const result = calculateCRS(base({
      education: 'phd',
      firstLanguage: clb(10),
      secondLanguage: clb(9, 'french'),
      canadianWorkYears: '5plus',
      highWageExperience: '2',
      foreignWorkYears: '3plus',
      provincialNomination: true,
      siblingInCanada: true,
      canadianEducation: 'three_plus',
    }));
    assert.equal(result.coreTotal, 570);
    assert.equal(result.transferTotal, 100);
    assert.equal(result.additionalTotal, 600);
    assert.equal(result.total, 1270);
  });
});
