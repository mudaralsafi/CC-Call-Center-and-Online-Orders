import React from 'react';
import { sx } from '../lib/sx';
import { fill, formatIraqiPhone, profileBirthDate, westernDigits, PHONE_CODE_LENGTH } from '../lib/format';
import { orderProgress } from '../app/orderStatus';
import { ImageArea } from '../components/ImageArea';
import { DeliveryNotice, Storefront } from './Storefront';
import { AddressPicker, AddressRemovalDialog } from './AddressPicker';
import { AccountHelp } from './AccountHelp';
import { ComplaintScreen } from './ComplaintScreen';
import { OrderDetailScreen } from './OrderDetailScreen';
import { AddressListScreen } from './AddressListScreen';
import { DeleteAccount } from './DeleteAccount';
import { LegalScreen } from './LegalScreen';
import { WebsiteCoupon } from './WebsiteCoupon';
import type { ViewModel } from '../app/types';
import { version } from '../../package.json';

const AddressPinMap = React.lazy(() => import('./AddressPinMap'));
function IraqDialCode() {
  return <span className="cc-iraq-dial" dir="ltr">
    <svg aria-hidden="true" width="24" height="16" viewBox="0 0 30 20"><path fill="#fff" d="M0 0h30v20H0z" />
      <path fill="#ce1126" d="M0 0h30v6.67H0z" /><path fill="#000" d="M0 13.33h30V20H0z" />
      <text x="15" y="12.3" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#007a3d" fontFamily="sans-serif">الله أكبر</text>
    </svg><b>+964</b>
  </span>;
}

function ProfileBirthday({ value, change }: NonNullable<ViewModel['profileBirth']>) {
  const [year = '', month = '', day = ''] = value.split('-');
  const incomplete = Boolean(value) && (!day || !month || year.length < 4);
  const invalid = Boolean(value) && !incomplete && !profileBirthDate(value);
  function update(year: string, month: string, day: string) {
    change(year || month || day ? [year, month, day].join('-') : '');
  }
  const digits = (input: string) => westernDigits(input).replace(/[^0-9]/g, '');
  return <fieldset className="cc-profile-choice">
    <legend>تاريخ الميلاد <span>(اختياري)</span></legend>
    <div className="cc-date-parts" aria-describedby={invalid ? 'profile-date-error' : undefined}>
      <input aria-label="يوم" placeholder="يوم" inputMode="numeric" autoComplete="bday-day" maxLength={2} value={day} aria-invalid={invalid}
        onChange={event => update(year, month, digits(event.target.value))} />
      <input aria-label="شهر" placeholder="شهر" inputMode="numeric" autoComplete="bday-month" maxLength={2} value={month} aria-invalid={invalid}
        onChange={event => update(year, digits(event.target.value), day)} />
      <input aria-label="سنة" placeholder="سنة" inputMode="numeric" autoComplete="bday-year" maxLength={4} value={year} aria-invalid={invalid}
        onChange={event => update(digits(event.target.value), month, day)} />
    </div>
    {incomplete && <small>أكمل اليوم والشهر والسنة أو اتركها فارغة.</small>}
    {invalid && <small role="alert" id="profile-date-error">أدخل تاريخ ميلاد صحيحاً أو اترك الحقول فارغة.</small>}
  </fieldset>;
}
function DeliveryRecovery({ recovery, t }: { recovery: NonNullable<ViewModel['deliveryRecovery']>; t: ViewModel['t'] }) {
  return <>
    <p role="alert">{recovery.message}</p>
    <div className="cc-delivery-recovery-actions">
      {recovery.retry && <button type="button" className="cc-link-pill" onClick={recovery.retry}
        disabled={recovery.busy || recovery.retryDisabled}>{t['checkout.retryDelivery']}</button>}
      <button type="button" className="cc-link-pill" onClick={recovery.changeAddress}
        disabled={recovery.busy}>{t['checkout.changeAddress']}</button>
    </div>
  </>;
}

/** Keep element and section keys stable. Published appearance settings use them. */
export function AppScreens(v: ViewModel) {
  const T = v.t;
  const profilePhone = v.addrPhone;
  return (
    <div data-cc-element="shared.div.001" data-navigation={v.navigation} data-offline={v.offline ? '1' : undefined} dir={v.dir} lang={v.lang} className="cc-root" style={sx("margin:0 auto;min-height:100vh;display:flex;flex-direction:column;position:relative")}>
    {v.offline && <div className="cc-network-notice" role="status">
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 14 0M8.5 16.2a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
      </svg>
      <span>لا يوجد اتصال بالإنترنت</span>
      <span>جارٍ إعادة الاتصال…</span>
    </div>}
    {v.orderingPauseNotice
      ? <p className="cc-ordering-paused" role="status">{v.closedMessage}</p>
      : v.busyMessage && (v.isMenu || v.isCart || v.isCheckout) && <p className="cc-busy-notice" role="status">{v.busyMessage}</p>}

    {v.isMenu ? Storefront(v) : null}
    {v.addressPickerOpen && <AddressPicker v={v} />}
    {v.addressRemoval && <AddressRemovalDialog removal={v.addressRemoval} t={T} />}
    {v.legal && <LegalScreen key={v.legal.page} {...v.legal} phone={v.contactPhone} />}
    {v.complaintOpen && <ComplaintScreen key={v.complaintOrderNo ?? 'general'} v={v} />}
    {v.isAddressList && <AddressListScreen v={v} />}

    {v.isItem ? (<>
    <div data-cc-element="item.div.001" data-cc-section="item.page" data-screen-label="Item" className="cc-item-sheet">

    <div data-cc-element="item.div.002" data-cc-section="header" className="cc-item-back">
    <button data-cc-element="item.button.003" type="button" onClick={v.itemBack} aria-label={T['common.back']}><svg data-cc-element="item.svg.004" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    </div>
    
    <div data-cc-element="item.div.009" className="cc-item-hero"><ImageArea slot={v.itemImage} fallback={v.itemIcon} /></div>
    
    <div data-cc-element="item.div.010" className="cc-item-overview">
    <h1 data-cc-element="item.h3.011">{v.itemName}</h1>
    {v.itemDesc && <p data-cc-element="item.p.012">{v.itemDesc}</p>}
    <div data-cc-element="item.div.013" className="cc-item-price">{v.itemBase} <span data-cc-element="item.span.014">{T['item.basePriceSuffix']}</span></div>
    {v.reviewItemOptions && <p>{T['cart.reorderReviewOptions']}</p>}
    </div>

    {v.itemSizes.length > 0 && <section className="cc-item-option-card cc-size-picker">
      <header><h3>{T['item.sizeLabel']}</h3><span>{T['group.required']}</span></header>
      <fieldset>
        <legend className="cc-visually-hidden">{T['item.sizeLabel']}</legend>
        {v.itemSizes.map((size) => <label key={size.key}>
          <input className="cc-visually-hidden" type="radio" name="dish-size" checked={size.selected} onChange={size.pick} />
          <span>{size.label}</span><strong>{size.price} {T['common.currency']}</strong>
        </label>)}
      </fieldset>
    </section>}
    
    <div data-cc-element="item.div.015" data-cc-section="item.modifiers" className="cc-item-choices-label"><h2 data-cc-element="item.h6.016">{T['item.choicesHeading']}</h2></div>
    
    {(v.groups || []).map((g, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="item.div.017" data-cc-section="item.modifiers" className="cc-item-option-card">
    <div data-cc-element="item.div.018" style={sx("display:flex;align-items:flex-start;gap:12px;padding:14px 16px 12px")}>
    <span data-cc-element="item.span.019" style={sx("flex:1;min-width:0")}><span data-cc-element="item.span.020" style={sx("display:block;font:800 15px/1.35 var(--font-heading)")}>{g.name}</span><span data-cc-element="item.span.021" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{g.hint}</span></span>
    <span data-cc-element="item.span.022" style={sx(`flex:none;font:700 9.5px var(--font-heading);padding:5px 7px;background:${g.badgeBg};color:${g.badgeFg};border:2px solid ${g.badgeBc}`)}>{g.badge}</span>
    </div>
    
    {g.isQuota ? (<>
    <div data-cc-element="item.div.023" style={sx("background:#201e1d;color:#f3f2f2;padding:11px 16px")}>
    <div data-cc-element="item.div.024" style={sx("display:flex;align-items:baseline;justify-content:space-between")}><span data-cc-element="item.span.025" style={sx("font:800 12.5px var(--font-heading)")}>{g.quotaLabel}</span><span data-cc-element="item.span.026" style={sx("font-size:11px;color:var(--color-neutral-400)")}>{g.quotaLeft}</span></div>
    <div data-cc-element="item.div.027" style={sx("display:flex;gap:3px;margin-top:9px;height:6px")}>{(g.bars || []).map((b, $index) => (<React.Fragment key={$index}><span data-cc-element="item.span.028" style={sx(`flex:1;background:${b.bg}`)}></span></React.Fragment>))}</div>
    </div>
    </>) : null}
    
    {g.isPick ? (<>
    {(g.opts || []).map((o, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="item.button.029" onClick={o.pick} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:13px 16px;cursor:pointer")}>
    <span data-cc-element="item.span.030" style={sx(`flex:1;min-width:0;font-size:13px;line-height:1.45;font-weight:${o.w};color:${o.fg};text-decoration:${o.deco}`)}>{o.n}</span>
    <span data-cc-element="item.span.031" style={sx(`flex:none;font:700 12px var(--font-heading);color:${o.priceFg};white-space:nowrap`)}>{o.plus}</span>
    <span data-cc-element="item.span.032" style={sx(`flex:none;width:20px;height:20px;border:2px solid ${o.dotBc};border-radius:${o.dotRadius};display:flex;align-items:center;justify-content:center;background:${o.boxBg}`)}>
    <span data-cc-element="item.span.033" style={sx(`width:8px;height:8px;border-radius:${o.dotRadius};background:${o.dotBg};opacity:${o.dotOp}`)}></span>
    <svg data-cc-element="item.svg.034" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" style={sx(`position:absolute;opacity:${o.tick}`)}><path d="M20 6 9 17l-5-5"></path></svg>
    </span>
    </button>
    </React.Fragment>))}
    </>) : null}
    
    {g.isCount ? (<>
    {(g.opts || []).map((o, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="item.div.035" style={sx("display:flex;align-items:center;gap:12px;border-top:1px solid var(--color-divider);padding:10px 16px")}>
    <span data-cc-element="item.span.036" style={sx("flex:1;min-width:0")}><span data-cc-element="item.span.037" style={sx(`display:block;font-size:13px;line-height:1.45;font-weight:${o.w};color:${o.fg}`)}>{o.n}</span><span data-cc-element="item.span.038" style={sx(`display:block;font:600 10.5px var(--font-heading);color:${o.priceFg};margin-top:2px`)}>{o.plus}</span></span>
    <span data-cc-element="item.span.039" style={sx(`flex:none;display:flex;align-items:center;border:2px solid ${o.bc}`)}>
    <button data-cc-element="item.button.040" onClick={o.dec} style={sx(`width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer;opacity:${o.decOp}`)}><svg data-cc-element="item.svg.041" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="item.span.042" style={sx("font:800 13px var(--font-heading);width:26px;text-align:center")}>{o.count}</span>
    <button data-cc-element="item.button.043" onClick={o.inc} style={sx(`width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;cursor:pointer;background:${o.incBg};opacity:${o.incOp}`)}><svg data-cc-element="item.svg.044" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={o.incFg} strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </span>
    </div>
    </React.Fragment>))}
    </>) : null}
    
    </div>
    </React.Fragment>))}
    
    <div data-cc-element="item.div.045" data-cc-section="item.notes" className="cc-item-note-card" style={sx("padding:14px 16px 16px")}>
    <h5 data-cc-element="item.h5.046" style={sx("margin:0;font-size:15px")}>{v.itemNotesTitle}</h5>
    <p data-cc-element="item.p.047" style={sx("margin:5px 0 11px;font-size:11.5px;color:var(--color-neutral-600);line-height:1.7")}>{v.itemNotesHint}</p>
    <textarea data-cc-element="item.textarea.048" value={v.notes} onChange={v.onNotes} placeholder={T['item.notesPlaceholder']} rows={3} maxLength={v.itemNoteMax} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:11px;font-size:12.5px;line-height:1.6;resize:none")}></textarea>
    <div data-cc-element="item.div.049" style={sx("font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:6px")}>{v.notesCount}</div>
    </div>
    
    <div data-cc-element="item.div.050" style={sx("height:14px")}></div>
    
    <div data-cc-element="item.div.051" data-cc-section="item.actionBar" className="cc-safe-bar cc-item-actions">
    <div data-cc-element="item.div.052" className="cc-item-qty">
    <button data-cc-element="item.button.053" onClick={v.qtyDown} disabled={v.qtyDownDisabled} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg data-cc-element="item.svg.054" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${v.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg data-cc-element="item.svg.055" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${v.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="item.span.056" style={sx("font:800 15px var(--font-heading);width:28px;text-align:center")}>{v.qty}</span>
    <button data-cc-element="item.button.057" onClick={v.qtyUp} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg data-cc-element="item.svg.058" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </div>
    <button data-cc-element="item.button.059" onClick={v.addToCart} disabled={v.addDisabled} style={sx(`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:9px;border:0;font-family:var(--font-heading);font-size:14px;font-weight:700;padding:12px 14px;background:${v.addBg};color:${v.addFg}`)}><span data-cc-element="item.span.060">{v.addLabel}</span>{!v.addDisabled && <span data-cc-element="item.span.061">· {v.itemTotal} {T['common.currency']}</span>}</button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isCats ? (<>
    <div data-cc-element="categories.div.001" data-cc-section="categories.page" data-screen-label="Categories" style={sx("flex:1")}>
    <div data-cc-element="categories.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:1px solid var(--cc-line)")}>
    <button data-cc-element="categories.button.003" onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="categories.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="categories.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['categories.title']}</span>
    <span data-cc-element="categories.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="categories.div.007" style={sx("padding:17px 16px 13px")}>
    <h3 data-cc-element="categories.h3.008" style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['categories.heading']}</h3>
    <p data-cc-element="categories.p.009" style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['categories.body']}</p>
    </div>
    <div data-cc-element="categories.div.010" className="cc-category-grid">
    {v.cats.map((c) => (<React.Fragment key={c.key}>
    <button data-cc-element="categories.button.011" onClick={c.pick} className="cc-category-tile">
    <span data-cc-element="categories.span.012" className="cc-category-tile-art"><ImageArea slot={c.image} fallback={c.icon} lazy /></span>
    <span data-cc-element="categories.span.013" className="cc-category-tile-label">{c.full}</span>
    </button>
    </React.Fragment>))}
    </div>
    </div>
    </>) : null}
    
    {v.isCart ? (<>
    <div data-cc-element="cart.div.001" data-screen-label="Cart" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    
    <div data-cc-element="cart.div.002" data-cc-section="header" className="cc-cart-header">
    <button data-cc-element="cart.button.003" onClick={v.goMenu} className="cc-round-back" aria-label={T['common.back']}><svg data-cc-element="cart.svg.004" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="cart.span.005" style={sx("flex:1;min-width:0")}><span data-cc-element="cart.span.006" style={sx("display:block;font:700 16px var(--font-heading)")}>{T['cart.title']}</span><span data-cc-element="cart.span.007" style={sx("display:block;font-size:11.5px;color:var(--cc-muted);margin-top:1px")}>{v.brandName}{v.hasDeliveryAddress && ` · ${v.areaName}`}{v.areaMins > 0 && ` · ${v.areaMins} ${T['common.minutes']}`}</span></span>
    <img data-cc-element="cart.img.008" src={v.brandLogo} alt="" style={sx("height:28px;width:auto;max-width:96px;object-fit:contain;flex:none")} />
    </div>
    {!v.deliveryRecovery && !v.orderingPauseNotice && <DeliveryNotice v={v} />}
    <WebsiteCoupon v={v} surface="cart" />
    {v.deliveryRecovery && <div data-cc-element="cart.div.092" data-testid="delivery-recovery" className="cc-delivery-recovery">
      <DeliveryRecovery recovery={v.deliveryRecovery} t={T} />
    </div>}
    {v.reorderReview.length > 0 && <section className="cc-reorder-review" aria-labelledby="cc-reorder-review-title">
      <h2 id="cc-reorder-review-title">{T['cart.reorderReview']}</h2>
      <ul>
        {v.reorderReview.map(line => <li key={line.id}>
          <strong>{line.title}</strong>
          <p>{T[line.canReview ? 'cart.reorderReviewOptions' : 'cart.reorderItemUnavailable']}</p>
          <div className="cc-order-history-actions">
            {line.canReview && <button type="button" className="cc-link-pill" onClick={line.review}>{T['cart.reorderReviewItem']}</button>}
            <button type="button" className="cc-link-pill" onClick={line.skip}>{T['cart.reorderSkipItem']}</button>
          </div>
        </li>)}
      </ul>
    </section>}
    
    {v.cartEmpty ? (<>
    <div data-cc-element="cart.div.009" className="cc-cart-empty">
    <span aria-hidden="true" className="cc-cart-empty-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18m-5 4a4 4 0 0 1-8 0" /></svg></span>
    <h1 data-cc-element="cart.h3.010">{v.emptyCartTitle}</h1>
    <p data-cc-element="cart.p.011" style={sx("margin:8px 0 24px;font-size:13px;color:var(--color-neutral-600);line-height:1.7")}>{v.emptyCartBody}</p>
    <button data-cc-element="cart.button.012" type="button" onClick={v.goMenu}>{T['cart.browseMenu']}<svg data-cc-element="cart.svg.013" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></button>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div data-cc-element="cart.div.014" data-cc-orderable>
    
    <div data-cc-element="cart.div.015" data-cc-section="cart.lines" style={sx("background:#fff;border-bottom:1px solid var(--cc-line)")}>
    <div data-cc-element="cart.div.016" style={sx("display:flex;align-items:flex-start;gap:12px;padding:15px 16px 12px")}>
    <span data-cc-element="cart.span.017" style={sx("flex:1;min-width:0")}><span data-cc-element="cart.span.018" style={sx("display:block;font:800 17px var(--font-heading)")}>{T['cart.title']}</span><span data-cc-element="cart.span.019" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{v.cartCount}</span></span>
    <button data-cc-element="cart.button.020" onClick={v.goMenu} style={sx("flex:none;display:flex;align-items:center;gap:6px;background:none;border:0;padding:0;cursor:pointer;font:800 11.5px var(--font-heading);color:var(--color-accent-700)")}><svg data-cc-element="cart.svg.021" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg>{T['cart.addMore']}</button>
    </div>
    {(v.lines || []).map((l, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="cart.div.022" style={sx("display:flex;gap:12px;padding:13px 16px;border-top:1px solid var(--color-divider)")}>
    <span data-cc-element="cart.span.023" style={sx("position:relative;flex:none;width:52px;height:52px;overflow:hidden")}><ImageArea slot={l.image} /></span>
    <span data-cc-element="cart.span.024" style={sx("flex:1;min-width:0")}>
    <span data-cc-element="cart.span.025" style={sx("display:flex;align-items:baseline;gap:10px")}><span data-cc-element="cart.span.026" style={sx("flex:1;font:800 13.5px/1.4 var(--font-heading)")}>{l.n}</span><span data-cc-element="cart.span.027" style={sx("font:800 13px var(--font-heading);white-space:nowrap")}>{l.total} <span data-cc-element="cart.span.028" style={sx("font-size:9px")}>{T['common.currency']}</span></span></span>
    {(l.notes || []).map((note, $index) => (<React.Fragment key={$index}>
    <span data-cc-element="cart.span.029" style={sx("display:block;font-size:11px;color:var(--color-neutral-700);line-height:1.6;margin-top:3px")}>{note}</span>
    </React.Fragment>))}
    <span data-cc-element="cart.span.030" style={sx("display:flex;align-items:center;gap:10px;margin-top:9px")}>
    <span data-cc-element="cart.span.031" style={sx("display:flex;align-items:center;border:1px solid var(--color-divider)")}>
    <button data-cc-element="cart.button.032" onClick={l.dec} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg data-cc-element="cart.svg.033" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${l.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg data-cc-element="cart.svg.034" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${l.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="cart.span.035" style={sx("font:800 13px var(--font-heading);width:26px;text-align:center")}>{l.qty}</span>
    <button data-cc-element="cart.button.036" onClick={l.inc} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg data-cc-element="cart.svg.037" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </span>
    <span data-cc-element="cart.span.038" style={sx("flex:1")}></span>
    {l.edit && <button data-cc-element="cart.button.090" type="button" className="cc-link-pill cc-cart-edit-item" onClick={l.edit} disabled={v.busy}>{T['cart.editItem']}</button>}
    </span>
    </span>
    </div>
    </React.Fragment>))}
    <button data-cc-element="cart.button.039" data-cc-section="cart.orderNote" onClick={v.toggleKitchenNote} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:14px 16px;cursor:pointer")}>
    <svg data-cc-element="cart.svg.040" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={sx("flex:none")}><path d="M4 3h16v18l-3-2-3 2-3-2-3 2z"></path><path d="M8 8h8"></path><path d="M8 12h5"></path></svg>
    <span data-cc-element="cart.span.041" style={sx("flex:1;min-width:0;font-size:13px")}>{v.kitchenNoteLabel}</span>
    <svg data-cc-element="cart.svg.042" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round" style={sx("flex:none")}><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    {v.kitchenNoteOpen ? (<>
    <div data-cc-element="cart.div.043" data-cc-section="cart.orderNote" style={sx("padding:0 16px 14px")}>
    <textarea data-cc-element="cart.textarea.044" value={v.orderNote} onChange={v.onOrderNote} placeholder={T['cart.orderNotePlaceholder']} rows={2} maxLength={v.orderNoteMax} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:11px;font-size:12.5px;line-height:1.6;resize:none")}></textarea>
    </div>
    </>) : null}
    </div>
    
    {v.showUpsell ? (<>
    <div data-cc-element="cart.div.045" data-cc-section="cart.upsell" style={sx("background:#fff;margin-top:10px;border-top:1px solid var(--cc-line);border-bottom:1px solid var(--cc-line)")}>
    <div data-cc-element="cart.div.046" style={sx("padding:15px 16px 12px")}><span data-cc-element="cart.span.047" style={sx("display:block;font:800 17px var(--font-heading)")}>{v.upsellTitle}</span><span data-cc-element="cart.span.048" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{v.upsellHint}</span></div>
    <div data-cc-element="cart.div.049" style={sx("display:flex;gap:2px;padding:0 16px 12px")}>
    {(v.upsellTabs || []).map((t, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="cart.button.050" onClick={t.pick} style={sx(`flex:1;min-width:0;box-sizing:border-box;cursor:pointer;padding:11px 8px;border:2px solid ${t.bc};background:${t.bg};color:${t.fg};font-family:var(--font-heading);font-size:12.5px;font-weight:${t.w}`)}>{t.label}</button>
    </React.Fragment>))}
    </div>
    <div data-cc-element="cart.div.051" className="cc-x" style={sx("display:flex;gap:2px;overflow-x:auto;padding:0 16px 16px")}>
    {(v.upsell || []).map((u, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="cart.div.052" style={sx("flex:none;width:118px;border:1px solid var(--color-divider);background:var(--color-bg)")}>
    <div data-cc-element="cart.div.053" style={sx("position:relative;height:88px;overflow:hidden")}><ImageArea slot={u.image} />
    <button data-cc-element="cart.button.054" onClick={u.add} style={sx("position:absolute;bottom:0;inset-inline-end:0;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:var(--color-accent);border:0;cursor:pointer")}><svg data-cc-element="cart.svg.055" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </div>
    <div data-cc-element="cart.div.056" style={sx("padding:9px 10px 11px")}>
    <div data-cc-element="cart.div.057" style={sx("font:700 11.5px/1.4 var(--font-heading);height:32px;overflow:hidden")}>{u.n}</div>
    <div data-cc-element="cart.div.058" style={sx("font:800 12.5px var(--font-heading);margin-top:5px")}>{u.price} <span data-cc-element="cart.span.059" style={sx("font-size:8.5px")}>{T['common.currency']}</span></div>
    </div>
    </div>
    </React.Fragment>))}
    </div>
    </div>
    </>) : null}
    
    
    {v.showPromo ? (<>
    <div data-cc-element="cart.div.060" data-cc-section="cart.promo" style={sx("background:#fff;margin-top:10px;border-top:1px solid var(--cc-line);border-bottom:1px solid var(--cc-line);padding:15px 16px 16px")}>
    <span data-cc-element="cart.span.061" style={sx("display:block;font:800 17px var(--font-heading)")}>{v.promoTitle}</span>
    <div data-cc-element="cart.div.062" style={sx("display:flex;gap:2px;margin-top:11px")}>
    <input data-cc-element="cart.input.063" value={v.promo} onChange={v.onPromo} placeholder={v.promoPlaceholder}
      aria-label={v.promoTitle} maxLength={40} readOnly={v.promoReadOnly}
      onKeyDown={event => { if (event.key === 'Enter' && !v.promoApplyDisabled) v.applyPromo(); }}
      style={sx("flex:1;min-width:0;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:12px;font-size:12.5px")} />
    <button data-cc-element="cart.button.064" type="button" onClick={v.applyPromo} disabled={v.promoApplyDisabled} style={sx("flex:none;border:1px solid var(--color-divider);background:none;cursor:pointer;font:800 11.5px var(--font-heading);padding:12px 16px")}>{T['cart.applyPromo']}</button>
    </div>
    <div className="cc-cart-promo-feedback">
      <div data-cc-element="cart.div.065" role="status" data-error={v.promoMessageIsError || undefined}>{v.promoMessage}</div>
      {v.promo.trim() && <button data-cc-element="cart.button.091" type="button" className="cc-link-pill"
        onClick={v.removePromo}>{v.promoRemoveLabel}</button>}
    </div>
    </div>
    </>) : null}
    
    
    <div data-cc-element="cart.div.066" data-cc-section="cart.summary" style={sx("background:#fff;margin-top:10px;border-top:1px solid var(--cc-line);border-bottom:1px solid var(--cc-line)")}>
    <div data-cc-element="cart.div.067" style={sx("padding:15px 16px 12px")}><span data-cc-element="cart.span.068" style={sx("display:block;font:800 17px var(--font-heading)")}>{T['cart.summaryTitle']}</span></div>
    <div data-cc-element="cart.div.069" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.070" style={sx("color:var(--color-neutral-700)")}>{T['cart.subtotal']}</span><span data-cc-element="cart.span.071" style={sx("font-weight:600")}>{v.cartSubtotal} {T['common.currency']}</span></div>
    {!v.deliveryRecovery && <>
    <div data-cc-element="cart.div.072" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.073" style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span data-cc-element="cart.span.074" style={sx(`font-weight:600;color:${v.feeFg}`)}>{v.feeLabel}</span></div>
    {v.showFreeHint ? (<>
    <div data-cc-element="cart.div.075" style={sx("padding:11px 16px;border-top:1px solid var(--color-divider);font-size:11.5px;color:var(--color-accent-700);font-weight:600")}>{v.freeHint}</div>
    </>) : null}
    {v.promoOn ? (<>
    <div data-cc-element="cart.div.076" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.077" style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.promoCode}</span><span data-cc-element="cart.span.078" style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.discount} {T['common.currency']}</span></div>
    </>) : null}
    <div data-cc-element="cart.div.079" style={sx("display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-top:1px solid var(--cc-line)")}><span data-cc-element="cart.span.080" style={sx("font:800 15px var(--font-heading)")}>{T['cart.orderTotal']}</span><span data-cc-element="cart.span.081" style={sx("font:800 19px var(--font-heading)")}>{v.total} <span data-cc-element="cart.span.082" style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    </>}
    </div>
    
    <div data-cc-element="cart.div.083" style={sx("height:14px")}></div>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div data-cc-element="cart.div.084" data-cc-section="cart.actionBar" className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;display:flex;align-items:stretch;gap:10px;background:var(--color-bg);border-top:1px solid var(--cc-line);padding:12px 16px 14px")}>
    <div data-cc-element="cart.div.085" style={sx("flex:none;display:flex;flex-direction:column;justify-content:center;border:2px solid var(--color-divider);background:#fff;padding:8px 11px")}>
    <span data-cc-element="cart.span.086" style={sx("font:700 8.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['cart.paymentLabel']}</span>
    <span data-cc-element="cart.span.087" style={sx("font:800 11.5px var(--font-heading);margin-top:2px")}>{T['cart.cashShort']}</span>
    </div>
    <button data-cc-element="cart.button.088" disabled={v.checkoutDisabled} onClick={v.goCheckout} className="cc-handoff-primary" style={sx("flex:1;min-width:0")}>{v.checkoutLabel}{!v.checkoutDisabled && <span data-cc-element="cart.span.089">· {v.total} {T['common.currency']}</span>}</button>
    </div>
    </>) : null}
    
    </div>
    </>) : null}
    
    {v.isCheckout ? (<>
    <div data-cc-element="checkout.div.001" data-cc-orderable data-screen-label="Checkout" style={sx("flex:1")}>
    <div data-cc-element="checkout.div.002" data-cc-section="header" className="cc-action-page-header">
    <button data-cc-element="checkout.button.003" onClick={v.goCart} className="cc-round-back" aria-label={T['common.back']}><svg data-cc-element="checkout.svg.004" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="checkout.span.005" className="cc-action-page-title">{T['checkout.title']}</span>
    <span data-cc-element="checkout.span.006" style={sx("width:20px")}></span>
    </div>
    {v.checkoutEta !== null && v.checkoutPricing?.deliveryFee != null && <div data-cc-element="checkout.div.007" data-cc-section="checkout.eta" style={sx("background:#201e1d;color:#f3f2f2;padding:13px 16px;display:flex;align-items:center;gap:11px")}>
    <svg data-cc-element="checkout.svg.008" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-400)" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3.5 2"></path></svg>
    <div data-cc-element="checkout.div.009" style={sx("flex:1")}><div data-cc-element="checkout.div.010" style={sx("font:800 13px var(--font-heading)")}>{v.areaName} {T['checkout.etaPrefix']} {v.checkoutEta} {T['common.minutes']}</div><div data-cc-element="checkout.div.011" style={sx("font-size:11px;color:var(--color-neutral-400);margin-top:3px")}>{T['checkout.areaFeeLabel']} {v.checkoutPricing.deliveryFee} {T['common.currency']}</div></div>
    </div>}
    {v.deliveryRecovery && <div data-cc-element="checkout.div.061" data-testid="delivery-recovery" className="cc-delivery-recovery">
      <DeliveryRecovery recovery={v.deliveryRecovery} t={T} />
    </div>}
    <div data-cc-element="checkout.div.012" data-cc-section="checkout.address" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div data-cc-element="checkout.div.013" style={sx("display:flex;align-items:center;justify-content:space-between;margin-bottom:8px")}><h6 data-cc-element="checkout.h6.014" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.addressLabel']}</h6><button data-cc-element="checkout.button.015" onClick={v.goAddress} style={sx("background:none;border:0;padding:0;cursor:pointer;font:700 11px var(--font-heading);color:var(--color-accent-700)")}>{T['common.edit']}</button></div>
    <div data-cc-element="checkout.div.016" style={sx("font-size:13px;font-weight:600;line-height:1.7")}>
      {v.checkoutAddress ? <>{v.checkoutAddress.street}<br /><span data-cc-element="checkout.span.017" style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.checkoutAddress.details && <>{v.checkoutAddress.details} · </>}<bdi dir="ltr">{formatIraqiPhone(v.addrPhone)}</bdi></span></> : T['checkout.chooseAddress']}
    </div>
    </div>
    <div data-cc-element="checkout.div.018" data-cc-section="checkout.time" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 data-cc-element="checkout.h6.019" style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.timeLabel']}</h6>
    <div data-cc-element="checkout.div.020" style={sx("display:grid;grid-template-columns:1fr 1fr;gap:2px")}>
    <button data-cc-element="checkout.button.021" onClick={v.pickAsap} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:${v.asapW};border:2px solid ${v.asapBc};background:${v.asapBg};color:${v.asapFg}`)}>{T['checkout.asap']}</button>
    <div data-cc-element="checkout.div.022" style={sx("display:flex;align-items:center;justify-content:center;gap:7px;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:600;border:2px solid var(--color-divider);color:var(--color-neutral-600);opacity:.45")}>{T['checkout.scheduled']}<span data-cc-element="checkout.span.023" style={sx("font:700 9px var(--font-heading);border:2px solid var(--color-divider);padding:3px 5px")}>{T['common.comingSoon']}</span></div>
    </div>
    </div>
    <div data-cc-element="checkout.div.024" data-cc-section="checkout.payment" style={sx("padding:14px 16px;border-bottom:1px solid var(--cc-line)")}>
    <h6 data-cc-element="checkout.h6.025" style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.paymentLabel']}</h6>
    <div data-cc-element="checkout.div.026" style={sx("display:flex;align-items:center;gap:11px;border:2px solid var(--color-accent);background:var(--color-accent-100);padding:13px 12px")}>
    <span data-cc-element="checkout.span.027" style={sx("width:17px;height:17px;border:2px solid var(--color-accent);border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none")}><span data-cc-element="checkout.span.028" style={sx("width:7px;height:7px;background:var(--color-accent);border-radius:50%")}></span></span>
    <span data-cc-element="checkout.span.029" style={sx("flex:1")}><span data-cc-element="checkout.span.030" style={sx("display:block;font:800 13px var(--font-heading)")}>{T['payment.cash']}</span>{v.checkoutPricing && <span data-cc-element="checkout.span.031" style={sx("display:block;font-size:11px;color:var(--color-neutral-700);margin-top:3px")}>{T['checkout.prepareCash']} {v.checkoutPricing.total} {T['checkout.forDriver']}</span>}</span>
    </div>
    <div data-cc-element="checkout.div.032" style={sx(`display:flex;align-items:center;gap:11px;border:2px solid var(--color-divider);border-top:0;padding:13px 12px;opacity:${v.cardOpacity}`)}>
    <span data-cc-element="checkout.span.033" style={sx("width:17px;height:17px;border:2px solid var(--color-neutral-500);border-radius:50%;flex:none")}></span>
    <span data-cc-element="checkout.span.034" style={sx("flex:1;font:800 13px var(--font-heading)")}>{T['payment.card']}</span>
    <span data-cc-element="checkout.span.035" style={sx("font:700 9.5px var(--font-heading);border:2px solid var(--color-divider);padding:4px 6px")}>{v.cardTag}</span>
    </div>
    </div>
    <div data-cc-element="checkout.div.036" data-cc-section="checkout.lines" style={sx("padding:14px 16px 6px")}><h6 data-cc-element="checkout.h6.037" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.orderLabel']} {v.cartCount}</h6></div>
    {(v.lines || []).map((l, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="checkout.div.038" data-cc-section="checkout.lines" style={sx("display:flex;gap:10px;padding:10px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}>
    <span data-cc-element="checkout.span.039" style={sx("font:800 12.5px var(--font-heading);color:var(--color-accent-700)")}>{l.qty}×</span>
    <span data-cc-element="checkout.span.040" style={sx("flex:1;line-height:1.6")}>{l.n}<br /><span data-cc-element="checkout.span.041" style={sx("font-size:11px;color:var(--color-neutral-600)")}>{l.noteLine}</span></span>
    <span data-cc-element="checkout.span.042" style={sx("font:800 12.5px var(--font-heading);white-space:nowrap")}>{v.checkoutLineTotals[$index]}</span>
    </div>
    </React.Fragment>))}
    {v.checkoutPricing && <>
    <div data-cc-element="checkout.div.043" data-cc-section="checkout.totals" style={sx("padding:13px 16px;border-top:1px solid var(--cc-line);display:flex;flex-direction:column;gap:8px;font-size:12.5px")}>
    <div data-cc-element="checkout.div.044" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.045" style={sx("color:var(--color-neutral-700)")}>{T['checkout.subtotal']}</span><span data-cc-element="checkout.span.046" style={sx("font-weight:600")}>{v.checkoutPricing.subtotal} {T['common.currency']}</span></div>
    {v.checkoutPricing.deliveryFee !== null && <div data-cc-element="checkout.div.047" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.048" style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span data-cc-element="checkout.span.049" style={sx("font-weight:600")}>{v.checkoutPricing.deliveryFee} {T['common.currency']}</span></div>}
    {v.checkoutPricing.promo && <div data-cc-element="checkout.div.050" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.051" style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.checkoutPricing.promo.code}</span><span data-cc-element="checkout.span.052" style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.checkoutPricing.promo.discount} {T['common.currency']}</span></div>}
    {v.checkoutPricing.rounding && <div className="cc-checkout-rounding"><span>{T['checkout.rounding']}</span><strong>{v.checkoutPricing.rounding} {T['common.currency']}</strong></div>}
    </div>
    <div data-cc-element="checkout.div.053" data-cc-section="checkout.totals" style={sx("display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-top:2px solid var(--color-divider)")}><span data-cc-element="checkout.span.054" style={sx("font:800 15px var(--font-heading)")}>{T['checkout.total']}</span><span data-cc-element="checkout.span.055" style={sx("font:800 19px var(--font-heading)")}>{v.checkoutPricing.total} <span data-cc-element="checkout.span.056" style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    </>}
    {v.checkoutPriceReview && <div data-cc-element="checkout.div.060" className="cc-checkout-price-review" role="status">
      <strong>{T['checkout.priceChanged']}</strong>
      <p>{v.checkoutPriceReview.total}</p>
      {v.checkoutPriceReview.subtotal && <p>{v.checkoutPriceReview.subtotal}</p>}
    </div>}
    {!v.deliveryRecovery && <div data-cc-element="checkout.div.057" className="cc-checkout-send"><button data-cc-element="checkout.button.058" disabled={v.placeOrderDisabled} onClick={v.placeOrder} className="cc-handoff-primary">{v.placeOrderLabel}<svg data-cc-element="checkout.svg.059" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></button></div>}
    </div>
    </>) : null}
    
    {v.isConfirm && v.orderDetail ? <OrderDetailScreen v={v} detail={v.orderDetail} /> : v.isConfirm ? (<>
    <div data-cc-element="confirmation.div.001" data-cc-section="confirm.page" data-screen-label="Confirmation" style={sx("flex:1")}>
    {v.orderLoaded ? <>
    <div data-cc-element="confirmation.div.002" className="cc-confirmation-hero" data-needs-support={v.orderNeedsSupport}>
    {v.orderNo && <span className="cc-confirmation-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={v.orderNeedsSupport ? 'M12 6v7m0 4h.01' : 'm5 13 4 4 10-10'} /></svg></span>}
    <div data-cc-element="confirmation.div.003" className="cc-confirmation-number">{T['confirm.orderNo']} <bdi dir="ltr">{/^\d+$/.test(v.orderNo) ? 'CC-' + v.orderNo : v.orderNo}</bdi></div>
    <h1 data-cc-element="confirmation.h1.004">{v.orderStage < 0 || v.orderStage === orderProgress.length - 1 ? v.orderStatusLabel : <>{T['confirm.line1']}<br />{T['confirm.line2']}</>}</h1>
    </div>
    <div data-cc-element="confirmation.div.005" className="cc-confirmation-facts">
    {v.orderEta !== null && <div data-cc-element="confirmation.div.006" style={sx("flex:1;padding:13px 16px")}><div data-cc-element="confirmation.div.007" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.etaLabel']}</div><div data-cc-element="confirmation.div.008" style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.orderEta} {T['common.minutes']}</div></div>}
    <div data-cc-element="confirmation.div.009" style={sx("flex:1;padding:13px 16px")}><div data-cc-element="confirmation.div.010" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.cashLabel']}</div><div data-cc-element="confirmation.div.011" style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.orderTotal} {T['common.currency']}</div></div>
    </div>
    <p className={v.orderDelayed ? 'cc-order-tracking-warning' : 'cc-visually-hidden'} role="status" data-testid="confirmed-order-status">{v.orderDelayed ? T['tracking.delayed'] : v.orderStatusLabel}</p>
    {v.orderOverdue && <p className="cc-order-tracking-warning" role="status">{T['tracking.overdue']}</p>}
    {v.trackingInterrupted && <p className="cc-order-tracking-warning" role="status">{T['tracking.connection']}</p>}
    {v.orderStage >= 0 && <ol className="cc-confirmation-steps">
      {orderProgress.map((status, index) => (
        <li key={status} data-complete={index < v.orderStage || (status === 'delivered' && index === v.orderStage)} aria-current={index === v.orderStage ? 'step' : undefined}>
          <span aria-hidden="true">{index < v.orderStage || (status === 'delivered' && index === v.orderStage) ? '✓' : index + 1}</span><strong>{v.orderDelayed && status === 'waiting' ? T['tracking.delayedTitle'] : T['tracking.' + status]}</strong>
        </li>
      ))}
    </ol>}
    <div data-cc-element="confirmation.div.012" style={sx("padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 data-cc-element="confirmation.h6.013" style={sx("margin:0 0 8px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.deliverTo']}</h6>
    <div data-cc-element="confirmation.div.014" style={sx("font-size:13px;font-weight:600;line-height:1.7")}>{v.orderAddress?.street || '—'}<br /><span data-cc-element="confirmation.span.015" style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.orderAddress?.area}{v.orderAddress?.area && v.orderAddress?.phone && ' · '}{v.orderAddress?.phone && <bdi dir="ltr">{formatIraqiPhone(v.orderAddress.phone)}</bdi>}</span></div>
    </div>
    <div data-cc-element="confirmation.div.016" style={sx("padding:15px 16px 6px")}><h6 data-cc-element="confirmation.h6.017" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['confirm.itemsLabel']}</h6></div>
    {(v.orderLines || []).map((ol, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="confirmation.div.018" style={sx("padding:10px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}>
      <strong>{ol.title}</strong>
      {ol.modifiers.length > 0 && <ul className="cc-confirmation-modifiers">
        {ol.modifiers.map((option, index) => <li key={index}><bdi dir="ltr">{option.quantity} ×</bdi> <bdi>{option.name}</bdi></li>)}
      </ul>}
      {ol.note && <p className="cc-confirmation-item-note">{fill(T['line.note'], { text: ol.note })}</p>}
    </div>
    </React.Fragment>))}
    <div data-cc-element="confirmation.div.019" style={sx("padding:18px 16px 22px;display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--cc-line)")}>
    {v.orderNeedsSupport && <button type="button" onClick={() => v.goOrderComplaint(v.orderNo)} className="cc-link-pill">{T['tracking.support']}</button>}
    <button data-cc-element="confirmation.button.020" onClick={v.goOrders} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px")}>{T['confirm.trackOrders']}<svg data-cc-element="confirmation.svg.021" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
    <button data-cc-element="confirmation.button.022" onClick={v.goMenu} style={sx("text-align:start;border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 12.5px var(--font-heading);padding:14px")}>{T['confirm.backToMenu']}</button>
    </div>
    </> : <div className="cc-confirmation-hero">
      <p role="status">{T[v.orderUnavailable ? 'tracking.orderUnavailable' : v.trackingInterrupted ? 'tracking.loadFailed' : 'tracking.loadingOrder']}</p>
      {!v.orderUnavailable && v.trackingInterrupted && <button type="button" className="cc-link-pill" onClick={v.retryTracking}>{T['tracking.retry']}</button>}
      <button type="button" className="cc-link-pill" onClick={v.goOrders}>{T['tracking.backToOrders']}</button>
    </div>}
    </div>
    </>) : null}
    
    {v.isArea ? (<>
    <div data-cc-element="area.div.001" data-screen-label="Area" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    <div data-cc-element="area.div.002" data-cc-section="header" className="cc-action-page-header">
    <button data-cc-element="area.button.003" onClick={v.goHome} className="cc-round-back" aria-label={T['common.back']}><svg data-cc-element="area.svg.004" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="area.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['common.deliverTo']}</span>
    <span data-cc-element="area.span.006" style={sx("width:20px")}></span>
    </div>
    
    {v.hasSaved ? (<>
    <div data-cc-element="area.div.007" data-cc-section="area.saved" style={sx("background:#fff;border-bottom:1px solid var(--cc-line)")}>
    <div data-cc-element="area.div.008" style={sx("padding:15px 16px 12px")}><span data-cc-element="area.span.009" style={sx("display:block;font:800 16px var(--font-heading)")}>{T['area.savedTitle']}</span><span data-cc-element="area.span.010" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{T['area.savedHint']}</span></div>
    {(v.savedList || []).map((sa, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="area.button.011" onClick={sa.pick} style={sx(`display:flex;align-items:flex-start;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:13px 16px;background:${sa.bg}`)}>
    <span data-cc-element="area.span.012" style={sx(`flex:none;margin-top:2px;width:18px;height:18px;border:2px solid ${sa.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center`)}><span data-cc-element="area.span.013" style={sx(`width:8px;height:8px;border-radius:50%;background:${sa.dotBg}`)}></span></span>
    <span data-cc-element="area.span.014" style={sx("flex:1;min-width:0")}>
    <span data-cc-element="area.span.015" style={sx("display:flex;align-items:center;gap:7px")}><span data-cc-element="area.span.016" style={sx("font:800 13.5px var(--font-heading)")}>{sa.label}</span><span data-cc-element="area.span.017" style={sx("font:700 9px var(--font-heading);border:2px solid var(--color-divider);padding:3px 5px;color:var(--color-neutral-600)")}>{sa.area}</span></span>
    <span data-cc-element="area.span.018" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6;margin-top:4px")}>{sa.street}</span>
    </span>
    </button>
    </React.Fragment>))}
    </div>
    </>) : null}
    
    <div data-cc-element="area.div.019" data-cc-section="area.picker" style={sx("background:#fff;margin-top:10px;border-top:1px solid var(--cc-line);border-bottom:1px solid var(--cc-line)")}>
    <div data-cc-element="area.div.020" style={sx("padding:15px 16px 12px")}><span data-cc-element="area.span.021" style={sx("display:block;font:800 16px var(--font-heading)")}>{v.areaPanelTitle}</span><span data-cc-element="area.span.022" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{T['area.pickHint']}</span></div>
    <div data-cc-element="area.div.023" style={sx("padding:0 16px 14px")}>
    <div data-cc-element="area.div.024" style={sx("display:flex;align-items:center;gap:9px;border:2px solid var(--color-divider);background:#fff;padding:12px")}>
    <svg data-cc-element="area.svg.025" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
    <input data-cc-element="area.input.026" value={v.areaQuery} onChange={v.onAreaQuery} placeholder={T['area.searchPlaceholder']} style={sx("flex:1;min-width:0;border:0;background:none;font-size:13px;padding:0")} />
    {v.hasAreaQuery ? (<>
    <button data-cc-element="area.button.027" onClick={v.clearAreaQuery} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="area.svg.028" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg></button>
    </>) : null}
    </div>
    </div>
    
    {v.hasAreaQuery ? (<>
    {(v.areaList || []).map((ar, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="area.button.029" onClick={ar.pick} style={sx(`display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:14px 16px;background:${ar.bg}`)}>
    <span data-cc-element="area.span.030" style={sx(`flex:none;width:18px;height:18px;border:2px solid ${ar.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center`)}><span data-cc-element="area.span.031" style={sx(`width:8px;height:8px;border-radius:50%;background:${ar.dotBg}`)}></span></span>
    <span data-cc-element="area.span.032" style={sx(`flex:1;min-width:0;font-family:var(--font-heading);font-size:14px;font-weight:${ar.w}`)}>{ar.n}</span>
    </button>
    </React.Fragment>))}
    {v.noAreaResults ? (<>
    <div data-cc-element="area.div.033" style={sx("padding:22px 16px;border-top:1px solid var(--color-divider)")}><div data-cc-element="area.div.034" style={sx("font:800 14px var(--font-heading)")}>{v.outsideZone}</div><div data-cc-element="area.div.035" style={sx("font-size:11.5px;color:var(--color-neutral-700);line-height:1.7;margin-top:6px")}>{T['area.noResultsBody']}</div></div>
    </>) : null}
    </>) : null}
    </div>
    
    <div data-cc-element="area.div.036" style={sx("height:14px")}></div>
    
    <div data-cc-element="area.div.037" className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;background:var(--color-bg);border-top:1px solid var(--cc-line);padding:12px 16px 14px")}>
    <button data-cc-element="area.button.038" onClick={v.goHome} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:15px 14px")}>{T['area.confirmPrefix']} {v.areaName}<svg data-cc-element="area.svg.039" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M20 6 9 17l-5-5"></path></svg></button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isAddress && v.addressMap?.open && (
      <React.Suspense fallback={<p className="cc-pin-loading" role="status">{T['address.mapChecking']}</p>}>
        <AddressPinMap t={T} lang={v.lang} initial={v.addressMap.pin} close={v.addressMap.close} confirm={v.addressMap.confirm} />
      </React.Suspense>
    )}
    {v.isAddress && !v.addressMap?.open ? (<>
    <div data-cc-element="address.div.001" data-screen-label="Address" style={sx("flex:1")}>
    <div data-cc-element="address.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:1px solid var(--cc-line)")}>
    <button data-cc-element="address.button.003" type="button" aria-label={T['common.back']} onClick={v.addrBack} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="address.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="address.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['address.title']}</span>
    <span data-cc-element="address.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="address.div.007" data-cc-section="address.map" className="cc-address-area">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
    <span data-cc-element="address.span.008">{v.addressAreaName}</span>
    {v.addressMap && <button type="button" className="cc-link-pill cc-address-map-link" onClick={v.addressMap.show}>
      {v.addressPinned ? T['address.changeMapPin'] : T['address.chooseOnMap']}
    </button>}
    </div>
    <div data-cc-element="address.div.009" style={sx("padding:16px 16px 6px")}><h3 data-cc-element="address.h3.010" style={sx("margin:0;font-size:20px;line-height:1.3")}>{T['address.heading']}</h3><p data-cc-element="address.p.011" style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['address.body']}</p></div>
    {!v.addressPinned && <div data-cc-element="address.div.012" style={sx("padding:12px 16px 0")}>
    <h6 data-cc-element="address.h6.013" style={sx("margin:0 0 7px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.areaLabel']}</h6>
    <div data-cc-element="address.div.014" style={sx("border:1px solid var(--color-divider);background:#fff")}>
    {(v.areas || []).map((ar, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="address.button.015" onClick={ar.pick} style={sx(`display:flex;align-items:center;gap:10px;width:100%;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:12px;background:${ar.bg}`)}>
    <span data-cc-element="address.span.016" style={sx(`width:16px;height:16px;border:2px solid ${ar.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none`)}><span data-cc-element="address.span.017" style={sx(`width:7px;height:7px;border-radius:50%;background:${ar.dotBg}`)}></span></span>
    <span data-cc-element="address.span.018" style={sx(`flex:1;font-family:var(--font-heading);font-size:13px;font-weight:${ar.w}`)}>{ar.n}</span>
    <span data-cc-element="address.span.019" style={sx("font-size:11.5px;font-weight:600;color:var(--color-neutral-700)")}>{ar.meta}</span>
    </button>
    </React.Fragment>))}
    <div data-cc-element="address.div.020" style={sx("display:flex;align-items:center;gap:10px;padding:12px;border-top:1px solid var(--color-divider);opacity:.45")}>
    <span data-cc-element="address.span.021" style={sx("width:16px;height:16px;border:2px solid var(--color-neutral-500);border-radius:50%;flex:none")}></span>
    <span data-cc-element="address.span.022" style={sx("flex:1;font:600 13px var(--font-heading)")}>{T['address.otherAreas']}</span>
    <span data-cc-element="address.span.023" style={sx("font-size:11.5px")}>{T['address.outsideZone']}</span>
    </div>
    </div>
    </div>}
    <div data-cc-element="address.div.024" data-cc-section="address.form" style={sx("padding:14px 16px 0;display:flex;flex-direction:column;gap:12px")}>
    <div data-cc-element="address.div.025"><h6 data-cc-element="address.h6.026" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.streetLabel']}</h6><input data-cc-element="address.input.027" value={v.addrStreet} onChange={v.onStreet} style={sx("width:100%;box-sizing:border-box;border:1px solid var(--color-divider);background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div>
    <div data-cc-element="address.div.028"><h6 data-cc-element="address.h6.029" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.landmarkLabel']}</h6><input data-cc-element="address.input.030" value={v.addrLandmark} onChange={v.onLandmark} placeholder={T['address.landmarkPlaceholder']} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:#fff;padding:12px;font-size:13px")} /></div>
    <div data-cc-element="address.div.031"><h6 data-cc-element="address.h6.032" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.phoneLabel']}</h6><div data-cc-element="address.div.033" dir="ltr" style={sx("display:flex;gap:2px")}><span data-cc-element="address.span.034" hidden={!v.addrPhone.startsWith('+964 ')} style={sx("border:2px solid var(--color-divider);padding:12px;font-size:13px;font-weight:600")}>{T['common.dialCode']}</span><input data-cc-element="address.input.035" type="tel" aria-label={T['common.phoneLabel']} readOnly value={v.addrPhone.replace(/^\+964 /, '')} style={sx("flex:1;min-width:0;box-sizing:border-box;border:1px solid var(--color-divider);background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div></div>
    <div data-cc-element="address.div.036"><h6 data-cc-element="address.h6.037" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.labelLabel']}</h6><div data-cc-element="address.div.038" style={sx("display:flex;gap:2px")}>
    {(v.labels || []).map((lb, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="address.button.039" onClick={lb.pick} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:11.5px;padding:11px 13px;font-weight:${lb.w};border:2px solid ${lb.bc};background:${lb.bg};color:${lb.fg}`)}>{lb.n}</button>
    </React.Fragment>))}
    </div></div>
    </div>
    {v.addressDefault && <div className="cc-default-address"><button type="button" role="switch" aria-checked={v.addressDefault.checked}
      disabled={v.busy} onClick={v.addressDefault.toggle}>العنوان الافتراضي<span aria-hidden="true"><i /></span></button></div>}
    <div data-cc-element="address.div.040" style={sx("padding:20px 16px 22px")}><button data-cc-element="address.button.041" disabled={!v.canSaveAddress} onClick={v.saveAddress} className="cc-handoff-primary">{v.addressSaveLabel}<svg data-cc-element="address.svg.042" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></button>
    {v.askToRemoveAddress && <button data-cc-element="address.button.043" type="button" disabled={v.busy}
      className="cc-address-remove-button" onClick={v.askToRemoveAddress}>{T['address.remove']}</button>}
    </div>
    </div>
    </>) : null}
    
    {v.isOrders ? (<>
    <div data-cc-element="orders.div.001" data-cc-section="orders.page" data-screen-label="Orders" style={sx("flex:1")}>
    <div data-cc-element="orders.div.002" className="cc-account-heading"><h1 data-cc-element="orders.h3.003">{T['nav.orders']}</h1><p data-cc-element="orders.p.004" className="cc-history-count">{v.historyCount}</p></div>
    {v.trackingInterrupted && <p className="cc-order-tracking-warning" role="status">{T['tracking.connection']}</p>}
    {(v.history || []).map((o) => (<React.Fragment key={o.no}>
    <div data-cc-element="orders.div.005" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div className="cc-history-thumbnail" aria-hidden="true" />
    <div className="cc-history-order">
    <div data-cc-element="orders.div.006" style={sx("display:flex;align-items:baseline;gap:10px")}>
    <span data-cc-element="orders.span.007" style={sx("flex:1;font:700 14px var(--font-heading)")}><bdi dir="ltr">{/^\d+$/.test(o.no) ? 'CC-' + o.no : o.no}</bdi></span>
    <span data-cc-element="orders.span.008" style={sx("font-size:11px;color:var(--color-neutral-600)")}>{o.when}</span>
    </div>
    {o.eta != null && <small>{T['confirm.etaLabel']} · {o.eta} {T['common.minutes']}</small>}
    <div data-cc-element="orders.div.009" style={sx("font-size:11.5px;color:var(--color-neutral-700);line-height:1.7;margin-top:5px")}><strong role="status">{o.status}</strong>{o.summary && ' · ' + o.summary}</div>
    {o.overdue && <small role="status">{T['tracking.overdue']}</small>}
    {(o.detailsHref || o.needsSupport) && <div className="cc-order-history-actions">
      {o.detailsHref && <a href={o.detailsHref} className="cc-link-pill" onClick={event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        v.goOrder(o.no);
      }}>{o.detailsLabel}</a>}
      {o.needsSupport && <button type="button" onClick={() => v.goOrderComplaint(o.no)} className="cc-link-pill">{T['tracking.support']}</button>}
    </div>}
    <div data-cc-element="orders.div.010" style={sx("display:flex;align-items:center;gap:10px;margin-top:11px")}>
    <span data-cc-element="orders.span.011" style={sx("flex:1;font:800 14px var(--font-heading)")}>{o.total} <span data-cc-element="orders.span.012" style={sx("font-size:9px")}>{T['common.currency']}</span></span>
    <button data-cc-element="orders.button.013" onClick={o.reorder} disabled={v.busy} className="cc-link-pill">{T['orders.reorder']}</button>
    </div>
    </div>
    </div>
    </React.Fragment>))}
    {v.historyHasMore && <div className="cc-order-history-pagination">
      {v.historyPageError && <p role="status">{T['orders.loadMoreFailed']}</p>}
      <button type="button" className="cc-link-pill" disabled={v.historyLoadingMore} aria-busy={v.historyLoadingMore}
        onClick={v.loadOlderOrders}>{T[v.historyLoadingMore ? 'orders.loadingMore' : 'orders.loadMore']}</button>
    </div>}
    <div data-cc-element="orders.div.014" style={sx("height:22px")}></div>
    </div>
    </>) : null}
    
    {v.profileEdit && <main className="cc-profile-edit" data-screen-label="Edit profile">
      <header className="cc-action-page-header">
        <button type="button" className="cc-round-back" onClick={v.closeProfile} aria-label={T['common.back']}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7M5 12h14" /></svg></button>
        <h1>{T[v.accountSetup ? 'auth.completeAccount' : 'profile.edit']}</h1>
      </header>
      {v.accountSetup && !v.addrPhone ? <div className="cc-account-setup-status">
        {v.loadingAccountSetup ? <p role="status">{T['auth.loadingAccount']}</p> :
          <button type="button" className="cc-handoff-primary" onClick={v.retryAccountSetup}>{T['auth.retryAccount']}</button>}
      </div> : <form onSubmit={(event) => { event.preventDefault(); v.saveProfile(); }}>
        <div className="cc-profile-names">
          <label>الاسم الأول<input value={v.firstName} onChange={e => v.changeProfileText('firstName', e.target.value)} placeholder="مثال: علي" autoComplete="given-name" maxLength={80} required /></label>
          <label>الاسم الأخير<input value={v.lastName} onChange={e => v.changeProfileText('lastName', e.target.value)} placeholder="مثال: حسن" autoComplete="family-name" maxLength={80} required /></label>
        </div>
        <label><span id="profile-phone-label">{T['common.phoneLabel']}</span><span className="cc-profile-phone" dir="ltr">
          {profilePhone.startsWith('+964 ') && <IraqDialCode />}
          <input type="tel" value={profilePhone.replace(/^\+964 /,'')} dir="ltr" readOnly aria-labelledby="profile-phone-label" aria-describedby="profile-phone-hint" />
        </span></label>
        <small id="profile-phone-hint">{T['profile.phoneHint']}</small>
        {!v.accountSetup && <label>البريد الإلكتروني (اختياري)
          <input type="email" autoComplete="email" dir="ltr" placeholder="name@example.com" maxLength={254}
            pattern={String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`} value={v.profileEmail}
            onInvalid={e => e.currentTarget.setCustomValidity('أدخل بريداً إلكترونياً صحيحاً.')}
            onChange={e => { e.currentTarget.setCustomValidity(''); v.changeProfileText('contactEmail', e.target.value); }} />
        </label>}
        {v.profileBirth && <ProfileBirthday {...v.profileBirth} />}
        {v.profileGender && <fieldset className="cc-profile-choice">
          <legend>الجنس <span>(اختياري)</span></legend>
          <div className="cc-gender-options">
            {(['male', 'female'] as const).map(gender => <button key={gender} type="button" aria-pressed={v.profileGender?.value === gender}
              onClick={() => v.profileGender?.change(v.profileGender.value === gender ? '' : gender)}>
              {gender === 'male' ? 'ذكر' : 'أنثى'}
            </button>)}
          </div>
        </fieldset>}
        <div className="cc-profile-save"><button className="cc-handoff-primary" type="submit" disabled={!v.canSaveProfile}>
          {T[v.accountSetup ? 'auth.finishAccount' : 'profile.save']}
          {!v.accountSetup && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
        </button></div>
      </form>}
      {!v.accountSetup && v.isSignedIn && <DeleteAccount confirm={v.deleteMyAccount} />}
    </main>}

    {v.isAccount ? (<>
    <div data-cc-element="account.div.001" data-cc-section="account.page" data-screen-label="Account" style={sx("flex:1")}>
    <div data-cc-element="account.div.002" className="cc-account-heading"><h1 data-cc-element="account.h3.003">{T['nav.account']}</h1></div>
    <section className={`cc-account-profile${v.isSignedIn ? '' : ' cc-account-guest'}`}>
      <span className="cc-account-glyph" aria-hidden="true">{v.isSignedIn && v.profileName ? Array.from(v.profileName)[0].toLocaleUpperCase() : <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>}</span>
      <span className="cc-account-identity"><strong>{v.isSignedIn ? v.profileName || T['nav.account'] : T['account.guestTitle']}</strong><small data-cc-element="account.p.004">{v.isSignedIn ? <bdi dir="ltr">{formatIraqiPhone(v.addrPhone)}</bdi> : T['account.guestHint']}</small></span>
      <button type="button" onClick={v.isSignedIn ? v.openProfile : v.goSignin}>{v.isSignedIn ? T['common.edit'] : T['account.guestButton']}</button>
    </section>
    <div className="cc-account-shortcuts">
      <button data-cc-element="account.button.010" onClick={v.goOrders}>
        <span className="cc-account-shortcut-glyph"><svg data-cc-element="account.svg.014" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="9" /></svg></span>
        <span data-cc-element="account.span.011"><strong data-cc-element="account.span.012">{T['nav.orders']}</strong><small data-cc-element="account.span.013">{v.historyCount}</small></span>
      </button>
      <button data-cc-element="account.button.005" onClick={v.manageAddresses}>
        <span className="cc-account-shortcut-glyph"><svg data-cc-element="account.svg.009" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg></span>
        <span data-cc-element="account.span.006"><strong data-cc-element="account.span.007">{T['account.addresses']}</strong><small data-cc-element="account.span.008">{v.savedList.length} {T['account.savedAddressCount']}</small></span>
      </button>
    </div>
    <h2 className="cc-account-setting-title">{T['account.settingsTitle']}</h2>
    <div className="cc-account-settings">
    <div data-cc-element="account.div.015" style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span data-cc-element="account.span.016" style={sx("flex:1")}><span data-cc-element="account.span.017" style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['checkout.paymentLabel']}</span><span data-cc-element="account.span.018" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{T['account.paymentSummary']} {v.cardTag}</span></span>
    </div>
    <div data-cc-element="account.div.019" style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span data-cc-element="account.span.020" style={sx("flex:1;font:800 13.5px var(--font-heading)")}>{T['account.notifications']}</span>
    <button data-cc-element="account.button.021" type="button" role="switch" aria-label={T['account.notifications']} aria-checked={v.notificationsEnabled} onClick={v.toggleNotif} style={sx(`width:46px;height:26px;border:1px solid var(--color-divider);background:${v.notifBg};cursor:pointer;padding:0;display:flex;align-items:center;justify-content:${v.notifJustify}`)}><span data-cc-element="account.span.022" style={sx(`width:18px;height:18px;background:${v.notifKnob};margin:0 2px`)}></span></button>
    </div>
    
    </div>
    <AccountHelp t={T} goComplaint={v.goComplaint} openLegal={v.openLegal} contactPhone={v.contactPhone} />
    {v.isSignedIn && <div data-cc-element="account.div.028" className="cc-account-logout"><button data-cc-element="account.button.029" type="button" onClick={v.goSignin}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 4 5 5-5 5m5-5H9" /></svg>
      {v.accountActionLabel}
    </button></div>}
    <p className="cc-account-version">{v.brandName} · {T['account.version']} <bdi dir="ltr">{version}</bdi></p>
    </div>
    </>) : null}
    
    {v.isSignin ? (<>
    <div data-cc-element="sign-in.div.001" data-cc-section="auth.signin" data-screen-label="Sign in" style={sx("flex:1;display:flex;flex-direction:column")}>
    <div data-cc-element="sign-in.div.002" className="cc-signin-logo">
    <button type="button" className="cc-round-back" onClick={v.goHome} aria-label={T['common.back']}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m12 19 7-7-7-7M5 12h14" /></svg></button>
    <div><img data-cc-element="sign-in.img.003" src={v.brandLogo} alt={T['brand.logoAlt']} /></div>
    </div>
    <div data-cc-element="sign-in.div.004" className="cc-signin-heading">
    <h1 data-cc-element="sign-in.h1.006">{T['signin.line1']}<br />{T['signin.line2']}</h1>
    <div data-cc-element="sign-in.div.005">{T['signin.kicker']}</div>
    </div>
    <form onSubmit={event => { event.preventDefault(); v.sendOtp(); }}>
    <div data-cc-element="sign-in.div.007" className="cc-signin-form">
    <h6 data-cc-element="sign-in.h6.008" id="customer-sign-in-phone-label">{T['common.phoneLabel']}</h6>
    <div className="cc-signin-phone" dir="ltr">
      <IraqDialCode />
      <input data-cc-element="sign-in.input.009" type="tel" inputMode="tel" autoComplete="tel-national" aria-labelledby="customer-sign-in-phone-label" dir="ltr"
        value={v.phoneInput} onChange={v.onPhone} placeholder="770 123 4567" maxLength={28} disabled={v.busy} />
    </div>
    {v.authError ? <p data-cc-element="sign-in.p.010" role="alert" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-accent-700);font-weight:700")}>{v.authError}</p> : null}
    </div>
    <div data-cc-element="sign-in.div.012" className="cc-auth-submit">
      <button data-cc-element="sign-in.button.013" type="submit" disabled={!v.canSendCode} style={{background:v.otpSendBg,color:v.otpSendFg}}>{T[v.busy ? 'otp.sending' : 'signin.sendCode']}<svg data-cc-element="sign-in.svg.014" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
      {v.showLegal && <p data-cc-element="sign-in.p.011" className="cc-signin-legal">باستخدامك التطبيق أنت موافق على
        {' '}<a href="/terms" onClick={(event) => { event.preventDefault(); v.openLegal('terms'); }}>الشروط والأحكام</a>
        {' و'}<a href="/privacy" onClick={(event) => { event.preventDefault(); v.openLegal('privacy'); }}>سياسة الخصوصية</a>.
      </p>}
    </div>
    </form>
    </div>
    </>) : null}
    
    {v.isOtp ? (<>
    <div data-cc-element="password.div.001" data-cc-section="auth.password" data-screen-label="Verification code" className="cc-phone-code-page">
    <div data-cc-element="password.div.002" data-cc-section="header" className="cc-phone-code-header">
    <button data-cc-element="password.button.003" type="button" className="cc-round-back" onClick={v.changeSignInPhone} disabled={v.busy} aria-label={T['otp.changePhone']}><svg data-cc-element="password.svg.004" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7M5 12h14"></path></svg></button>
    <span data-cc-element="password.span.005">{T['otp.title']}</span>
    <span data-cc-element="password.span.006" aria-hidden="true"></span>
    </div>
    <form onSubmit={event => { event.preventDefault(); v.verifyOtp(); }}>
    <div data-cc-element="password.div.007" className="cc-phone-code-content">
    <h3 data-cc-element="password.h3.008">{T['otp.heading']}</h3>
    <p data-cc-element="password.p.009">{T['otp.sentTo']} <bdi dir="ltr">{v.sentPhone}</bdi></p>
    <label className="cc-phone-code-field" dir="ltr">
      {Array.from({ length: PHONE_CODE_LENGTH }, (_, index) => <span key={index} aria-hidden="true"
        data-current={index === v.code.length}>{v.code[index] || ''}</span>)}
      <input data-cc-element="password.input.010" type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={T['otp.title']}
        value={v.code} onChange={v.onCode} disabled={v.busy || v.codeLockedFor > 0 || v.codeExpired} />
    </label>
    <div className="cc-phone-code-keypad">
      {['1','2','3','4','5','6','7','8','9','0',''].map(digit => <button type="button" key={digit} onClick={()=>v.pressCodeKey(digit)}
        aria-label={digit || T['otp.eraseDigit']} disabled={v.busy || v.codeLockedFor > 0 || v.codeExpired}>{digit || '⌫'}</button>)}
    </div>
    <div className="cc-phone-code-resend">
      {T['otp.noCode']} <button type="button" disabled={v.resendIn > 0 || v.busy || v.codeLockedFor > 0} onClick={v.sendOtp}>
        {v.resendIn ? fill(T['otp.resendCountdown'], { seconds: v.resendIn }) : T['otp.resend']}
      </button>
    </div>
    {(v.codeLockedFor > 0 || v.codeExpired || v.authError) && <p data-cc-element="password.p.011" className="cc-phone-code-error" role="alert">
      {v.codeLockedFor > 0 ? <>محاولات كثيرة. حاول مرة أخرى بعد <bdi dir="ltr">{Math.floor(v.codeLockedFor / 60)}:{String(v.codeLockedFor % 60).padStart(2, '0')}</bdi>.</>
        : v.codeExpired ? 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.' : v.authError}
    </p>}
    </div>
    <div data-cc-element="password.div.012" className="cc-auth-submit"><button data-cc-element="password.button.013" type="submit" disabled={!v.canVerifyCode} style={{background:v.verifyBg,color:v.verifyFg}}>
      {T[v.busy ? 'otp.checking' : 'otp.verify']}<svg data-cc-element="password.svg.014" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg>
    </button></div>
    </form>
    </div>
    </>) : null}
    
    {v.error ? <button data-cc-element="shared.button.002" onClick={v.dismissError} role="alert" style={sx("position:fixed;z-index:20;inset-inline:12px;top:12px;max-width:406px;margin:auto;border:1px solid var(--color-divider);background:#fff;color:#ae1800;padding:12px 14px;text-align:start;font-weight:700;cursor:pointer")}>{v.error}</button> : null}
    <div data-cc-element="shared.div.003" className="cc-safe-nav" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto")}>
    {v.showCartBar ? (<>
    <button data-cc-element="shared.button.004" data-cc-section="cartBar" onClick={v.goCart} className="cc-floating-cart">
    <span data-cc-element="shared.span.005" className="cc-float-count"><span data-cc-element="shared.span.006">{v.cartQty}</span></span>
    <span data-cc-element="shared.span.008" className="cc-float-label">{T['cart.viewCart']}</span>
    <span data-cc-element="shared.span.007" className="cc-float-total">{v.cartSubtotal} {T['common.currency']}</span>
    </button>
    </>) : null}
    {v.showNav ? (<>
    <nav data-cc-element="shared.div.009" data-cc-section="bottomNav" className="cc-bottom-nav" aria-label="التنقل">
    <span className="cc-nav-surface" aria-hidden="true"><i/><svg width="112" height="100%" viewBox="0 0 112 80" preserveAspectRatio="none"><path d="M0,0 C16,0 14,40 56,40 C98,40 96,0 112,0 V80 H0 Z" fill="white"/></svg><i/></span>
    <button type="button" onClick={v.goHome} aria-current={v.isLanding ? 'page' : undefined} className="cc-bottom-tab"><span className="cc-tab-icon">
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5 12 3l9 7.5M5 9v11h14V9M10 20v-6h4v6"/></svg>
      </span><span>{T['nav.home']}</span>
    </button>
    <button data-cc-element="shared.button.020" onClick={v.goOrders} aria-current={v.isOrders || v.orderDetail ? 'page' : undefined} className="cc-bottom-tab">
    <span data-cc-element="shared.span.021" className="cc-tab-icon"><svg data-cc-element="shared.svg.022" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabOrdersSw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v5l3 2"></path><circle cx="12" cy="12" r="9"></circle></svg></span>
    <span data-cc-element="shared.span.023" style={sx(`font-family:var(--font-heading);font-size:11px;font-weight:${v.tabOrdersW}`)}>{T['nav.orders']}</span>
    </button>
    <button data-cc-element="shared.button.010" onClick={v.goMenu} aria-current={v.menuCurrent ? 'page' : undefined} aria-label={T['nav.menu']} className="cc-bottom-tab cc-menu-tab">
    <span data-cc-element="shared.span.011" className="cc-tab-icon"><svg data-cc-element="shared.svg.012" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14a8 8 0 0 1 16 0"></path><path d="M2 14h20"></path><path d="M6 18h12"></path></svg></span>
    <span data-cc-element="shared.span.013" style={sx(`font-family:var(--font-heading);font-size:11px;font-weight:${v.tabMenuW}`)}>{T['nav.menu']}</span>
    </button>
    <button data-cc-element="shared.button.014" onClick={v.goCart} aria-current={v.isCart ? 'page' : undefined} className="cc-bottom-tab">
    <span data-cc-element="shared.span.015" className="cc-tab-icon"><span data-cc-element="shared.span.016" className="cc-tab-cart-glyph">
    <svg data-cc-element="shared.svg.017" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabCartSw} strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
    {v.hasCart ? (<><span data-cc-element="shared.span.018" style={sx("position:absolute;top:-6px;inset-inline-end:-9px;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;background:var(--color-accent);color:#fff;font:800 10px var(--font-heading);display:flex;align-items:center;justify-content:center")}>{v.cartQty}</span></>) : null}
    </span>
    </span>
    <span data-cc-element="shared.span.019" style={sx(`font-family:var(--font-heading);font-size:11px;font-weight:${v.tabCartW}`)}>{T['nav.cart']}</span>
    </button>
    <button data-cc-element="shared.button.024" onClick={v.goAccount} aria-current={v.isAccount || v.complaintOpen || v.profileEdit ? 'page' : undefined} className="cc-bottom-tab">
    <span data-cc-element="shared.span.025" className="cc-tab-icon"><svg data-cc-element="shared.svg.026" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabAccountSw} strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></span>
    <span data-cc-element="shared.span.027" style={sx(`font-family:var(--font-heading);font-size:11px;font-weight:${v.tabAccountW}`)}>{T['nav.account']}</span>
    </button>
    </nav>
    </>) : null}
    </div>
    
    </div>
  );
}
