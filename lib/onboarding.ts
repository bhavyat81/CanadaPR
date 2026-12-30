export function needsOnboarding(profile: {
  display_name?: string | null;
  pr_category?: string | null;
  pr_month?: string | null;
  onboarding_completed_at?: string | null;
} | null): boolean {
  if (!profile) return true;
  // Existing users who already have a name and stream skip onboarding.
  if (profile.display_name && profile.pr_category && profile.pr_month) return false;
  if (profile.onboarding_completed_at) return false;
  return true;
}

export const PNP_PROVINCES = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Northwest Territories',
  'Nova Scotia',
  'Nunavut',
  'Ontario',
  'Prince Edward Island',
  'Saskatchewan',
  'Yukon',
];
