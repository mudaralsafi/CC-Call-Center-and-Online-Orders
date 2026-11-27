import React from 'react';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';

export function SplashScreen({ retry }: { retry?: () => void }) {
  const { config } = useConfig();
  const { t, locale } = useI18n();
  const logo = config.assets['brand.logo'];
  const logoUrl = new URL(logo?.src || config.brand.logo || '/assets/logo-tight.png', window.location.origin);
  return (
    <main className={retry ? 'cc-startup cc-startup-error' : 'cc-startup cc-startup-loading'} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <section className="cc-startup-card" data-screen-label="Splash">
        {logo?.enabled !== false && <span className="cc-startup-logo"><img src={logoUrl.href} alt={config.brand.name[locale]} /></span>}
        {retry ? (
          <>
            <div role="alert">
              <h1>{t['common.menuLoadError']}</h1>
              <p>{t['common.menuLoadHint']}</p>
            </div>
            <button type="button" onClick={retry}>{t['common.retryMenu']}</button>
          </>
        ) : (
          <div role="status" aria-label={t['common.loadingMenu']}>
            <h1>{t['home.welcomeOne']}</h1>
            <p>{t['home.splashSubtitle']}</p>
            {config.sections.splash?.enabled && <small>{t['splash.tagline']}</small>}
            <div className="cc-startup-dots" aria-hidden="true"><span /><span /><span /></div>
          </div>
        )}
      </section>
    </main>
  );
}
