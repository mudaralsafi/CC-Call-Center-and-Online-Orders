import React, { useState } from 'react';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';
import type { Locale } from '../config/schema';
import { ImageArea } from './ImageArea';

export function CustomerWelcome({ step, onContinue, onDone }: {
  step: 'language' | 'welcome';
  onContinue: () => void;
  onDone: (signIn: boolean) => void;
}) {
  const { t, locale, setLocale } = useI18n();
  const { config } = useConfig();
  const [slide, setSlide] = useState(0);
  const [languageChoice, setLanguageChoice] = useState(locale);
  const logo = config.assets['brand.logo'];
  const slides = ['One', 'Two', 'Three'] as const;

  if (step === 'language') {
    return <main className="cc-onboard cc-language-screen" data-screen-label="Language">
      <div className="cc-language-panel">
        <span className="cc-sheet-handle" aria-hidden="true" />
        <h1>{t['home.languageTitle']}</h1>
        <p>{t['home.languageHint']}</p>
        <p lang={locale === 'ar' ? 'en' : 'ar'} dir={locale === 'ar' ? 'ltr' : 'rtl'}>{locale === 'ar' ? 'Choose your language' : 'اختر لغتك'}</p>
        <fieldset className="cc-language-options">
          <legend className="cc-visually-hidden">{t['home.languageTitle']}</legend>
          {(['ar', 'en'] as Locale[]).map((language) => (
            <label key={language} className="cc-language-option">
              {language === 'ar'
                ? <svg className="cc-language-flag" aria-hidden="true" viewBox="0 0 30 20"><path fill="#fff" d="M0 0h30v20H0z" /><path fill="#ce1126" d="M0 0h30v6.67H0z" /><path d="M0 13.33h30V20H0z" /><text x="15" y="12.3" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#007a3d">الله أكبر</text></svg>
                : <svg className="cc-language-flag" aria-hidden="true" viewBox="0 0 60 40"><clipPath id="cc-flag-gb"><path d="M0 0h60v40H0z" /></clipPath><g clipPath="url(#cc-flag-gb)"><path d="M0 0h60v40H0z" fill="#012169" /><path d="m0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="8" /><path d="m0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3" /><path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="12" /><path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7" /></g></svg>}
              <span lang={language}>{language === 'ar' ? 'العربية' : 'English'}</span>
              <input type="radio" name="customer-language" checked={languageChoice === language} onChange={() => setLanguageChoice(language)} />
            </label>
          ))}
        </fieldset>
        <button className="cc-onboard-primary" type="button" onClick={() => { setLocale(languageChoice); onContinue(); }}>{t['auth.continue']}</button>
      </div>
    </main>;
  }

  return <main className="cc-onboard cc-welcome-screen" data-screen-label="Welcome">
    <div className="cc-welcome-hero">
      <div className="cc-welcome-slides cc-x" onScroll={(event) => {
        const el = event.currentTarget;
        if (el.clientWidth) setSlide(Math.min(slides.length - 1, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
      }}>
        {slides.map((name, index) => <section className="cc-welcome-slide" key={name}>
          {index === 0 && <ImageArea slot="home.hero" />}
          <div className="cc-welcome-message">
            <h1>{t[`home.welcome${name}`]}</h1>
            <p>{t[`home.welcome${name}Hint`]}</p>
          </div>
        </section>)}
      </div>
      {logo?.enabled !== false && <span className="cc-welcome-logo">
        <img src={logo?.src || config.brand.logo} alt={config.brand.name[locale]} />
      </span>}
      <div className="cc-welcome-dots" aria-hidden="true">
        {slides.map((name, index) => <span key={name} className={slide === index ? 'is-active' : ''} />)}
      </div>
    </div>
    <div className="cc-onboard-actions">
      <button className="cc-onboard-primary" type="button" onClick={() => onDone(true)}>{t['auth.signIn']}</button>
      <button className="cc-onboard-skip" type="button" onClick={() => onDone(false)}>{t['home.continueAsGuest']}</button>
    </div>
  </main>;
}
