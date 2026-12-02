import React, { useLayoutEffect, useRef } from 'react';
import type { ViewModel } from '../app/types';

export function AddressPicker({ v }: { v: ViewModel }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number>();
  const T = v.t;
  useLayoutEffect(() => {
    const sheet = dialog.current;
    sheet?.showModal();
    return () => { window.clearTimeout(closeTimer.current); sheet?.close(); };
  }, []);

  function close() {
    if (closeTimer.current !== undefined) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.closeAddressPicker(); return; }
    dialog.current?.setAttribute('data-closing', '');
    closeTimer.current = window.setTimeout(v.closeAddressPicker, 240);
  }

  return <dialog ref={dialog} className="cc-address-picker" aria-labelledby="cc-address-picker-title"
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.currentTarget === event.target) close(); }}>
    <div className="cc-address-picker-body">
      <span className="cc-sheet-handle" aria-hidden="true" />
      <header>
        <h2 id="cc-address-picker-title">{T['common.deliverTo']}</h2>
        <button type="button" className="cc-sheet-close" onClick={close} aria-label={T['sheet.close']} autoFocus>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div className="cc-sheet-addresses">
        {v.hasSaved && v.savedList.map((address) => <div key={address.id} className="cc-sheet-address" data-selected={address.selected}>
          <button type="button" className="cc-sheet-address-select" aria-pressed={address.selected} onClick={address.pick}>
            <span className="cc-sheet-address-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
            </span>
            <span className="cc-sheet-address-copy">
              <strong>{address.label}</strong> <small>{address.area}</small>
              <span>{[address.street, address.details].filter(Boolean).join(' · ')}</span>
              {address.delivery && <span>{address.delivery}</span>}
            </span>
            <span className="cc-sheet-address-radio" aria-hidden="true" />
          </button>
          <button type="button" className="cc-sheet-address-edit" onClick={address.edit} aria-label={T['common.edit'] + ' ' + address.label}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5 4 4m-15 7 1 4 4-1L21 7a2.8 2.8 0 0 0-4-4L4 16Z" /></svg>
          </button>
        </div>)}
      </div>
      <button type="button" className="cc-sheet-address-add" onClick={v.addAddress}><span aria-hidden="true">+</span> {T['sheet.addAddress']}</button>
    </div>
  </dialog>;
}

export function AddressRemovalDialog({ removal, t }: {
  removal: NonNullable<ViewModel['addressRemoval']>;
  t: ViewModel['t'];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const sheet = dialog.current;
    sheet?.showModal();
    return () => sheet?.close();
  }, []);

  return <dialog ref={dialog} className="cc-address-picker" aria-labelledby="cc-address-remove-title"
    aria-describedby="cc-address-remove-detail"
    onCancel={event => { event.preventDefault(); removal.cancel(); }}>
    <div className="cc-address-picker-body cc-address-remove-body" aria-busy={removal.busy}>
      <h2 id="cc-address-remove-title">{t['address.confirmRemove']}</h2>
      <p id="cc-address-remove-detail">{removal.name}</p>
      {removal.failed && <p role="alert">{t['address.removeFailed']}</p>}
      <div className="cc-address-remove-actions">
        <button type="button" className="cc-link-pill" onClick={removal.cancel} disabled={removal.busy} autoFocus>
          {t['address.keep']}
        </button>
        <button type="button" className="cc-handoff-primary" onClick={removal.confirm} disabled={removal.busy}>
          {t[removal.busy ? 'address.removing' : 'address.remove']}
        </button>
      </div>
    </div>
  </dialog>;
}
