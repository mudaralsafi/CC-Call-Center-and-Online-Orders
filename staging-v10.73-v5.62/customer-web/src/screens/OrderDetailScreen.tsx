import { useEffect, useState } from 'react';
import { getBootstrap } from '../api/cityCenterGateway';
import { activeOrder } from '../app/orderStatus';
import type { ViewModel } from '../app/types';
import { fill, money } from '../lib/format';

const titles = {
  waiting: ['تم استلام طلبك', 'وصل طلبك إلى المطعم'],
  accepted: ['جارٍ تحضير طلبك', 'يتم تحضير طلبك الآن'],
  dispatched: ['طلبك في الطريق', 'السائق في طريقه إليك'],
  delivered: ['تم التوصيل', ''], cancelled: ['ملغي', ''],
  failed: ['تعذّر التوصيل', ''], unknown: ['حالة الطلب غير متاحة حالياً', ''],
};
const stages = ['تم استلام الطلب', 'قيد التحضير', 'في الطريق', 'تم التوصيل'];
type Detail = NonNullable<ViewModel['orderDetail']>;
type Branch = { id?: string; branch_id?: string; code?: string; legacy_name?: string; name_en?: string; name_ar?: string; support_phone?: string };

function BranchSupport({ branch }: { branch: string }) {
  const [directory, setDirectory] = useState<Branch[]>([]);
  useEffect(() => {
    let mounted = true;
    getBootstrap().then(data => {
      if (mounted && Array.isArray(data.branches)) setDirectory(data.branches);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const key = branch.trim().toLowerCase();
  const matches = directory.filter(row => [row.branch_id, row.id, row.code, row.legacy_name, row.name_ar, row.name_en]
    .some(value => value?.trim().toLowerCase() === key));
  const record = matches.length === 1 ? matches[0] : undefined;
  const phone = record?.support_phone?.trim() || '';
  const dial = phone.replace(/[\s()-]/g, '');
  const callable = /^\+?[0-9]{7,15}$/.test(dial);
  return <div className="cc-od-card cc-od-branch">
    <span>يتابع طلبك {record?.name_ar || branch}{callable && <><br /><bdi dir="ltr">{phone}</bdi></>}</span>
    {callable && <a href={'tel:' + dial}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>اتصل بالمطعم</a>}
  </div>;
}

export function OrderDetailScreen({ v, detail }: { v: ViewModel; detail: Detail }) {
  const active = activeOrder(detail.status);
  const [title, subtitle] = titles[detail.status];
  const totalLabel = v.t['common.currency'];
  const amounts = [
    { label: 'المجموع', value: detail.subtotal },
    { label: 'أجرة التوصيل', value: detail.deliveryFee },
    { label: 'خصم', value: detail.discount, discount: true },
  ];
  return <main className="cc-od" data-screen-label="Order detail">
    <header className="cc-od-head">
      <button type="button" className="cc-round-back" onClick={v.goOrders} aria-label="رجوع">
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7M5 12h14" /></svg>
      </button>
      <div><strong>طلب <bdi dir="ltr">#{v.orderNo}</bdi></strong><small>{detail.date}</small></div>
      {!active && <span className="cc-od-badge" data-delivered={detail.status === 'delivered'}>{title}</span>}
    </header>
    <p className={v.orderDelayed ? 'cc-order-tracking-warning' : 'cc-visually-hidden'} role="status" data-testid="confirmed-order-status">
      {v.orderDelayed ? v.t['tracking.delayed'] : v.orderStatusLabel}
    </p>
    {v.orderOverdue && <p className="cc-order-tracking-warning" role="status">{v.t['tracking.overdue']}</p>}
    {v.trackingInterrupted && <p className="cc-order-tracking-warning" role="status">{v.t['tracking.connection']}</p>}
    {active && <>
      <section className="cc-od-title"><h1>{title}</h1><p>{subtitle}</p></section>
      <div className="cc-od-card cc-od-tracking">
        {v.orderEta !== null && <div className="cc-od-eta"><span>وقت الوصول المتوقع</span><strong>{v.orderEta} {v.orderEta >= 3 && v.orderEta <= 10 ? 'دقائق' : 'دقيقة'}</strong></div>}
        <div className="cc-od-bars" aria-hidden="true">{stages.map((stage, i) => <i key={stage} data-filled={i <= v.orderStage} />)}</div>
        <ol aria-label="حالة الطلب">{stages.map((stage, i) =>
          <li key={stage} data-done={i < v.orderStage} aria-current={i === v.orderStage ? 'step' : undefined}>
            <i aria-hidden="true">{i < v.orderStage && <svg width="12" height="12" viewBox="0 0 24 24" stroke="white" fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}</i>
            <span>{stage}</span><small>{i < v.orderStage ? detail.times[i] : i === v.orderStage ? 'الآن' : ''}</small>
          </li>)}</ol>
      </div>
      <p className="cc-od-updating">يتم تحديث الحالة تلقائياً</p>
      {detail.branch && <BranchSupport branch={detail.branch} />}
    </>}
    <section className="cc-od-card cc-od-items"><h2>الأصناف</h2>
      {v.orderLines.map((line, i) => <div key={i} className="cc-od-line">
        {line.quantity !== undefined && <bdi className="cc-od-qty" dir="ltr">×{line.quantity}</bdi>}
        <div><span>{line.name || line.title}</span>
          {line.modifiers.length > 0 && <ul className="cc-confirmation-modifiers">{line.modifiers.map(option =>
            <li key={option.name}><bdi>{option.quantity} × {option.name}</bdi></li>)}</ul>}
          {line.note && <p className="cc-confirmation-item-note">{fill(v.t['line.note'], { text: line.note })}</p>}
        </div>
        {typeof line.amount === 'number' && <strong>{money(line.amount)} <small>{totalLabel}</small></strong>}
      </div>)}
      <div className="cc-od-amounts">{amounts.map(({ label, value, discount }) =>
        typeof value === 'number' && (!discount || value > 0) && <div key={label} data-discount={Boolean(discount)}><span>{label}</span><b>{discount && '−'}{money(value)} {totalLabel}</b></div>)}</div>
      <div className="cc-od-total"><b>الإجمالي</b><strong>{v.orderTotal} <small>{totalLabel}</small></strong></div>
    </section>
    <section className="cc-od-card cc-od-address">
      {v.orderAddress && <><h2>التوصيل إلى</h2><strong>{v.orderAddress.street}</strong><div>{v.orderAddress.area} · <bdi dir="ltr">{v.orderAddress.phone}</bdi></div></>}
      <h2>الدفع</h2><span>{detail.cashLabel}</span>
    </section>
    <footer className="cc-od-actions">
      <button type="button" className="cc-handoff-primary" onClick={detail.reorder}>أعد نفس الطلب</button>
      <button type="button" onClick={() => v.goOrderComplaint(v.orderNo)}>مشكلة بالطلب؟</button>
    </footer>
  </main>;
}
