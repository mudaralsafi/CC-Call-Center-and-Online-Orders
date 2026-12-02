import React from 'react';
import { useConfig } from '../config/ConfigProvider';

export function CustomerWelcome({ onDone }: { onDone: (signIn: boolean) => void }) {
  const { config } = useConfig();
  const logo = config.assets['brand.logo'] ?? config.assets.logo;

  return <main className="cc-onboard cc-approved-welcome" data-screen-label="Welcome">
    <div className="cc-approved-welcome-logo">
      {logo?.enabled !== false && <img src={logo?.src || config.brand.logo} alt={config.brand.name.ar} />}
    </div>
    <div className="cc-approved-welcome-sheet">
      <button type="button" className="cc-approved-welcome-signin" onClick={() => onDone(true)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" />
        </svg>
        {config.copy.ar['auth.signIn'] || 'تسجيل الدخول برقم الهاتف'}
      </button>
      {config.features.guestBrowse !== false && <>
        <div aria-hidden="true" className="cc-approved-welcome-divider">أو</div>
        <button type="button" className="cc-approved-welcome-guest" onClick={() => onDone(false)}>
          {config.copy.ar['home.continueAsGuest'] || 'تصفّح كضيف'}
        </button>
      </>}
      {config.quickDesign?.legal.show !== false && <p>بالمتابعة أنت موافق على <a href="/terms">الشروط</a>{' و'}<a href="/privacy">الخصوصية</a></p>}
    </div>
  </main>;
}
