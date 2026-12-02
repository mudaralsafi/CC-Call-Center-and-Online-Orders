import type { ViewModel } from '../app/types';
import { sx } from '../lib/sx';

function AddressIcon({ label, size = 18 }: { label?: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth={size > 20 ? 1.8 : 2.2} strokeLinecap="round" strokeLinejoin="round">
    {/بيت|منزل|home/i.test(label || '') ? <path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      : /شغل|عمل|work/i.test(label || '') ? <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>
      : <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></>}
  </svg>;
}

export function AddressListScreen({ v }: { v: ViewModel }) {
  return <main data-screen-label="Delivery addresses" style={sx('flex:1;min-height:100dvh;display:flex;flex-direction:column')}>
    <header style={sx('display:flex;align-items:center;gap:12px;padding:14px 16px 10px')}>
      <button type="button" onClick={v.goAccount} aria-label="رجوع" className="cc-round-back">
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7M5 12h14"/></svg>
      </button>
      <h1 style={sx('margin:0;font:700 17px var(--font-heading)')}>عناوين التوصيل</h1>
    </header>
    {v.hasSaved ? <div style={sx('margin:4px 16px 0;background:#fff;border-radius:16px;overflow:hidden;box-shadow:var(--cc-card-shadow)')}>
      {v.savedList.map((address, position) => <button key={address.id} type="button" onClick={address.edit}
        style={sx('display:flex;align-items:center;gap:12px;width:100%;text-align:right;background:none;border:0;border-bottom:1px solid var(--color-divider);padding:14px 16px;cursor:pointer')}>
        <span style={sx('flex:none;width:40px;height:40px;border-radius:50%;background:var(--color-accent-100);display:grid;place-items:center')}><AddressIcon label={address.label} /></span>
        <span style={sx('flex:1;min-width:0')}>
          <span style={sx('display:flex;align-items:center;gap:7px;font:700 14.5px var(--font-heading)')}>{address.label}
            {position === 0 && <small style={sx('font:700 10.5px var(--font-heading);background:var(--color-accent-100);color:var(--color-accent-700);border-radius:999px;padding:3px 9px')}>الافتراضي</small>}
          </span>
          <span style={sx('display:block;font-size:12.5px;line-height:1.6;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>{address.street}</span>
          <span style={sx('display:block;font-size:11.5px;color:var(--color-neutral-600)')}>{address.area}</span>
        </span>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round"><path d="m15 18-6-6 6-6"/></svg>
      </button>)}
    </div> : <section style={sx('text-align:center;padding:70px 30px 20px')}>
      <span style={sx('display:inline-grid;place-items:center;width:96px;height:96px;border-radius:50%;background:#fff;box-shadow:var(--cc-card-shadow)')}><AddressIcon size={40}/></span>
      <h2 style={sx('margin:18px 0 0;font-size:19px')}>ما عندك عناوين محفوظة</h2>
      <p style={sx('margin:6px 0 0;font-size:13px;color:var(--color-neutral-600);line-height:1.7')}>احفظ عنوان البيت أو الشغل حتى تطلب بضغطة</p>
    </section>}
    <footer style={sx('position:sticky;bottom:0;margin-top:auto;padding:16px 16px 20px;background:linear-gradient(rgba(245,244,243,0),var(--color-bg) 30%)')}>
      <button type="button" className="cc-handoff-primary" onClick={v.addAddress} style={sx('width:100%;height:54px;border-radius:14px;font:700 15px var(--font-heading)')}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
        أضف عنوان جديد
      </button>
    </footer>
  </main>;
}
