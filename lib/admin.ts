export const ADMIN_EMAIL_ALLOWLIST = ['bhavyat81admin@gmail.com'];

export function isAllowlistedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAIL_ALLOWLIST.includes(email.trim().toLowerCase());
}
