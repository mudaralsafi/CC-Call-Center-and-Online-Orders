import React, { useEffect, useRef, useState } from 'react';
import { CustomerRequestError, customerRequest } from '../api/cityCenterGateway';
import type { ViewModel } from '../app/types';
import { formatIraqiPhone } from '../lib/format';

const types = ['delivery-delay', 'missing-or-wrong', 'food-quality', 'driver-behavior', 'app-issue', 'other'] as const;
const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxPhoto = 2 * 1024 * 1024;

function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ComplaintScreen({ v }: { v: ViewModel }) {
  const t = v.t;
  const linkedOrder = v.complaintOrderNo;
  const [category, setCategory] = useState('');
  const [order, setOrder] = useState('');
  const [details, setDetails] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!photo) { setPreview(''); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef('');
  const submitting = useRef(false);
  const remaining = [...details.trim()].length < 10;
  const availableTypes = v.complaintTypes.length ? Array.from(new Set(v.complaintTypes)).map(label => ({ id: label, label }))
    : types.map(id => ({ id, label: t['complaint.type.' + id] }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !category || remaining || !v.addrPhone) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const attachment = photo ? { type: photo.type, data: await readPhoto(photo) } : undefined;
      requestId.current ||= crypto.randomUUID();
      const result = await customerRequest<{ reference: string }>('complaint-submit', {
        requestId: requestId.current, category: v.complaintTypes.length ? 'other' : category,
        ...(v.complaintTypes.length ? { categoryLabel: category } : {}),
        details, orderNo: linkedOrder || order || undefined, photo: attachment,
      });
      if (!/^CP-\d+$/.test(result.reference)) throw new Error('Invalid complaint confirmation');
      setReference(result.reference);
      window.scrollTo(0, 0);
    } catch (cause) {
      const uncertain = Boolean(requestId.current) && (!(cause instanceof CustomerRequestError) || cause.status >= 500);
      setRetry(uncertain);
      setError(t[uncertain ? 'complaint.trySame' : 'complaint.saveError']);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <main className="cc-complaint" data-screen-label="Complaint">
    <header className="cc-complaint-header">
      <button type="button" className="cc-round-back" onClick={v.goAccount} aria-label={t['common.back']} disabled={busy}>
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7M5 12h14" /></svg>
      </button>
      <strong>{t['complaint.title']}</strong>
    </header>
    {reference ? <section className="cc-complaint-sent" aria-live="polite">
      <span className="cc-complaint-check" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M20 6 9 17l-5-5" /></svg></span>
      <h1>{t['complaint.received']}</h1>
      <p>{t['complaint.receivedHint']}</p>
      <strong className="cc-complaint-reference">{t['complaint.reference']} <bdi dir="ltr">{reference}</bdi></strong>
      <div className="cc-complaint-actions">
        <button type="button" className="cc-handoff-primary" onClick={v.goAccount}>{t['complaint.backAccount']}</button>
        <button type="button" className="cc-complaint-home" onClick={v.goHome}>{t['nav.home']}</button>
      </div>
    </section> : <form onSubmit={submit}>
      <div className="cc-complaint-intro"><h1>{t['complaint.intro']}</h1><p>{t['complaint.introHint']}</p></div>
      <fieldset className="cc-complaint-fields" disabled={busy || retry}>
        <div className="cc-complaint-field">
          <h2 id="cc-complaint-type-label">{t['complaint.type']} <span className="cc-complaint-required">*</span></h2>
          <div className="cc-complaint-options" role="group" aria-labelledby="cc-complaint-type-label">
            {availableTypes.map(({ id, label }) => <button key={id} type="button" aria-pressed={id === category} onClick={() => setCategory(id)}>{label}</button>)}
          </div>
        </div>
        {linkedOrder ? <div className="cc-complaint-field">
          <h2>{t['complaint.linkedOrder']}</h2>
          <p className="cc-complaint-phone" data-testid="complaint-linked-order">
            <bdi dir="ltr">{/^\d+$/.test(linkedOrder) ? 'CC-' + linkedOrder : linkedOrder}</bdi>
          </p>
        </div> : v.history.length > 0 && <div className="cc-complaint-field">
          <h2 id="cc-complaint-order-label">{t['complaint.order']} <small>{t['complaint.optional']}</small></h2>
          <div className="cc-complaint-orders cc-x" role="group" aria-labelledby="cc-complaint-order-label">
            {v.history.slice(0, 10).map((entry) => <button type="button" key={entry.no} aria-pressed={entry.no === order} onClick={() => setOrder(entry.no === order ? '' : entry.no)}>
              <bdi dir="ltr">{/^\d+$/.test(entry.no) ? 'CC-' + entry.no : entry.no}</bdi><small>{entry.when}</small>
            </button>)}
          </div>
        </div>}
        <div className="cc-complaint-field">
          <label htmlFor="cc-complaint-details">{t['complaint.details']} <span className="cc-complaint-required">*</span></label>
          <textarea id="cc-complaint-details" rows={5} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t['complaint.example']} aria-describedby="cc-complaint-min" />
          <div className="cc-complaint-count"><span id="cc-complaint-min">{t['complaint.min']}</span><bdi dir="ltr">{details.length} / 500</bdi></div>
        </div>
        <div className="cc-complaint-field">
          <label htmlFor="cc-complaint-photo">{t['complaint.photo']} <small>{t['complaint.optional']}</small></label>
          {photo && preview ? <div className="cc-complaint-photo-preview">
            <img src={preview} alt="الصورة المرفقة" />
            <button type="button" onClick={() => { setPhoto(null); if (fileInput.current) fileInput.current.value = ''; }}>{t['complaint.removePhoto']}</button>
          </div> : <label className="cc-complaint-upload" htmlFor="cc-complaint-photo">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="15" cy="8" r="1"/></svg>
            <span>{t['complaint.addPhoto']}</span>
          </label>}
          <input ref={fileInput} className="cc-visually-hidden" id="cc-complaint-photo" type="file" hidden={Boolean(photo)} accept={photoTypes.join(',')} onChange={(event) => {
            const selection = event.currentTarget.files?.[0];
            if (!selection) return;
            if (!photoTypes.includes(selection.type) || selection.size > maxPhoto) {
              event.currentTarget.value = '';
              setPhoto(null);
              setError(t['complaint.photoError']);
            } else { setPhoto(selection); setError(''); }
          }} />
        </div>
        <div className="cc-complaint-field">
          <h2>{t['complaint.contact']}</h2><p className="cc-complaint-phone">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></svg>
            {v.addrPhone ? <bdi dir="ltr">{formatIraqiPhone(v.addrPhone)}</bdi> : t['complaint.phoneNeeded']}
          </p>
        </div>
      </fieldset>
      {error && <p className="cc-complaint-error" role="alert">{error}</p>}
      <div className="cc-complaint-submit"><button type="submit" className="cc-handoff-primary" disabled={busy || !category || remaining || !v.addrPhone}>
        {t[busy ? 'complaint.sending' : retry ? 'complaint.retry' : !category ? 'complaint.pickType' : remaining ? 'complaint.enterDetails' : 'complaint.send']}
      </button></div>
    </form>}
  </main>;
}
