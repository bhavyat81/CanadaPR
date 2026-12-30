import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { sectionForCategory } from '@/lib/streams';

export function groupsHref(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const encoded = query.toString();
  return encoded ? `/groups/?${encoded}` : '/groups/';
}

export function chatHref(category: string, month: string): string {
  const section = sectionForCategory(category);
  const query = new URLSearchParams({ category, month, section });
  return `/chat/?${query.toString()}`;
}

/** Parent screen for the owner's fixed stack: chat → months → years → section → Groups. */
export function parentRoute(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;

  if (path.startsWith('/chat')) {
    const category = params.get('category') || '';
    const month = params.get('month') || '';
    const year = month.slice(0, 4);
    const section = params.get('section') || sectionForCategory(category);
    if (section === 'non-express-entry') {
      return groupsHref({ section, year, cat: category || 'pnp' });
    }
    return groupsHref({ section, cat: category, year });
  }

  if (path.startsWith('/groups/category')) {
    const cat = params.get('cat') || '';
    const section = sectionForCategory(cat);
    return groupsHref({ section, cat });
  }

  if (path.startsWith('/groups')) {
    const section = params.get('section') || '';
    const cat = params.get('cat') || '';
    const year = params.get('year') || '';
    if (year) return groupsHref({ section, cat: section === 'non-express-entry' ? undefined : cat });
    if (cat) return groupsHref({ section });
    if (section) return '/groups/';
    return '/welcome/';
  }

  if (path.startsWith('/calculator')) {
    const step = Number(params.get('step') || '0');
    if (step > 0) return `/calculator/?step=${step - 1}`;
    return '/welcome/';
  }

  if (path.startsWith('/onboarding')) {
    const step = Number(params.get('step') || '1');
    if (step > 1) return `/onboarding/?step=${step - 1}`;
    return '/welcome/';
  }

  if (path.startsWith('/tips') || path.startsWith('/help')) return '/settings/';
  if (path.startsWith('/journey') || path.startsWith('/pria') || path.startsWith('/messages')) return '/welcome/';
  if (path.startsWith('/dm')) return '/messages/';
  if (path.startsWith('/support/thanks')) return '/support/';

  if (
    path.startsWith('/admin') ||
    path.startsWith('/profile') ||
    path.startsWith('/tracker') ||
    path.startsWith('/vault') ||
    path.startsWith('/draws') ||
    path.startsWith('/premium') ||
    path.startsWith('/support')
  ) {
    return '/settings/';
  }

  if (path.startsWith('/forgot-password') || path.startsWith('/reset-password') || path.startsWith('/signup')) {
    return '/login/';
  }

  return '/welcome/';
}

export function navigateBack(router: AppRouterInstance, fallback: string) {
  router.push(fallback);
}
