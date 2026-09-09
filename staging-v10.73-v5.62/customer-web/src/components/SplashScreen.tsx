import React, { useEffect } from 'react';
import { sx } from '../lib/sx';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';

/**
 * NOT PART OF THE APPROVED DESIGN — disabled by default (sections.splash.enabled = false).
 * Included because the customization schema and the handoff brief call for a splash slot.
 * It uses only approved tokens: accent ground, logo, one kicker line.
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { config } = useConfig();
  const { t, locale } = useI18n();
  useEffect(() => {
    const id = setTimeout(onDone, 1200);
    return () => clearTimeout(id);
  }, [onDone]);
  return (
    <div
      data-screen-label="Splash"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      style={sx('max-width:430px;margin:0 auto;min-height:100vh;background:var(--color-accent);border-inline:2px solid #201e1d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px')}
    >
      <img src={config.brand.logo} alt={config.brand.name[locale]} style={sx('height:64px;width:auto;background:#fff;padding:10px')} />
      <div style={sx('font:800 11px var(--font-heading);color:#fff;background:rgba(0,0,0,.18);padding:6px 8px')}>{t['splash.tagline']}</div>
    </div>
  );
}
