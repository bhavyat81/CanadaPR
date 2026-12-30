import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APP_VERSION } from './appVersion';
import { FREE_DAILY_MESSAGE_LIMIT, GIFT_PRODUCT_ID, PREMIUM_PRODUCT_ID, remainingFreeMessages } from './premium';

describe('premium constants', () => {
  it('uses the App Store product ids from the 1.3.0 plan', () => {
    assert.equal(PREMIUM_PRODUCT_ID, 'com.bhavyat.canadapr.premium.monthly');
    assert.equal(GIFT_PRODUCT_ID, 'com.bhavyat.canadapr.premium.gift.month');
    assert.equal(APP_VERSION, '1.3.0');
    assert.equal(FREE_DAILY_MESSAGE_LIMIT, 100);
  });

  it('counts remaining free messages', () => {
    assert.equal(
      remainingFreeMessages({
        isPremium: false,
        source: null,
        expiresAt: null,
        productId: null,
        dailyUsed: 97,
        dailyLimit: 100,
      }),
      3
    );
    assert.equal(
      remainingFreeMessages({
        isPremium: true,
        source: 'subscription',
        expiresAt: null,
        productId: PREMIUM_PRODUCT_ID,
        dailyUsed: 400,
        dailyLimit: 100,
      }),
      Number.POSITIVE_INFINITY
    );
  });
});
