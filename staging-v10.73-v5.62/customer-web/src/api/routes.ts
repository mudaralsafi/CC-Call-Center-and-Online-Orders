import { env } from '../config/env';

/**
 * THE ROUTE MAP — every backend call the City Center customer site and its admin
 * interface make, in one place. Nothing else in the app builds a URL.
 *
 * Four separate surfaces, deliberately not one API:
 *
 *   public-content   unauthenticated, cacheable. Menu, areas and the PUBLISHED site
 *                    configuration the customer site renders.
 *   customer-auth    the signed-in customer: addresses, quotes, orders. Bearer token
 *                    from the customer session.
 *   admin-config     the customization interface: draft, publish, reset. Bearer token
 *                    from an admin session. Never reachable from the customer site.
 *   media            image upload/delete for the admin interface. Returns a public URL;
 *                    the app never stores image bytes in the config.
 *
 * `mustMap: true` means City Center's implementation MUST point this route at a real
 * endpoint before launch. The path below is the shape this frontend expects; if the
 * existing backend uses a different path, change it HERE and nowhere else.
 * ROUTE-MAP.md is the printed version of this table.
 */

export type Surface = 'public-content' | 'customer-auth' | 'admin-config' | 'media';
export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RouteDef {
  surface: Surface;
  method: Method;
  /** `:name` segments are filled from the params argument. */
  path: string;
  auth: 'none' | 'customer' | 'admin';
  purpose: string;
  mustMap: boolean;
}

export type RouteId =
  | 'content.areas'
  | 'content.menu'
  | 'content.siteConfig'
  | 'auth.otpRequest'
  | 'auth.otpVerify'
  | 'customer.addresses.list'
  | 'customer.addresses.save'
  | 'customer.quote'
  | 'customer.orders.place'
  | 'customer.orders.list'
  | 'customer.orders.get'
  | 'admin.config.published'
  | 'admin.config.draft.get'
  | 'admin.config.draft.save'
  | 'admin.config.publish'
  | 'admin.config.reset'
  | 'media.upload'
  | 'media.remove';

export const routes: Record<RouteId, RouteDef> = {
  'content.areas': {
    surface: 'public-content', method: 'GET', path: '/areas', auth: 'none', mustMap: true,
    purpose: 'Delivery areas with their per-area fee and ETA. Drives the area picker and every fee line.',
  },
  'content.menu': {
    surface: 'public-content', method: 'GET', path: '/menu', auth: 'none', mustMap: true,
    purpose: 'Categories, items, prices, modifier groups. Optional ?areaId= for area-specific availability.',
  },
  'content.siteConfig': {
    surface: 'public-content', method: 'GET', path: '/site-config', auth: 'none', mustMap: true,
    purpose: 'The PUBLISHED customization config (copy, colours, images, section order and visibility).',
  },
  'auth.otpRequest': {
    surface: 'public-content', method: 'POST', path: '/auth/otp', auth: 'none', mustMap: true,
    purpose: 'Send a login code to a phone number.',
  },
  'auth.otpVerify': {
    surface: 'public-content', method: 'POST', path: '/auth/verify', auth: 'none', mustMap: true,
    purpose: 'Exchange phone + code for a customer session token.',
  },

  'customer.addresses.list': {
    surface: 'customer-auth', method: 'GET', path: '/addresses', auth: 'customer', mustMap: true,
    purpose: 'Saved addresses of the signed-in customer.',
  },
  'customer.addresses.save': {
    surface: 'customer-auth', method: 'POST', path: '/addresses', auth: 'customer', mustMap: true,
    purpose: 'Create or update one address.',
  },
  'customer.quote': {
    surface: 'customer-auth', method: 'POST', path: '/quotes', auth: 'customer', mustMap: true,
    purpose: 'Server-side pricing: subtotal, delivery fee, discount, total. The frontend never prices an order.',
  },
  'customer.orders.place': {
    surface: 'customer-auth', method: 'POST', path: '/orders', auth: 'customer', mustMap: true,
    purpose: 'Place the order against a quote id. Cash on delivery for now.',
  },
  'customer.orders.list': {
    surface: 'customer-auth', method: 'GET', path: '/orders', auth: 'customer', mustMap: true,
    purpose: 'Order history for the orders screen.',
  },
  'customer.orders.get': {
    surface: 'customer-auth', method: 'GET', path: '/orders/:id', auth: 'customer', mustMap: true,
    purpose: 'One order, for the confirmation screen and reorder.',
  },

  'admin.config.published': {
    surface: 'admin-config', method: 'GET', path: '/site-config', auth: 'admin', mustMap: true,
    purpose: 'The currently published config, as the admin interface sees it.',
  },
  'admin.config.draft.get': {
    surface: 'admin-config', method: 'GET', path: '/site-config/draft', auth: 'admin', mustMap: true,
    purpose: 'The working draft. Falls back to the published config server-side when no draft exists.',
  },
  'admin.config.draft.save': {
    surface: 'admin-config', method: 'PUT', path: '/site-config/draft', auth: 'admin', mustMap: true,
    purpose: 'Save the draft. Called by "Save draft", never automatically.',
  },
  'admin.config.publish': {
    surface: 'admin-config', method: 'POST', path: '/site-config/publish', auth: 'admin', mustMap: true,
    purpose: 'Publish the draft. This is the only way published settings change — never localStorage.',
  },
  'admin.config.reset': {
    surface: 'admin-config', method: 'POST', path: '/site-config/reset', auth: 'admin', mustMap: true,
    purpose: 'Discard customization and return the shipped defaults.',
  },

  'media.upload': {
    surface: 'media', method: 'POST', path: '/media', auth: 'admin', mustMap: true,
    purpose: 'multipart/form-data: file + slot. Returns { url, id, width, height, bytes }. The URL is stored in the config; image bytes never are.',
  },
  'media.remove': {
    surface: 'media', method: 'DELETE', path: '/media/:id', auth: 'admin', mustMap: true,
    purpose: 'Delete a previously uploaded image.',
  },
};

/* ------------------------------------------------------------------------ tokens */

type TokenFn = () => string | undefined;
let customerTokenFn: TokenFn = () => undefined;
let adminTokenFn: TokenFn = () => undefined;

/** The host app supplies tokens; this package never stores or refreshes credentials. */
export function setCustomerTokenProvider(fn: TokenFn) { customerTokenFn = fn; }
export function setAdminTokenProvider(fn: TokenFn) { adminTokenFn = fn; }

/* ------------------------------------------------------------------- the runner */

export function baseUrlFor(surface: Surface): string {
  switch (surface) {
    case 'public-content': return env.publicCustomerApiUrl;
    case 'customer-auth': return env.authCustomerApiUrl;
    case 'admin-config': return env.adminConfigApiUrl;
    case 'media': return env.mediaApiUrl;
  }
}

export function urlFor(id: RouteId, params?: Record<string, string>, query?: Record<string, string | undefined>): string {
  const route = routes[id];
  const base = baseUrlFor(route.surface);
  if (!base) {
    throw new Error(
      'City Center: no base URL configured for the ' + route.surface + ' API (route ' + id + '). See .env.example and ROUTE-MAP.md.',
    );
  }
  let path = route.path;
  for (const [k, v] of Object.entries(params ?? {})) path = path.replace(':' + k, encodeURIComponent(v));
  const search = Object.entries(query ?? {})
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v))
    .join('&');
  return base.replace(/\/$/, '') + path + (search ? '?' + search : '');
}

export interface CallOptions {
  params?: Record<string, string>;
  query?: Record<string, string | undefined>;
  /** JSON body. Mutually exclusive with `form`. */
  body?: unknown;
  /** multipart body (media upload). */
  form?: FormData;
  signal?: AbortSignal;
}

/** The single fetch in the application. Every surface goes through here. */
export async function apiCall<T>(id: RouteId, options: CallOptions = {}): Promise<T> {
  const route = routes[id];
  const url = urlFor(id, options.params, options.query);
  const headers: Record<string, string> = {
    'accept-language': typeof document !== 'undefined' ? document.documentElement.lang || 'ar' : 'ar',
  };
  if (!options.form) headers['content-type'] = 'application/json';
  const token = route.auth === 'admin' ? adminTokenFn() : route.auth === 'customer' ? customerTokenFn() : undefined;
  if (token) headers.authorization = 'Bearer ' + token;

  const res = await fetch(url, {
    method: route.method,
    headers,
    signal: options.signal,
    body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
  if (!res.ok) throw new Error('City Center API ' + route.method + ' ' + route.path + ' failed: ' + res.status);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Routes City Center still has to point at a real endpoint. Printed by ROUTE-MAP.md. */
export const unmappedRoutes = (Object.keys(routes) as RouteId[]).filter((id) => routes[id].mustMap);
