import type { Screen } from './types.routes';

/**
 * Route table. Every screen has a real URL, so refresh, deep links, share and the
 * browser back button all behave. See ROUTE-MAP.md.
 */
export const routes: { screen: Screen; path: string }[] = [
  { screen: 'menu', path: '/' },
  { screen: 'catalog', path: '/menu' },
  { screen: 'cats', path: '/categories' },
  { screen: 'item', path: '/item' },            // /item/:itemKey
  { screen: 'cart', path: '/cart' },
  { screen: 'checkout', path: '/checkout' },
  { screen: 'confirm', path: '/order-confirmed' },
  { screen: 'area', path: '/delivery-area' },
  { screen: 'address', path: '/address' },
  { screen: 'orders', path: '/orders' },
  { screen: 'account', path: '/account' },
  { screen: 'complaint', path: '/account/complaints' },
  { screen: 'profile', path: '/account/edit-profile' },
  { screen: 'language', path: '/account/language' },
  { screen: 'signin', path: '/sign-in' },
  { screen: 'password', path: '/password' },
];

export const ADMIN_PATH = '/admin';

export function pathFor(screen: Screen, itemKey?: string): string {
  if (screen === 'item' && itemKey) return '/item/' + encodeURIComponent(itemKey);
  return routes.find((r) => r.screen === screen)?.path ?? '/';
}

export function parsePath(pathname: string): { screen: Screen; itemKey?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/item/')) return { screen: 'item', itemKey: decodeURIComponent(clean.slice(6)) };
  const hit = routes.find((r) => r.path === clean);
  return { screen: hit ? hit.screen : 'menu' };
}

export function isAdminPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '').startsWith(ADMIN_PATH);
}
