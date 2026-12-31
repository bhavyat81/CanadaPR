import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { matchPriaFaq, PRIA_FAQ } from './faq';

describe('PRia FAQ', () => {
  it('covers the core PR topics', () => {
    const ids = PRIA_FAQ.map((item) => item.id);
    for (const id of ['aor', 'biometrics', 'medicals', 'ppr', 'crs', 'ee-vs-non-ee']) {
      assert.ok(ids.includes(id), `missing ${id}`);
    }
  });

  it('matches AOR questions without inventing a date', () => {
    const hits = matchPriaFaq('When will I get my AOR?');
    assert.equal(hits[0]?.id, 'aor');
    assert.match(hits[0].answer.en, /canada\.ca|IRCC account|Timing varies/i);
    assert.doesNotMatch(hits[0].answer.en, /\b\d+\s+days\b/i);
  });

  it('returns translated answers', () => {
    const hits = matchPriaFaq('CRS score', 'fr');
    assert.equal(hits[0]?.id, 'crs');
    assert.ok(hits[0].answer.fr.length > 20);
  });
});
