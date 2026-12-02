import React from 'react';
import type { ViewModel } from '../app/types';

const paths = {
  contact: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  complaint: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  faq: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m0 4h.01',
  legal: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
} as const;

function HelpRow({ icon, title, hint }: { icon: keyof typeof paths; title: string; hint?: string }) {
  return <>
    <span className="cc-help-icon" aria-hidden="true">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={paths[icon]} /></svg>
    </span>
    <span className="cc-help-text">{title}{hint && <small>{hint}</small>}</span>
    <svg className="cc-help-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
  </>;
}

export function AccountHelp({ t, goComplaint, openLegal, contactPhone }: Pick<ViewModel, 't' | 'goComplaint' | 'openLegal' | 'contactPhone'>) {
  return <>
    <h2 className="cc-account-setting-title">{t['help.title']}</h2>
    <div className="cc-account-help">
      <details>
        <summary><HelpRow icon="contact" title={t['help.contact']} hint={t['help.contactHint']} /></summary>
        <p>{contactPhone ? <a href={'tel:' + contactPhone.replace(/[^\d+]/g, '')}><bdi dir="ltr">{contactPhone}</bdi></a> : t['help.contactDraft']}</p>
      </details>
      <button type="button" className="cc-help-complaint" onClick={goComplaint} aria-label={t['complaint.title']}>
        <HelpRow icon="complaint" title={t['complaint.title']} hint={t['help.complaintHint']} />
      </button>
      <details>
        <summary><HelpRow icon="faq" title={t['help.faq']} /></summary>
        <p>{t['help.faqDraft']}</p>
      </details>
      <details>
        <summary><HelpRow icon="legal" title={t['help.legal']} /></summary>
        <p><a href="/terms" onClick={(event) => { event.preventDefault(); openLegal('terms'); }}>الشروط والأحكام</a>{' · '}
          <a href="/privacy" onClick={(event) => { event.preventDefault(); openLegal('privacy'); }}>سياسة الخصوصية</a></p>
      </details>
    </div>
  </>;
}
