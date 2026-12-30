const REMEMBER_KEY = 'canada-chat-remember';
const EMAIL_KEY = 'canada-chat-email';

export function getRememberMe(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(REMEMBER_KEY) !== '0';
}

export function setRememberMe(remember: boolean) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  if (!remember) {
    // Move any existing persisted session into sessionStorage for this visit.
    const existing = window.localStorage.getItem('canadapr-auth');
    if (existing) {
      window.sessionStorage.setItem('canadapr-auth', existing);
      window.localStorage.removeItem('canadapr-auth');
    }
  }
}

export function getRememberedEmail(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(EMAIL_KEY) ?? '';
}

export function setRememberedEmail(email: string) {
  if (typeof window === 'undefined') return;
  if (email) window.localStorage.setItem(EMAIL_KEY, email);
}

function activeStore(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  return getRememberMe() ? window.localStorage : window.sessionStorage;
}

export const authStorage = {
  getItem(key: string) {
    return activeStore()?.getItem(key) ?? null;
  },
  setItem(key: string, value: string) {
    const store = activeStore();
    store?.setItem(key, value);
    // Keep the unused store clean so a later remember-me toggle cannot revive an old session.
    if (typeof window !== 'undefined') {
      const other = getRememberMe() ? window.sessionStorage : window.localStorage;
      other.removeItem(key);
    }
  },
  removeItem(key: string) {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};
