/**
 * The single place environment values are read. Nothing else in the app touches
 * import.meta.env, and no URL, project id or key is hardcoded in a component.
 * Values are supplied per environment (see .env.example); all are optional so the
 * bundled design data keeps working with an empty .env.
 *
 * The four API surfaces have four independent base URLs on purpose — see
 * src/api/routes.ts and ROUTE-MAP.md. They may resolve to the same host.
 */
export interface Env {
  envName: string;
  isProduction: boolean;
  /** Unauthenticated content: menu, areas, published site config. */
  publicCustomerApiUrl: string;
  /** Signed-in customer: addresses, quotes, orders. */
  authCustomerApiUrl: string;
  /** Admin customization: draft, publish, reset. */
  adminConfigApiUrl: string;
  /** Image upload/storage for the admin interface. */
  mediaApiUrl: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
  dataSource: 'design' | 'api';
  configSource: 'local' | 'api';
  mediaSource: 'local-preview' | 'api';
}

interface RawEnv {
  PROD?: boolean;
  VITE_ENV_NAME?: string;
  VITE_PUBLIC_CUSTOMER_API_URL?: string;
  VITE_AUTH_CUSTOMER_API_URL?: string;
  VITE_ADMIN_CONFIG_API_URL?: string;
  VITE_MEDIA_API_URL?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_DATA_SOURCE?: string;
  VITE_CONFIG_SOURCE?: string;
  VITE_MEDIA_SOURCE?: string;
}

const raw: RawEnv = import.meta.env ?? {};
const runtime = typeof window !== 'undefined' ? window.CC_CONFIG ?? {} : {};
const runtimeApiConfigured = Boolean(runtime.publicApi && runtime.customerApi);

export const env: Env = {
  envName: raw.VITE_ENV_NAME || runtime.environment || 'local',
  isProduction: !!raw.PROD,
  publicCustomerApiUrl: raw.VITE_PUBLIC_CUSTOMER_API_URL || runtime.publicApi || '',
  authCustomerApiUrl: raw.VITE_AUTH_CUSTOMER_API_URL || runtime.customerApi || '',
  adminConfigApiUrl: raw.VITE_ADMIN_CONFIG_API_URL || runtime.adminApi || '',
  mediaApiUrl: raw.VITE_MEDIA_API_URL || runtime.adminApi || '',
  supabaseUrl: raw.VITE_SUPABASE_URL || runtime.supabaseUrl || '',
  supabasePublishableKey: raw.VITE_SUPABASE_PUBLISHABLE_KEY || runtime.publishableKey || '',
  dataSource: raw.VITE_DATA_SOURCE === 'api' || runtimeApiConfigured ? 'api' : 'design',
  configSource: raw.VITE_CONFIG_SOURCE === 'api' || runtimeApiConfigured ? 'api' : 'local',
  mediaSource: raw.VITE_MEDIA_SOURCE === 'api' || runtime.adminApi ? 'api' : 'local-preview',
};
