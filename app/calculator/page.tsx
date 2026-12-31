'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { fetchWithFallback } from '@/lib/fetchWithFallback';
import { calculateCRS, CRS_DISCLAIMER } from '@/lib/crs/score';
import { emptyScores, profileToClb, TEST_OPTIONS } from '@/lib/crs/language';
import {
  EDUCATION_OPTIONS,
  type AbilityScores,
  type CRSInput,
  type CanadianEducation,
  type CanadianWorkYears,
  type EducationLevel,
  type ForeignWorkYears,
  type HighWageLevel,
  type JobOfferLevel,
  type LanguageProfile,
  type LanguageTest,
  type OfficialLanguage,
} from '@/lib/crs/types';

const STEPS = ['Status', 'Profile', 'Language', 'Work', 'Extras', 'Result'];

const AGE_OPTIONS = Array.from({ length: 27 }, (_, i) => 18 + i);

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-gray-500 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

const selectClass =
  'w-full min-h-[48px] rounded-xl border border-gray-200 bg-white px-3 text-[16px] text-gray-900';

function ScoreInputs({
  scores,
  onChange,
  test,
}: {
  scores: AbilityScores;
  onChange: (next: AbilityScores) => void;
  test: LanguageTest;
}) {
  const step = test === 'IELTS' ? 0.5 : 1;
  return (
    <div className="grid grid-cols-2 gap-3">
      {(['speaking', 'listening', 'reading', 'writing'] as const).map((ability) => (
        <Field key={ability} label={ability[0].toUpperCase() + ability.slice(1)}>
          <input
            type="number"
            inputMode="decimal"
            step={step}
            min={0}
            value={scores[ability] || ''}
            onChange={(e) => onChange({ ...scores, [ability]: Number(e.target.value) })}
            className={selectClass}
          />
        </Field>
      ))}
    </div>
  );
}

function CalculatorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStepState] = useState(0);
  const setStep = (value: number | ((current: number) => number)) => {
    setStepState((current) => {
      const next = typeof value === 'function' ? value(current) : value;
      router.replace(`/calculator/?step=${next}`);
      return next;
    });
  };
  const [marital, setMarital] = useState<'single' | 'accompanying' | 'not_accompanying' | 'canadian'>('single');
  const [age, setAge] = useState(29);
  const [education, setEducation] = useState<EducationLevel>('bachelors');
  const [firstLang, setFirstLang] = useState<OfficialLanguage>('english');
  const [firstTest, setFirstTest] = useState<LanguageTest>('IELTS');
  const [firstScores, setFirstScores] = useState<AbilityScores>(emptyScores());
  const [hasSecond, setHasSecond] = useState(false);
  const [secondTest, setSecondTest] = useState<LanguageTest>('TEF');
  const [secondScores, setSecondScores] = useState<AbilityScores>(emptyScores());
  const [canadianWorkYears, setCanadianWorkYears] = useState<CanadianWorkYears>('0');
  const [highWageExperience, setHighWageExperience] = useState<HighWageLevel>('none');
  const [foreignWorkYears, setForeignWorkYears] = useState<ForeignWorkYears>('0');
  const [jobOffer, setJobOffer] = useState<JobOfferLevel>('none');
  const [certificate, setCertificate] = useState(false);
  const [spouseEducation, setSpouseEducation] = useState<EducationLevel>('bachelors');
  const [spouseWork, setSpouseWork] = useState<CanadianWorkYears>('0');
  const [spouseTest, setSpouseTest] = useState<LanguageTest>('IELTS');
  const [spouseScores, setSpouseScores] = useState<AbilityScores>(emptyScores());
  const [spouseLanguage, setSpouseLanguage] = useState<OfficialLanguage>('english');
  const [nomination, setNomination] = useState(false);
  const [sibling, setSibling] = useState(false);
  const [canadianEducation, setCanadianEducation] = useState<CanadianEducation>('none');
  const [latestDraw, setLatestDraw] = useState<{ crs: number; name: string; date: string } | null>(null);

  const withSpouse = marital === 'accompanying';
  const secondLang: OfficialLanguage = firstLang === 'english' ? 'french' : 'english';

  const input: CRSInput = useMemo(() => {
    const firstLanguage: LanguageProfile = { language: firstLang, test: firstTest, scores: firstScores };
    const secondLanguage = hasSecond ? { language: secondLang, test: secondTest, scores: secondScores } : null;
    return {
      withSpouse,
      age,
      education,
      firstLanguage,
      secondLanguage,
      canadianWorkYears,
      highWageExperience,
      foreignWorkYears,
      jobOffer,
      certificateOfQualification: certificate,
      spouseEducation,
      spouseCanadianWorkYears: spouseWork,
      spouseLanguage: withSpouse ? { language: spouseLanguage, test: spouseTest, scores: spouseScores } : null,
      provincialNomination: nomination,
      siblingInCanada: sibling,
      canadianEducation,
    };
  }, [
    withSpouse, age, education, firstLang, firstTest, firstScores, hasSecond, secondLang, secondTest, secondScores,
    canadianWorkYears, highWageExperience, foreignWorkYears, jobOffer, certificate, spouseEducation, spouseWork,
    spouseLanguage, spouseTest, spouseScores, nomination, sibling, canadianEducation,
  ]);

  const result = step === 5 ? calculateCRS(input) : null;
  const firstClb = profileToClb({ language: firstLang, test: firstTest, scores: firstScores });

  useEffect(() => {
    const fromUrl = Number(searchParams.get('step') || '0');
    if (!Number.isNaN(fromUrl)) setStepState(Math.min(5, Math.max(0, fromUrl)));
  }, [searchParams]);

  useEffect(() => {
    fetchWithFallback('https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_123_en.json', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        const round = data?.rounds?.[0];
        const crs = Number(round?.drawCRS ?? round?.DrawCRS);
        if (!Number.isNaN(crs) && crs > 0) {
          setLatestDraw({
            crs,
            name: round.drawName ?? round.DrawName ?? 'Express Entry',
            date: round.drawDate ?? round.DrawDateFull ?? round.DrawDate ?? '',
          });
        }
      })
      .catch(() => {});
  }, []);

  const canContinue = () => {
    if (step === 2) {
      return Object.values(firstScores).every((value) => value > 0);
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-[calc(96px+env(safe-area-inset-bottom))] page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button type="button" onClick={() => router.push('/welcome/')} className="min-h-[44px] text-red-600 font-semibold">← Back</button>
        <div>
          <p className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">EXPRESS ENTRY</p>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">CRS calculator</h1>
          <p className="text-[14px] text-gray-500 mt-1">Step {Math.min(step + 1, 6)} of 6 · {STEPS[step]}</p>
        </div>

        <div className="h-1.5 rounded-full bg-white overflow-hidden">
          <div className="h-full bg-red-600 transition-all" style={{ width: `${((step + 1) / 6) * 100}%` }} />
        </div>

        {step === 0 && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-3">
            <h2 className="text-[18px] font-bold">Marital status</h2>
            {[
              ['single', 'Single, or no accompanying partner'],
              ['accompanying', 'Spouse or partner coming with me'],
              ['not_accompanying', 'Spouse or partner not coming to Canada'],
              ['canadian', 'Spouse or partner is a Canadian citizen or PR'],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setMarital(value as typeof marital)}
                className={`w-full min-h-[52px] rounded-xl px-4 text-left text-[15px] font-medium border ${
                  marital === value ? 'border-red-600 bg-red-50 text-red-700' : 'border-gray-100 bg-[#F4F6F6]'
                }`}
              >
                {label}
              </button>
            ))}
            <p className="text-[13px] text-gray-500">If your partner is not coming, or is already a citizen or permanent resident, IRCC scores you as a single applicant.</p>
          </section>
        )}

        {step === 1 && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-4">
            <Field label="Age">
              <select className={selectClass} value={age} onChange={(e) => setAge(Number(e.target.value))}>
                {AGE_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
                <option value={17}>17 or younger</option>
                <option value={45}>45 or older</option>
              </select>
            </Field>
            <Field label="Highest education">
              <select className={selectClass} value={education} onChange={(e) => setEducation(e.target.value as EducationLevel)}>
                {EDUCATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Field>
          </section>
        )}

        {step === 2 && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-4">
            <Field label="First official language">
              <select
                className={selectClass}
                value={firstLang}
                onChange={(e) => {
                  const next = e.target.value as OfficialLanguage;
                  setFirstLang(next);
                  setFirstTest(next === 'english' ? 'IELTS' : 'TEF');
                  setSecondTest(next === 'english' ? 'TEF' : 'IELTS');
                }}
              >
                <option value="english">English</option>
                <option value="french">French</option>
              </select>
            </Field>
            <Field label="Language test">
              <select className={selectClass} value={firstTest} onChange={(e) => setFirstTest(e.target.value as LanguageTest)}>
                {TEST_OPTIONS[firstLang].map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Field>
            <ScoreInputs scores={firstScores} onChange={setFirstScores} test={firstTest} />
            <p className="text-[13px] text-gray-500">
              Converted CLB: speaking {firstClb.speaking || '—'}, listening {firstClb.listening || '—'}, reading {firstClb.reading || '—'}, writing {firstClb.writing || '—'}.
            </p>
            <label className="flex items-center gap-3 min-h-[44px] text-[15px]">
              <input type="checkbox" checked={hasSecond} onChange={(e) => setHasSecond(e.target.checked)} className="accent-red-600" />
              I also have {secondLang === 'french' ? 'French' : 'English'} test results
            </label>
            {hasSecond && (
              <>
                <Field label="Second language test">
                  <select className={selectClass} value={secondTest} onChange={(e) => setSecondTest(e.target.value as LanguageTest)}>
                    {TEST_OPTIONS[secondLang].map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </Field>
                <ScoreInputs scores={secondScores} onChange={setSecondScores} test={secondTest} />
              </>
            )}
          </section>
        )}

        {step === 3 && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-4">
            <Field label="Canadian skilled work experience">
              <select className={selectClass} value={canadianWorkYears} onChange={(e) => setCanadianWorkYears(e.target.value as CanadianWorkYears)}>
                <option value="0">None or less than 1 year</option>
                <option value="1">1 year</option>
                <option value="2">2 years</option>
                <option value="3">3 years</option>
                <option value="4">4 years</option>
                <option value="5plus">5 years or more</option>
              </select>
            </Field>
            <Field label="High-wage Canadian work experience">
              <select className={selectClass} value={highWageExperience} onChange={(e) => setHighWageExperience(e.target.value as HighWageLevel)}>
                <option value="none">None</option>
                <option value="1.3">At least 12 months at 1.3× median wage</option>
                <option value="1.5">At least 12 months at 1.5× median wage</option>
                <option value="2">At least 12 months at 2× median wage</option>
              </select>
            </Field>
            <Field label="Foreign skilled work experience">
              <select className={selectClass} value={foreignWorkYears} onChange={(e) => setForeignWorkYears(e.target.value as ForeignWorkYears)}>
                <option value="0">None</option>
                <option value="1to2">1 or 2 years</option>
                <option value="3plus">3 years or more</option>
              </select>
            </Field>
            <Field label="Valid high-wage job offer">
              <select className={selectClass} value={jobOffer} onChange={(e) => setJobOffer(e.target.value as JobOfferLevel)}>
                <option value="none">No job offer</option>
                <option value="not_high_wage">Job offer that is not high-wage</option>
                <option value="1.3">High-wage offer at 1.3× median</option>
                <option value="1.5">High-wage offer at 1.5× median</option>
                <option value="2">High-wage offer at 2× median</option>
              </select>
            </Field>
            <p className="text-[13px] text-gray-500">IRCC awards either Canadian work points or a high-wage job offer, whichever is higher. The older arranged-employment points are not used.</p>
            <label className="flex items-center gap-3 min-h-[44px] text-[15px]">
              <input type="checkbox" checked={certificate} onChange={(e) => setCertificate(e.target.checked)} className="accent-red-600" />
              Certificate of qualification in a trade
            </label>
          </section>
        )}

        {step === 4 && (
          <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-4">
            {withSpouse && (
              <>
                <h2 className="text-[18px] font-bold">Spouse or partner</h2>
                <Field label="Spouse education">
                  <select className={selectClass} value={spouseEducation} onChange={(e) => setSpouseEducation(e.target.value as EducationLevel)}>
                    {EDUCATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </Field>
                <Field label="Spouse Canadian work experience">
                  <select className={selectClass} value={spouseWork} onChange={(e) => setSpouseWork(e.target.value as CanadianWorkYears)}>
                    <option value="0">None or less than 1 year</option>
                    <option value="1">1 year</option>
                    <option value="2">2 years</option>
                    <option value="3">3 years</option>
                    <option value="4">4 years</option>
                    <option value="5plus">5 years or more</option>
                  </select>
                </Field>
                <Field label="Spouse language">
                  <select
                    className={selectClass}
                    value={spouseLanguage}
                    onChange={(e) => {
                      const next = e.target.value as OfficialLanguage;
                      setSpouseLanguage(next);
                      setSpouseTest(next === 'english' ? 'IELTS' : 'TEF');
                    }}
                  >
                    <option value="english">English</option>
                    <option value="french">French</option>
                  </select>
                </Field>
                <Field label="Spouse language test">
                  <select className={selectClass} value={spouseTest} onChange={(e) => setSpouseTest(e.target.value as LanguageTest)}>
                    {TEST_OPTIONS[spouseLanguage].map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </Field>
                <ScoreInputs scores={spouseScores} onChange={setSpouseScores} test={spouseTest} />
              </>
            )}
            <h2 className="text-[18px] font-bold">Additional points</h2>
            <label className="flex items-center gap-3 min-h-[44px] text-[15px]">
              <input type="checkbox" checked={nomination} onChange={(e) => setNomination(e.target.checked)} className="accent-red-600" />
              Provincial or territorial nomination
            </label>
            <label className="flex items-center gap-3 min-h-[44px] text-[15px]">
              <input type="checkbox" checked={sibling} onChange={(e) => setSibling(e.target.checked)} className="accent-red-600" />
              Brother or sister in Canada who is a citizen or PR
            </label>
            <Field label="Canadian post-secondary education">
              <select className={selectClass} value={canadianEducation} onChange={(e) => setCanadianEducation(e.target.value as CanadianEducation)}>
                <option value="none">None</option>
                <option value="one_or_two">Credential of 1 or 2 years</option>
                <option value="three_plus">Credential of 3 years or longer</option>
              </select>
            </Field>
          </section>
        )}

        {step === 5 && result && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-[#B3121C] text-white p-5 shadow-sm">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70">ESTIMATED CRS SCORE</p>
              <p className="text-[56px] leading-none font-bold mt-2">{result.total}</p>
              <div className="w-10 h-0.5 bg-[#EB2D37] mt-3" />
              <p className="text-[14px] text-white/80 mt-3">Out of 1,270 under the current IRCC grid.</p>
            </section>

            <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm space-y-2">
              <h2 className="text-[18px] font-bold mb-2">Breakdown</h2>
              {[
                ['Age', result.age],
                ['Education', result.education],
                ['First official language', result.firstLanguage],
                ['Second official language', result.secondLanguage],
                ['Labour market integration', result.labourMarket],
                ['Spouse factors', result.spouseTotal],
                ['Skill transferability', result.transferTotal],
                ['Additional points', result.additionalTotal],
              ].map(([label, points]) => (
                <div key={String(label)} className="flex justify-between text-[15px] py-1 border-b border-gray-50 last:border-0">
                  <span className="text-gray-600">{label}</span>
                  <span className="font-semibold">{points}</span>
                </div>
              ))}
              {result.labourMarketSource === 'job_offer' && (
                <p className="text-[13px] text-gray-500 pt-2">Labour market points came from the high-wage job offer, which scored higher than Canadian work experience.</p>
              )}
            </section>

            {latestDraw && (
              <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] shadow-sm">
                <p className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">LATEST EXPRESS ENTRY DRAW</p>
                <p className="text-[16px] font-semibold mt-1">{latestDraw.name}</p>
                <p className="text-[14px] text-gray-500">{latestDraw.date}</p>
                <p className="text-[28px] font-bold text-red-600 mt-2">{latestDraw.crs}</p>
                <p className="text-[14px] text-gray-600 mt-1">
                  {result.total >= latestDraw.crs
                    ? 'Your estimate is at or above this cutoff.'
                    : `${latestDraw.crs - result.total} points below this cutoff.`}
                </p>
              </section>
            )}

            <p className="text-[13px] text-gray-500 text-center px-2">{CRS_DISCLAIMER}</p>
          </div>
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <button onClick={() => setStep((value) => value - 1)} className="flex-1 min-h-[48px] rounded-full bg-white border border-gray-200 font-semibold">
              Back
            </button>
          )}
          {step < 5 && (
            <button
              disabled={!canContinue()}
              onClick={() => setStep((value) => value + 1)}
              className="flex-1 min-h-[48px] rounded-full bg-red-600 text-white font-semibold disabled:opacity-50"
            >
              {step === 4 ? 'See my score' : 'Continue'}
            </button>
          )}
          {step === 5 && (
            <button onClick={() => setStep(0)} className="flex-1 min-h-[48px] rounded-full bg-red-600 text-white font-semibold">
              Start over
            </button>
          )}
        </div>

        {step < 5 && <p className="text-[12px] text-gray-400 text-center">{CRS_DISCLAIMER}</p>}
      </div>
    </div>
  );
}

export default function CalculatorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900" />}>
      <CalculatorInner />
    </Suspense>
  );
}
