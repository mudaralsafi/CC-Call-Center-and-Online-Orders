import { useState } from 'react';
import legalDraft from '../config/legal-draft.json';

export function LegalScreen({ page, back, phone }: { page: 'terms' | 'privacy'; back: () => void; phone: string }) {
  const [open, setOpen] = useState(0);
  const dial = phone.replace(/[^\d+]/g, '');
  return <main data-screen-label="Legal" className="cc-legal">
    <button type="button" className="cc-round-back" onClick={back} aria-label="رجوع">
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    </button>
    <h1>{page === 'privacy' ? 'سياسة الخصوصية' : 'الشروط والأحكام'}</h1>
    <p className="cc-legal-date">آخر تحديث <bdi dir="ltr">02/12/2026</bdi></p>
    <div className="cc-legal-card">
      {legalDraft[page].map(([title, body], index) => <div key={title}>
        <button type="button" aria-expanded={open === index} aria-controls={`legal-${index}`}
          onClick={() => setOpen(open === index ? -1 : index)}>
          <span>{index + 1}. {title}</span><span aria-hidden="true">{open === index ? '−' : '+'}</span>
        </button>
        <p id={`legal-${index}`} hidden={open !== index}>{body}</p>
      </div>)}
    </div>
    {dial && <div className="cc-legal-contact"><span><strong>هل لديك استفسار؟</strong><small>تواصل معنا</small></span>
      <a href={`tel:${dial}`}>اتصال</a>
    </div>}
  </main>;
}
