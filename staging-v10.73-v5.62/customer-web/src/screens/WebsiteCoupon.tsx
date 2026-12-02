import { useEffect, useRef, useState } from 'react';
import type { ViewModel } from '../app/types';

export function WebsiteCoupon({ v, surface }: { v: ViewModel; surface: 'home' | 'menu' | 'cart' | 'slide' }) {
  const coupon = v.coupon;
  const [dismissed, setDismissed] = useState('');
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!coupon?.code || coupon.percent <= 0 || coupon.code === dismissed) return null;
  if (surface === 'slide' ? !v.couponSlide : !coupon.on) return null;
  if (surface === 'menu' && (coupon.screens === 'الرئيسية فقط' || v.menuQuery.trim())) return null;
  if (surface === 'cart' && (coupon.screens !== 'الرئيسية والقائمة والسلة' || v.promoCode)) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(coupon!.code);
      window.clearTimeout(timer.current);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 2500);
    } catch { setCopied(false); }
  }

  return <section aria-label="كود خصم" className={surface === 'slide' ? 'cc-code-slide' : 'cc-website-coupon'}>
    <div className="cc-website-coupon-message">
      <span>كود خصم</span>
      <strong>{coupon.title || `خصم ${coupon.percent}% على طلبك`}</strong>
      {coupon.details && <small>{coupon.details}</small>}
    </div>
    <div className="cc-website-coupon-code">
      <bdi dir="ltr">{coupon.code}</bdi>
      <button type="button" onClick={copy} aria-live="polite">{copied ? '✓ تم النسخ' : 'نسخ'}</button>
    </div>
    {surface !== 'slide' && coupon.closable && <button type="button" className="cc-website-coupon-dismiss"
      onClick={() => setDismissed(coupon.code)} aria-label="إخفاء كود الخصم">×</button>}
  </section>;
}
