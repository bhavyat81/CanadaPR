/** Client version stamped on new-app writes. Live 1.2.2 does not send this. */
export const APP_CLIENT_VERSION = '1.3.0';
export const APP_BUILD_NUMBER = '10';
export const DAILY_FREE_MESSAGE_LIMIT = 100;

export const PREMIUM_PRODUCT_ID = 'com.bhavyat.canadapr.premium.monthly';
export const GIFT_PRODUCT_ID = 'com.bhavyat.canadapr.premium.gift.month';
export const SUPPORTER_PRODUCT_ID = 'com.bhavyat.canadapr.supporter.monthly';

export const TIP_PRODUCTS = [
  { id: 'com.bhavyat.canadapr.tip.099', amountCents: 99, label: '$0.99' },
  { id: 'com.bhavyat.canadapr.tip.299', amountCents: 299, label: '$2.99' },
  { id: 'com.bhavyat.canadapr.tip.499', amountCents: 499, label: '$4.99' },
  { id: 'com.bhavyat.canadapr.tip.999', amountCents: 999, label: '$9.99' },
  { id: 'com.bhavyat.canadapr.tip.1999', amountCents: 1999, label: '$19.99' },
] as const;

export const PREMIUM_PRICE_LABEL = '$4.99 USD';
export const PREMIUM_PERIOD_LABEL = 'month';
export const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
export const MANAGE_SUBSCRIPTIONS_ITMS = 'itms-apps://apps.apple.com/account/subscriptions';
export const REPORT_REASONS = ['spam', 'abuse', 'scam', 'other'] as const;

export const PRIA_DISCLAIMER =
  "We don't provide legal advice, we just make groups so people can share their updates.";
