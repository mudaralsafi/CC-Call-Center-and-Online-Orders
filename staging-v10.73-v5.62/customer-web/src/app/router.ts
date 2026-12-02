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
  { screen: 'addresses', path: '/account/addresses' },
  { screen: 'orders', path: '/orders' },
  { screen: 'account', path: '/account' },
  { screen: 'complaint', path: '/account/complaints' },
  { screen: 'profile', path: '/account/edit-profile' },
  { screen: 'language', path: '/account/language' },
  { screen: 'signin', path: '/sign-in' },
  { screen: 'phone-code', path: '/verify-phone' },
  { screen: 'terms', path: '/terms' },
  { screen: 'privacy', path: '/privacy' },
];

export const ADMIN_PATH = '/admin';

export function validOrderNumber(value?: string | null): string | null {
  return value && /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(value) ? value : null;
}

export function returnOrderNumber(search: string): string | null {
  return validOrderNumber(new URLSearchParams(search).get('order'));
}

export function pathFor(screen: Screen, key?: string): string {
  if (screen === 'item' && key) return '/item/' + encodeURIComponent(key);
  const base = routes.find((r) => r.screen === screen)?.path ?? '/';
  const orderNo = validOrderNumber(key);
  if (screen === 'confirm' && orderNo) return '/orders/' + orderNo;
  if ((screen === 'signin' || screen === 'phone-code') && orderNo) return base + '?order=' + orderNo;
  return base;
}

export function parsePath(pathname: string): { screen: Screen; itemKey?: string; orderNo?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/password') return { screen: 'signin' };
  if (clean === '/account/language') return { screen: 'account' };
  if (clean.startsWith('/item/')) return { screen: 'item', itemKey: decodeURIComponent(clean.slice(6)) };
  if (clean.startsWith('/orders/')) {
    const orderNo = validOrderNumber(clean.slice('/orders/'.length));
    return orderNo ? { screen: 'confirm', orderNo } : { screen: 'orders' };
  }
  const hit = routes.find((r) => r.path === clean);
  return { screen: hit ? hit.screen : 'menu' };
}

export function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === ADMIN_PATH || clean.startsWith(ADMIN_PATH + '/');
}
