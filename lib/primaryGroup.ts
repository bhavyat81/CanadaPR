export interface MembershipRow {
  group_key: string;
  joined_at?: string | null;
}

export function resolvePrimaryGroupKey(
  stored: string | null | undefined,
  memberships: MembershipRow[]
): string | null {
  if (stored && memberships.some((row) => row.group_key === stored)) return stored;
  const sorted = [...memberships].sort((a, b) => (a.joined_at || '').localeCompare(b.joined_at || ''));
  return sorted[0]?.group_key ?? null;
}
