import { useLayoutEffect, useRef } from 'react';

export function OrderFailureSheet({ dismiss, retry, cart }: {
  dismiss: () => void; retry: () => void; cart: () => void;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const timer = useRef<number>();
  useLayoutEffect(() => {
    const dialog = sheet.current;
    dialog?.showModal();
    return () => { window.clearTimeout(timer.current); dialog?.close(); };
  }, []);

  function close(next = dismiss) {
    if (timer.current !== undefined) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { next(); return; }
    sheet.current?.setAttribute('data-closing', '');
    timer.current = window.setTimeout(next, 240);
  }

  return <dialog ref={sheet} role="alertdialog" aria-labelledby="cc-order-failed-title" aria-describedby="cc-order-failed-note"
    className="cc-address-picker cc-order-failed" dir="rtl"
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="cc-address-picker-body">
      <span className="cc-order-failed-icon"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 2 11 13M22 2 15 22l-4-9-9-4z" />
      </svg></span>
      <h2 id="cc-order-failed-title">تعذّر تأكيد إرسال الطلب</h2>
      <p id="cc-order-failed-note">سلتك محفوظة. حاول مرة أخرى للتحقق من نفس الطلب دون تكراره.</p>
      <button className="cc-handoff-primary" type="button" autoFocus onClick={() => close(retry)}>حاول مرة ثانية</button>
      <button className="cc-order-failed-back" type="button" onClick={() => close(cart)}>العودة إلى السلة</button>
    </div>
  </dialog>;
}
