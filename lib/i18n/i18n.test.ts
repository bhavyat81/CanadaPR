import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { en } from './en';
import { hi } from './hi';
import { pa } from './pa';
import { fr } from './fr';

describe('i18n catalogs', () => {
  it('keeps Hindi, Punjabi, and French keys aligned with English', () => {
    const keys = Object.keys(en);
    for (const catalog of [hi, pa, fr]) {
      assert.deepEqual(Object.keys(catalog).sort(), keys.sort());
      for (const key of keys) {
        assert.ok(String(catalog[key as keyof typeof en]).trim().length > 0, `empty ${key}`);
      }
    }
  });
});
