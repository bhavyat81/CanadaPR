import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { friendlyPurchaseError, isPurchaseCancelled, withTimeout, PURCHASES_UNAVAILABLE } from './purchaseErrors';

describe('purchase helpers', () => {
  it('treats user cancellation as silent', () => {
    assert.equal(isPurchaseCancelled({ userCancelled: true }), true);
    assert.equal(friendlyPurchaseError({ userCancelled: true }), null);
  });

  it('maps timeouts and empty-store failures to the friendly message', async () => {
    await assert.rejects(() => withTimeout(new Promise(() => undefined), 20), { message: PURCHASES_UNAVAILABLE });
    assert.equal(friendlyPurchaseError(new Error('store failed')), PURCHASES_UNAVAILABLE);
  });
});
