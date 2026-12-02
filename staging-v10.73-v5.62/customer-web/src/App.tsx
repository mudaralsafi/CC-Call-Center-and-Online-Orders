import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ConfigProvider, useConfig } from './config/ConfigProvider';
import { I18nProvider, buildDictionary, localeDir } from './i18n';
import { OrderingApp } from './app/OrderingApp';
import { SplashScreen } from './components/SplashScreen';
import { CustomerWelcome } from './components/CustomerWelcome';
import { isAdminPath } from './app/router';
import { attachCustomerViewport } from './app/mobileViewport';
import { defaultConfig } from './config/defaultConfig';
import type { CCConfig, Locale } from './config/schema';
import {
  loadAdminConfig,
  readAdminToken,
  readCustomerSession,
  saveAdminToken,
  signInAdmin,
} from './api/cityCenterGateway';

const WELCOME_KEY = 'cc.welcome.completed';
const AdminApp = React.lazy(() => import('./admin/AdminApp').then(module => ({ default: module.AdminApp })));
const QuickSettingsApp = React.lazy(() => import('./admin/QuickSettingsApp').then(module => ({ default: module.QuickSettingsApp })));

/** Push the configured theme into the CSS custom properties the design reads. */
function applyTheme(config: CCConfig) {
  const r = document.documentElement.style;
  const c = config.theme.colors;
  const defaults = defaultConfig.theme;
  const accent = config.brand.accent || c.accent;
  r.setProperty('--color-accent', accent === defaultConfig.brand.accent ? 'var(--cc-accent)' : accent);
  r.setProperty('--color-bg', c.bg === defaults.colors.bg ? 'var(--cc-bg)' : c.bg);
  r.setProperty('--color-surface', c.surface === defaults.colors.surface ? 'var(--cc-surface)' : c.surface);
  r.setProperty('--color-text', c.ink === defaults.colors.ink ? 'var(--cc-ink)' : c.ink);
  r.setProperty('--color-divider', c.divider === defaults.colors.divider ? 'var(--cc-divider)' : c.divider);
  r.setProperty('--cc-on-accent', c.accentInk);
  r.setProperty('--cc-muted-text', c.mutedText === defaults.colors.mutedText ? 'var(--cc-muted)' : c.mutedText);
  const heading = config.theme.type.headingFamily;
  r.setProperty('--cc-display-font', heading === defaults.type.headingFamily ? 'var(--cc-font-heading)' : heading);
  r.setProperty('--font-heading', heading === defaults.type.headingFamily ? 'var(--font-body)' : heading);
  r.setProperty('--font-body', config.theme.type.bodyFamily === defaults.type.bodyFamily ? 'var(--cc-font-body)' : config.theme.type.bodyFamily);
  r.setProperty('--font-heading-weight', String(config.theme.type.headingWeight));
  r.setProperty('--cc-frame-max-width', config.theme.frame.maxWidth === defaults.frame.maxWidth ? 'var(--cc-app-max)' : config.theme.frame.maxWidth);
  r.setProperty('--cc-radius', config.theme.radius.md);
}

function CustomerSite() {
  const { config, ready, error, reload } = useConfig();
  const editorPreview = useRef(window.parent !== window && new URLSearchParams(window.location.search).get('preview') === 'design').current;
  const locale: Locale = 'ar';
  const [splashDone, setSplashDone] = useState(() => window.parent !== window);
  const [welcome, setWelcome] = useState(() => window.parent === window
      && window.location.pathname === '/'
      && !new URLSearchParams(window.location.search).has('lang')
      && !localStorage.getItem(WELCOME_KEY)
      && !readCustomerSession());
  const loadingStarted = useRef(Date.now());

  useEffect(attachCustomerViewport, []);
  useEffect(() => {
    if (splashDone || !ready) return;
    const duration = config.quickDesign?.splash.ms ?? 1800;
    const timer = window.setTimeout(() => setSplashDone(true), Math.max(0, duration - (Date.now() - loadingStarted.current)));
    return () => window.clearTimeout(timer);
  }, [splashDone, ready, config.quickDesign?.splash.ms]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDir(locale);
  }, [locale]);
  useEffect(() => { applyTheme(config); }, [config]);

  const t = useMemo(() => buildDictionary(locale, config), [locale, config]);
  const i18n = { locale, t, setLocale: () => {} };
  const finishWelcome = (signIn: boolean) => {
    localStorage.setItem(WELCOME_KEY, '1');
    if (signIn) window.history.pushState({ screen: 'signin' }, '', '/sign-in');
    setWelcome(false);
  };

  return (
    <I18nProvider value={i18n}>
      {!ready || error || !splashDone
        ? <SplashScreen retry={error ? reload : undefined} />
        : welcome
          ? <CustomerWelcome onDone={finishWelcome} />
          : <OrderingApp config={config} locale={locale} dir={localeDir(locale)} t={t} editorPreview={editorPreview} />}
    </I18nProvider>
  );
}

function AdminLogin({ onReady }: { onReady: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await signInAdmin(username.trim(), password); await loadAdminConfig('draft'); onReady(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(false); }
  }

  return (
    <main dir="rtl" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#e9e7e7', padding: 20 }}>
      <form onSubmit={submit} style={{ width: 'min(420px, 100%)', boxSizing: 'border-box', background: '#fff', border: '2px solid #201e1d', padding: 24 }}>
        <img src="/assets/logo-tight.png" alt="City Center" style={{ height: 58 }} />
        <h1 style={{ fontSize: 22 }}>إدارة موقع الزبون</h1>
        <p style={{ color: '#6c6767' }}>استخدم اسم المستخدم وكلمة المرور لحساب مالك الموقع.</p>
        <label style={{ display: 'block', fontWeight: 800, marginTop: 16 }}>اسم المستخدم</label>
        <input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required style={{ width: '100%', boxSizing: 'border-box', border: '2px solid #201e1d', padding: 12, marginTop: 6 }} />
        <label style={{ display: 'block', fontWeight: 800, marginTop: 14 }}>كلمة المرور</label>
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '100%', boxSizing: 'border-box', border: '2px solid #201e1d', padding: 12, marginTop: 6 }} />
        {error ? <p role="alert" style={{ color: '#ae1800', fontWeight: 700 }}>{error}</p> : null}
        <button disabled={busy} style={{ width: '100%', border: 0, background: '#ec3013', color: '#fff', padding: 14, marginTop: 18, fontWeight: 800 }}>
          {busy ? 'جاري تسجيل الدخول…' : 'تسجيل الدخول'}
        </button>
      </form>
    </main>
  );
}

function ProtectedAdmin() {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(Boolean(readAdminToken()));
  useEffect(() => {
    if (!readAdminToken()) { setChecking(false); return; }
    loadAdminConfig('draft').then(() => setReady(true)).catch(() => saveAdminToken('')).finally(() => setChecking(false));
  }, []);
  if (checking) return <main lang="ar" dir="rtl" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>جاري التحقق…</main>;
  if (!ready) return <AdminLogin onReady={() => setReady(true)} />;
  return <React.Suspense fallback={<main lang="ar" dir="rtl">جاري تحميل الإعدادات…</main>}>
    {window.location.pathname.replace(/\/+$/, '') === '/admin/quick-settings' ? <QuickSettingsApp /> : <AdminApp />}
  </React.Suspense>;
}

export function App() {
  const [admin, setAdmin] = useState(() => isAdminPath(window.location.pathname));
  useEffect(() => {
    const onPop = () => setAdmin(isAdminPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (admin) return <ProtectedAdmin />;
  return (
    <ConfigProvider>
      <CustomerSite />
    </ConfigProvider>
  );
}

export default App;
