import React from 'react';
import { sx } from '../lib/sx';
import { useI18n } from '../i18n';

/**
 * Loading and error states for the API boundary.
 *
 * NOTE FOR REVIEW: the approved Claude design has no loading or error screen — it renders
 * from bundled design data. These two states are required by the API integration and are
 * built only from the approved design's own vocabulary (2px ink rules, accent, same type
 * scale). They appear only when VITE_DATA_SOURCE=api. See HANDOFF-REPORT.md.
 */
export function LoadingState() {
  const { t } = useI18n();
  return (
    <div dir="auto" style={sx('padding:48px 20px;display:flex;flex-direction:column;gap:12px')}>
      <div style={sx('font:800 17px var(--font-heading)')}>{t['state.loading']}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={sx('height:70px;background:repeating-linear-gradient(135deg,#dedbdb 0 6px,#eae9e9 6px 12px)')} />
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div dir="auto" style={sx('padding:48px 20px;background:#fff;border-bottom:2px solid #201e1d')}>
      <h3 style={sx('margin:0;font-size:22px;line-height:1.3')}>{t['state.errorTitle']}</h3>
      <p style={sx('margin:9px 0 20px;font-size:12.5px;color:var(--color-neutral-700);line-height:1.7')}>{t['state.errorBody']}</p>
      <button onClick={onRetry} style={sx('display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px')}>
        {t['state.retry']}
      </button>
    </div>
  );
}
