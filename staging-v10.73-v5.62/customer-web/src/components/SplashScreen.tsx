import React from 'react';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';

export function SplashScreen({ retry }: { retry?: () => void }) {
  const { config } = useConfig();
  const { t, locale } = useI18n();
  const logo = config.assets['brand.logo'];
  const logoUrl = new URL(logo?.src || config.brand.logo || '/assets/logo-tight.png', window.location.origin);
  return (
    <main className="cc-startup" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <section className="cc-startup-card" data-screen-label="Splash">
        {logo?.enabled !== false && <img src={logoUrl.href} alt={config.brand.name[locale]} />}
        {retry ? (
          <>
            <div role="alert">
              <h1>{t['common.menuLoadError']}</h1>
              <p>{t['common.menuLoadHint']}</p>
            </div>
            <button type="button" onClick={retry}>{t['common.retryMenu']}</button>
          </>
        ) : (
          <div role="status">
            <span className="cc-startup-spinner" aria-hidden="true" />
            <p>{t['common.loadingMenu']}</p>
            {config.sections.splash?.enabled && <small>{t['splash.tagline']}</small>}
          </div>
        )}
      </section>
    </main>
  );
}
