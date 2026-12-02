import { useLayoutEffect, useRef, useState } from 'react';
import type { ViewModel } from '../app/types';

const icons = {
  home: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  menu: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
  orders: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  addresses: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  account: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  contact: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  complaint: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
};

export function StoreDrawer({ v, onClose }: { v: ViewModel; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<number>();
  const [closing, setClosing] = useState(false);
  const phone = v.contactPhone.replace(/[^\d+]/g, '');
  useLayoutEffect(() => {
    const sheet = dialog.current;
    sheet?.showModal();
    return () => { window.clearTimeout(timer.current); sheet?.close(); };
  }, []);

  function close() {
    if (timer.current !== undefined) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return; }
    setClosing(true);
    timer.current = window.setTimeout(onClose, 240);
  }
  function open(action: () => void) { onClose(); action(); }
  function entry(label: string, icon: keyof typeof icons, action: () => void, current = false) {
    return <button type="button" onClick={() => open(action)} aria-current={current ? 'page' : undefined}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icons[icon]} /></svg>
      {label}
    </button>;
  }

  return <dialog ref={dialog} className="cc-store-drawer" aria-label="القائمة الجانبية" data-closing={closing || undefined}
    onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.currentTarget === event.target) close(); }}>
    <div className="cc-store-drawer-panel">
      <header><img src={v.brandLogo} alt={v.brandName} /><button type="button" onClick={close} aria-label="إغلاق" autoFocus>×</button></header>
      {v.isSignedIn ? <button className="cc-store-drawer-account" type="button" onClick={() => open(v.goAccount)}>
        <strong>{v.profileName}</strong><bdi dir="ltr">{v.addrPhone}</bdi>
      </button> : <section className="cc-store-drawer-guest">
        <strong>أهلاً بيك</strong><p>سجّل دخولك حتى تتابع طلباتك وتحفظ عناوينك</p>
        <button type="button" onClick={() => open(v.goSignin)}>تسجيل الدخول</button>
      </section>}
      <nav>
        {entry('الرئيسية', 'home', v.goHome, v.isLanding)}
        {entry('قائمة الطعام', 'menu', v.goMenu, v.menuCurrent)}
        {entry('طلباتي', 'orders', v.goOrders)}
        {entry('عناوين التوصيل', 'addresses', v.manageAddresses)}
        <hr />
        {entry('حسابي', 'account', v.goAccount)}
        {entry('الشكاوى والمقترحات', 'complaint', v.goComplaint)}
        {phone && <a href={`tel:${phone}`}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={icons.contact} /></svg>اتصل بنا</a>}
      </nav>
    </div>
  </dialog>;
}
