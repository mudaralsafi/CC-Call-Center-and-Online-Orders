import type { CCConfig } from './schema';
import { defaultConfig } from './defaultConfig';
import { env } from './env';
import {
  loadAdminConfig,
  loadCustomerConfig,
  publishAdminConfig,
  resetAdminConfig,
  saveAdminDraft,
} from '../api/cityCenterGateway';

/**
 * The one door to customization storage — and it is NOT the customer order API.
 *
 * Production: `HttpConfigAdapter`. The customer site reads the published config from the
 * PUBLIC content route (unauthenticated, cacheable); the admin interface reads and writes
 * drafts through the ADMIN config routes with an admin token. Both live in
 * src/api/routes.ts. Published settings are server state — never localStorage.
 *
 * Development: `LocalDraftConfigAdapter`, so the admin interface is usable before the
 * backend exists. It is inert in a production build: publishing throws, and loading
 * returns the shipped defaults instead of reading the browser store.
 */
export interface ConfigAdapter {
  readonly kind: 'local-draft' | 'http';
  /** Where published settings actually live. Shown in the admin top bar. */
  readonly storage: 'browser (development only)' | 'City Center admin API';
  /** Published config the customer site renders. */
  load(): Promise<CCConfig>;
  /** Draft the admin interface edits. Falls back to the published config. */
  loadDraft(): Promise<CCConfig>;
  saveDraft(config: CCConfig): Promise<void>;
  publish(config: CCConfig): Promise<void>;
  reset(): Promise<CCConfig>;
}

const DRAFT_KEY = 'cc.admin.draft.dev.v1';
const DEV_PREVIEW_KEY = 'cc.admin.preview-published.dev.v1';

const devOnly = (op: string) =>
  new Error(
    'City Center: ' + op + ' is unavailable in a production build. The local draft store is a '
    + 'development convenience; set VITE_CONFIG_SOURCE=api and VITE_ADMIN_CONFIG_API_URL so published '
    + 'settings live on the server (see ROUTE-MAP.md).',
  );

export class LocalDraftConfigAdapter implements ConfigAdapter {
  readonly kind = 'local-draft' as const;
  readonly storage = 'browser (development only)' as const;

  private read(key: string): CCConfig | null {
    try {
      const rawValue = localStorage.getItem(key);
      return rawValue ? (JSON.parse(rawValue) as CCConfig) : null;
    } catch {
      return null;
    }
  }

  async load() {
    // A production build never serves customer-visible settings out of the browser store.
    if (env.isProduction) return defaultConfig;
    return this.read(DEV_PREVIEW_KEY) ?? defaultConfig;
  }
  async loadDraft() {
    if (env.isProduction) throw devOnly('Loading the admin draft');
    return this.read(DRAFT_KEY) ?? (await this.load());
  }
  async saveDraft(config: CCConfig) {
    if (env.isProduction) throw devOnly('Saving a draft');
    localStorage.setItem(DRAFT_KEY, JSON.stringify(config));
  }
  async publish(config: CCConfig) {
    if (env.isProduction) throw devOnly('Publishing');
    localStorage.setItem(DEV_PREVIEW_KEY, JSON.stringify(config));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(config));
  }
  async reset() {
    if (env.isProduction) throw devOnly('Resetting the configuration');
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(DEV_PREVIEW_KEY);
    return defaultConfig;
  }
}

/**
 * Routes used (all declared in src/api/routes.ts):
 *   content.siteConfig        GET    public   -> CCConfig   (what customers render)
 *   admin.config.draft.get    GET    admin    -> CCConfig
 *   admin.config.draft.save   PUT    admin    <- CCConfig
 *   admin.config.publish      POST   admin    <- CCConfig
 *   admin.config.reset        POST   admin    -> CCConfig
 * The admin token is supplied by the host through setAdminTokenProvider(); this module
 * never stores credentials.
 */
export class HttpConfigAdapter implements ConfigAdapter {
  readonly kind = 'http' as const;
  readonly storage = 'City Center admin API' as const;

  load() { return loadCustomerConfig(); }
  loadDraft() { return loadAdminConfig('draft'); }
  saveDraft(config: CCConfig) { return saveAdminDraft(config); }
  publish(config: CCConfig) { return publishAdminConfig(config); }
  reset() { return resetAdminConfig(); }
}

export const configAdapter: ConfigAdapter =
  env.configSource === 'api' && env.adminConfigApiUrl ? new HttpConfigAdapter() : new LocalDraftConfigAdapter();
