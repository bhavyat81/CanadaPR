import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRIA_DISCLAIMER } from '../disclaimer';
import { answerFromKnowledge, findFaq } from './answer';
import { PRIA_FAQ } from './faq';

describe('PRia knowledge base', () => {
  it('answers AOR from the curated FAQ', () => {
    const reply = answerFromKnowledge('What is AOR?', 'en');
    assert.equal(reply.matchedId, 'aor');
    assert.match(reply.text, /Acknowledgement of Receipt/);
    assert.equal(reply.disclaimer, PRIA_DISCLAIMER);
  });

  it('deep-links CRS questions to the calculator', () => {
    const reply = answerFromKnowledge('How do I estimate my CRS score?', 'en');
    assert.equal(reply.route, '/calculator/');
  });

  it('keeps official canada.ca links on immigration answers', () => {
    const item = findFaq('biometrics', 'en');
    assert.ok(item?.links?.some((link) => link.href.includes('canada.ca')));
  });

  it('has Hindi, Punjabi, and French copy for every FAQ', () => {
    for (const item of PRIA_FAQ) {
      for (const lang of ['en', 'hi', 'pa', 'fr'] as const) {
        assert.ok(item.question[lang]);
        assert.ok(item.answer[lang]);
      }
    }
  });
});
