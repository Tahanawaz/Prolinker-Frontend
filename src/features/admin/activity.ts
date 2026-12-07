/** Plain-language names for recorded admin actions. */
export const ACTIVITY: Record<string, string> = {
  'auth.admin_login': 'Admin signed in',
  'auth.admin_login_failed': 'Failed admin sign-in',
  'admin.created': 'New admin added',
  'user.email_changed': 'Sign-in email changed',
  'user.role_changed': 'User role changed',
  'user.activated': 'Account reactivated',
  'user.deactivated': 'Account deactivated',
  'worker.approved': 'Worker approved',
  'worker.rejected': 'Worker rejected',
  'worker.tevta_granted': 'TEVTA badge given',
  'worker.tevta_revoked': 'TEVTA badge removed',
  'worker.document_viewed': 'Worker document opened',
  'category.created': 'Category added',
  'category.updated': 'Category updated',
  'settings.updated': 'Platform rates changed',
};

/** The human-meaningful parts of an entry's details (ids and internals are left out). */
export function activityDetail(metadata: object): string {
  const m = metadata as Record<string, unknown>;
  const text = (key: string) => (typeof m[key] === 'string' ? m[key].replace(/_/g, ' ') : '');
  const change = text('from') && text('to') ? `${text('from')} → ${text('to')}` : '';
  return [change, text('email'), text('name'), text('reason'), text('note')]
    .filter(Boolean)
    .join(' · ');
}
