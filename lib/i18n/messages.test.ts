import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MESSAGES, translate, type Lang } from './messages';

describe('i18n dictionaries', () => {
  it('keeps the same keys in every language', () => {
    const keys = Object.keys(MESSAGES.en).sort();
    for (const lang of ['hi', 'pa', 'fr'] as Lang[]) {
      assert.deepEqual(Object.keys(MESSAGES[lang]).sort(), keys);
    }
  });

  it('interpolates remaining message counts', () => {
    assert.equal(translate('en', 'dailyRemaining', { count: 4 }), '4 free messages left today');
    assert.match(translate('fr', 'dailyRemaining', { count: 4 }), /4/);
  });
});
