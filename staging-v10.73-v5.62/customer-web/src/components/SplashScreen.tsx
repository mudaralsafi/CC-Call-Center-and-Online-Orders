import React from 'react';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';

export function SplashScreen({ retry }: { retry?: () => void }) {
  const { config } = useConfig();
  const { t, locale } = useI18n();
  const logo = config.assets['brand.logo'];
  const logoUrl = new URL(logo?.src || config.brand.logo || '/assets/logo-tight.png', window.location.origin);
  if (!retry) return <main className="cc-onboard cc-approved-splash" data-screen-label="Loading" dir="rtl">
    <div className="cc-approved-welcome-logo">{logo?.enabled !== false && <img src={logoUrl.href} alt={config.brand.name[locale]} />}</div>
    <div className="cc-splash-spacer" aria-hidden="true"><div /><p>أو</p><div /><p>بالمتابعة</p></div>
    <div className="cc-startup-dots" role="status" aria-label={t['common.loadingMenu']}><span /><span /><span /></div>
  </main>;
  return (
    <main className="cc-startup cc-startup-error" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <section className="cc-startup-card" data-screen-label="Splash">
        {logo?.enabled !== false && <span className="cc-startup-logo"><img src={logoUrl.href} alt={config.brand.name[locale]} /></span>}
        <div role="alert"><h1>{t['common.menuLoadError']}</h1><p>{t['common.menuLoadHint']}</p></div>
        <button type="button" onClick={retry}>{t['common.retryMenu']}</button>
      </section>
    </main>
  );
}
