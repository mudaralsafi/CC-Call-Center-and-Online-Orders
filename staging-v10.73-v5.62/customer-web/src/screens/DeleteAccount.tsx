import { useRef, useState } from 'react';
import { sx } from '../lib/sx';

export function DeleteAccount({ confirm }: { confirm: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setError(false);
    setBusy(true);
    try {
      await confirm();
      dialog.current?.close();
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return <div style={sx('text-align:center;padding-top:14px')}>
    <button type="button" className="cc-delete-account-link" onClick={() => { setError(false); dialog.current?.showModal(); }}>حذف الحساب</button>
    <dialog ref={dialog} className="cc-delete-account" role="alertdialog" aria-labelledby="cc-delete-account-title" aria-describedby="cc-delete-account-description"
      onCancel={event => { if (submitting.current) event.preventDefault(); }} onClick={event => {
        if (event.target === dialog.current && !submitting.current) dialog.current?.close();
      }}>
      <div className="cc-delete-account-body" aria-busy={busy}>
        <span aria-hidden="true" style={sx('display:inline-grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--color-accent-100)')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>
        </span>
        <h2 id="cc-delete-account-title">حذف الحساب؟</h2>
        <p id="cc-delete-account-description">راح ينحذف حسابك وعناوينك المحفوظة نهائياً وتفقد الوصول لطلباتك السابقة. المطعم يحتفظ بسجلات الطلبات.</p>
        {error && <p role="alert">تعذّر تأكيد حذف الحساب. تحقّق من الاتصال وحاول مرة ثانية.</p>}
        <button type="button" className="cc-handoff-primary" disabled={busy} onClick={remove}>{busy ? 'جارٍ حذف الحساب…' : 'نعم، احذف حسابي'}</button>
        <button type="button" className="cc-delete-cancel" disabled={busy} onClick={() => dialog.current?.close()} autoFocus>إلغاء</button>
      </div>
    </dialog>
  </div>;
}
