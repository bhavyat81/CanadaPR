import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_BUILD_NUMBER,
  MANAGE_SUBSCRIPTIONS_ITMS,
  REPORT_REASONS,
} from './appVersion';
import { mergeFaqOverrides, PRIA_FAQ } from './pria/faq';

describe('1.3.0 build 11 helpers', () => {
  it('uses build 11 and Apple subscription management', () => {
    assert.equal(APP_BUILD_NUMBER, '11');
    assert.equal(MANAGE_SUBSCRIPTIONS_ITMS, 'itms-apps://apps.apple.com/account/subscriptions');
  });

  it('uses the required report reasons', () => {
    assert.deepEqual([...REPORT_REASONS], ['spam', 'abuse', 'scam', 'other']);
  });

  it('lets admin FAQ overrides replace a curated answer', () => {
    const merged = mergeFaqOverrides([{
      id: 'aor',
      question_en: 'What is an AOR?',
      answer_en: 'Updated AOR answer from admin.',
    }]);
    const aor = merged.find((item) => item.id === 'aor');
    assert.equal(aor?.answer.en, 'Updated AOR answer from admin.');
    assert.equal(merged.length, PRIA_FAQ.length);
  });
});
