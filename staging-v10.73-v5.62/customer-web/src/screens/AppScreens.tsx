import React from 'react';
import { sx } from '../lib/sx';
import { ImageArea } from '../components/ImageArea';
import type { ViewModel } from '../app/types';

/**
 * AppScreens — the approved City Center customer interface, ported from the Claude design
 * source. Every style string below is the approved design's own CSS text. The only
 * mechanical changes are (a) physical -> logical box properties, so the RTL design mirrors
 * correctly in LTR, and (b) Arabic literals replaced by stable translation keys.
 * Do not restyle here: colours, copy, visibility and order come from the customization config.
 */
export function AppScreens(v: ViewModel) {
  const T = v.t;
  return (
    <div dir={v.dir} lang={v.lang} className="cc-root" style={sx("max-width:430px;margin:0 auto;min-height:100vh;background:var(--color-bg);border-inline:2px solid #201e1d;display:flex;flex-direction:column;position:relative")}>
    
    
    
    {v.isMenu ? (<>
    <div data-screen-label="Menu" style={sx("flex:1")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;background:#fff;border-bottom:2px solid #201e1d;position:sticky;top:0;z-index:5")}>
    <img src={v.brandLogo} alt={T['brand.logoAlt']} style={sx("height:44px;width:auto;max-width:148px;object-fit:contain;flex:none")} />
    <div style={sx("display:flex;align-items:center;gap:6px")}>
    <button onClick={v.goOrders} style={sx("display:flex;align-items:center;height:40px;padding:0 11px;background:none;border:2px solid var(--color-divider);cursor:pointer;font:800 11px var(--font-heading);color:#201e1d;white-space:nowrap")}>{T['nav.orders']}</button>
    <button onClick={v.goCart} style={sx("display:flex;align-items:center;gap:7px;height:40px;padding:0 11px;background:none;border:2px solid #201e1d;cursor:pointer;font:800 11px var(--font-heading);color:#201e1d;white-space:nowrap")}>
    <span>{T['nav.cart']}</span>
    {v.hasCart ? (<><span style={sx("min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;background:var(--color-accent);color:#fff;font:800 10.5px var(--font-heading);display:flex;align-items:center;justify-content:center")}>{v.cartQty}</span></>) : null}
    </button>
    </div>
    </div>
    
    {v.showPoster ? (<>
    <div style={sx("background:var(--color-accent);padding:24px 18px 22px;border-top:2px solid #201e1d")}>
    <div style={sx("display:inline-block;font:800 10px var(--font-heading);color:var(--color-accent);background:#fff;padding:6px 8px")}>{v.posterKicker}</div>
    <h1 style={sx("margin:14px 0 0;font-size:38px;line-height:1.5;color:#fff")}>{v.posterLine1}<br />{v.posterLine2}</h1>
    <div style={sx("margin-top:22px;background:#fff")}>
    <button onClick={v.goArea} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;background:none;cursor:pointer;padding:13px 14px")}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={sx("flex:none")}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle></svg>
    <span style={sx("flex:1;min-width:0")}><span style={sx("display:block;font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.areaLabel']}</span><span style={sx("display:block;font:800 15px var(--font-heading);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap")}>{v.areaName}</span></span>
    <span style={sx("flex:none;font:800 10.5px var(--font-heading);border:2px solid #201e1d;padding:8px 10px")}>{T['common.change']}</span>
    </button>
    <div style={sx("display:flex;border-top:1px solid var(--color-divider)")}>
    <div style={sx("flex:1;padding:10px 14px;border-inline-end:1px solid var(--color-divider)")}><span style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.etaLabel']}</span><span style={sx("display:block;font:800 13px var(--font-heading);margin-top:2px")}>{v.areaMins} {T['common.minutes']}</span></div>
    <div style={sx("flex:1;padding:10px 14px")}><span style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.feeLabel']}</span><span style={sx("display:block;font:800 13px var(--font-heading);margin-top:2px")}>{v.areaFee} {T['common.currency']}</span></div>
    </div>
    </div>
    </div>
    </>) : null}
    
    {v.showHero ? (<>
    <div style={sx("height:188px;position:relative;border-bottom:2px solid #201e1d")}><ImageArea slot="home.hero" />
    <button onClick={v.openFeature} style={sx("position:absolute;inset-inline-start:0;bottom:0;background:#201e1d;color:#f3f2f2;padding:11px 14px;border:0;cursor:pointer;text-align:start")}><span style={sx("display:block;font:700 9.5px var(--font-heading);color:var(--color-accent-400)")}>{v.featuredKicker}</span><span style={sx("display:block;font:800 15px/1.35 var(--font-heading)")}>{v.featuredTitle}</span></button>
    </div>
    </>) : null}
    
    {v.showSearch ? (<>
    <div style={sx("display:flex;align-items:center;gap:9px;padding:11px 16px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;background:#fff")}>
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
    <input value={v.query} onChange={v.onQuery} placeholder={v.searchPlaceholder} style={sx("flex:1;border:0;background:none;font-size:13px;padding:0")} />
    {v.hasQuery ? (<>
    <button onClick={v.clearQuery} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg></button>
    </>) : null}
    </div>
    </>) : null}
    
    
    {v.noQuery ? (<>
    <div style={sx("border-bottom:2px solid #201e1d")}>
    <div style={sx("display:flex;border-bottom:2px solid #201e1d")}>
    {(v.cats || []).map((c, $index) => (<React.Fragment key={$index}>
    <button onClick={c.pick} style={sx(`flex:1;min-width:0;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;cursor:pointer;padding:13px 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--font-heading);font-size:11.5px;font-weight:${c.w};background:${c.bg};color:${c.fg}`)}>{c.short}</button>
    </React.Fragment>))}
    <button onClick={v.goCats} style={sx("flex:none;display:flex;align-items:center;gap:7px;border:0;cursor:pointer;background:var(--color-accent);color:#fff;padding:13px 11px;font:800 11px var(--font-heading);white-space:nowrap")}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect></svg>
    {T['menu.allCategories']}
    </button>
    </div>
    </div>
    </>) : null}
    
    
    <h3 style={sx("margin:0;padding:17px 16px 8px;font-size:20px;line-height:1.3")}>{v.listTitle}</h3>
    
    {(v.items || []).map((it, $index) => (<React.Fragment key={$index}>
    <button onClick={it.open} style={sx("display:flex;gap:12px;width:100%;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:12px 16px;cursor:pointer")}>
    <span style={sx("flex:1;min-width:0")}>
    <span style={sx("display:block;font:800 14px/1.4 var(--font-heading)")}>{it.n}</span>
    <span style={sx("display:block;font-size:11px;color:var(--color-neutral-700);line-height:1.6;margin-top:3px")}>{it.d}</span>
    <span style={sx("display:flex;align-items:center;gap:7px;margin-top:7px")}>
    <span style={sx("font:800 13.5px var(--font-heading)")}>{it.price} <span style={sx("font-size:9px")}>{T['common.currency']}</span></span>
    {it.tag ? (<><span style={sx("font:700 9px var(--font-heading);background:var(--color-accent-200);color:var(--color-accent-700);padding:4px 6px")}>{it.tag}</span></>) : null}
    </span>
    </span>
    <span style={sx("position:relative;width:70px;height:70px;flex:none;overflow:hidden")}><ImageArea slot={it.image} /></span>
    </button>
    </React.Fragment>))}
    
    {v.noResultsVisible ? (<>
    <div style={sx("padding:34px 16px;border-top:1px solid var(--color-divider)")}><h4 style={sx("margin:0;font-size:17px")}>{v.noResultsTitle}</h4><p style={sx("margin:7px 0 0;font-size:12.5px;color:var(--color-neutral-700)")}>{T['menu.noResultsBody']}</p></div>
    </>) : null}
    
    <div style={sx("height:22px")}></div>
    </div>
    </>) : null}
    
    {v.isItem ? (<>
    <div data-screen-label="Item" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    
    <div style={sx("display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:2px solid #201e1d;background:#fff;position:sticky;top:0;z-index:5")}>
    <button onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex;flex:none")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("flex:1;min-width:0")}><span style={sx("display:block;font:800 13px/1.35 var(--font-heading);overflow:hidden;text-overflow:ellipsis;white-space:nowrap")}>{v.itemName}</span><span style={sx("display:block;font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:2px")}>{v.itemBase} {T['item.basePriceSuffix']}</span></span>
    <span style={sx("position:relative;flex:none;width:40px;height:40px;overflow:hidden")}><ImageArea slot={v.itemImage} /></span>
    </div>
    
    <div style={sx("height:196px;position:relative;border-bottom:2px solid #201e1d;overflow:hidden")}><ImageArea slot={v.itemImage} /></div>
    
    <div style={sx("background:#fff;padding:16px;border-bottom:2px solid #201e1d")}>
    <h3 style={sx("margin:0;font-size:22px;line-height:1.3")}>{v.itemName}</h3>
    <p style={sx("margin:8px 0 0;font-size:12px;color:var(--color-neutral-700);line-height:1.8")}>{v.itemDesc}</p>
    <div style={sx("font:800 19px var(--font-heading);margin-top:11px")}>{v.itemBase} <span style={sx("font-size:11px")}>{T['common.currency']}</span></div>
    </div>
    
    <div style={sx("padding:15px 16px 3px")}><h6 style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['item.choicesHeading']}</h6></div>
    
    {(v.groups || []).map((g, $index) => (<React.Fragment key={$index}>
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div style={sx("display:flex;align-items:flex-start;gap:12px;padding:14px 16px 12px")}>
    <span style={sx("flex:1;min-width:0")}><span style={sx("display:block;font:800 15px/1.35 var(--font-heading)")}>{g.name}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{g.hint}</span></span>
    <span style={sx(`flex:none;font:700 9.5px var(--font-heading);padding:5px 7px;background:${g.badgeBg};color:${g.badgeFg};border:2px solid ${g.badgeBc}`)}>{g.badge}</span>
    </div>
    
    {g.isQuota ? (<>
    <div style={sx("background:#201e1d;color:#f3f2f2;padding:11px 16px")}>
    <div style={sx("display:flex;align-items:baseline;justify-content:space-between")}><span style={sx("font:800 12.5px var(--font-heading)")}>{g.quotaLabel}</span><span style={sx("font-size:11px;color:var(--color-neutral-400)")}>{g.quotaLeft}</span></div>
    <div style={sx("display:flex;gap:3px;margin-top:9px;height:6px")}>{(g.bars || []).map((b, $index) => (<React.Fragment key={$index}><span style={sx(`flex:1;background:${b.bg}`)}></span></React.Fragment>))}</div>
    </div>
    </>) : null}
    
    {g.isPick ? (<>
    {(g.opts || []).map((o, $index) => (<React.Fragment key={$index}>
    <button onClick={o.pick} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:13px 16px;cursor:pointer")}>
    <span style={sx(`flex:1;min-width:0;font-size:13px;line-height:1.45;font-weight:${o.w};color:${o.fg};text-decoration:${o.deco}`)}>{o.n}</span>
    <span style={sx(`flex:none;font:700 12px var(--font-heading);color:${o.priceFg};white-space:nowrap`)}>{o.plus}</span>
    <span style={sx(`flex:none;width:20px;height:20px;border:2px solid ${o.dotBc};border-radius:${o.dotRadius};display:flex;align-items:center;justify-content:center;background:${o.boxBg}`)}>
    <span style={sx(`width:8px;height:8px;border-radius:${o.dotRadius};background:${o.dotBg};opacity:${o.dotOp}`)}></span>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" style={sx(`position:absolute;opacity:${o.tick}`)}><path d="M20 6 9 17l-5-5"></path></svg>
    </span>
    </button>
    </React.Fragment>))}
    </>) : null}
    
    {g.isCount ? (<>
    {(g.opts || []).map((o, $index) => (<React.Fragment key={$index}>
    <div style={sx("display:flex;align-items:center;gap:12px;border-top:1px solid var(--color-divider);padding:10px 16px")}>
    <span style={sx("flex:1;min-width:0")}><span style={sx(`display:block;font-size:13px;line-height:1.45;font-weight:${o.w};color:${o.fg}`)}>{o.n}</span><span style={sx(`display:block;font:600 10.5px var(--font-heading);color:${o.priceFg};margin-top:2px`)}>{o.plus}</span></span>
    <span style={sx(`flex:none;display:flex;align-items:center;border:2px solid ${o.bc}`)}>
    <button onClick={o.dec} style={sx(`width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer;opacity:${o.decOp}`)}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 13px var(--font-heading);width:26px;text-align:center")}>{o.count}</span>
    <button onClick={o.inc} style={sx(`width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;cursor:pointer;background:${o.incBg};opacity:${o.incOp}`)}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={o.incFg} strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </span>
    </div>
    </React.Fragment>))}
    </>) : null}
    
    </div>
    </React.Fragment>))}
    
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;padding:14px 16px 16px")}>
    <h5 style={sx("margin:0;font-size:15px")}>{v.itemNotesTitle}</h5>
    <p style={sx("margin:5px 0 11px;font-size:11.5px;color:var(--color-neutral-600);line-height:1.7")}>{v.itemNotesHint}</p>
    <textarea value={v.notes} onChange={v.onNotes} placeholder={T['item.notesPlaceholder']} rows={3} maxLength={v.itemNoteMax} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:11px;font-size:12.5px;line-height:1.6;resize:none")}></textarea>
    <div style={sx("font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:6px")}>{v.notesCount}</div>
    </div>
    
    <div style={sx("height:14px")}></div>
    
    <div className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;display:flex;align-items:stretch;gap:10px;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <div style={sx("flex:none;display:flex;align-items:center;border:2px solid #201e1d;background:#fff")}>
    <button onClick={v.qtyDown} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${v.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${v.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 15px var(--font-heading);width:28px;text-align:center")}>{v.qty}</span>
    <button onClick={v.qtyUp} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </div>
    <button onClick={v.addToCart} style={sx(`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:9px;border:0;cursor:pointer;font-family:var(--font-heading);font-size:13px;font-weight:800;padding:12px 14px;background:${v.addBg};color:${v.addFg}`)}><span>{v.addLabel}</span><span style={sx(`opacity:${v.addPriceOp}`)}>· {v.itemTotal} {T['common.currency']}</span></button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isCats ? (<>
    <div data-screen-label="Categories" style={sx("flex:1")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 12px var(--font-heading)")}>{T['categories.title']}</span>
    <span style={sx("width:20px")}></span>
    </div>
    <div style={sx("padding:17px 16px 13px")}>
    <h3 style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['categories.heading']}</h3>
    <p style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['categories.body']}</p>
    </div>
    <div style={sx("display:grid;grid-template-columns:1fr 1fr;gap:2px;padding:0 16px 20px")}>
    {(v.catTiles || []).map((c, $index) => (<React.Fragment key={$index}>
    <button onClick={c.pick} style={sx(`position:relative;display:block;padding:0;border:2px solid #201e1d;cursor:pointer;background:none;grid-column:${c.span};overflow:hidden`)}>
    <span style={sx(`display:block;position:relative;height:${c.h}`)}><ImageArea slot={c.image} /></span>
    <span style={sx(`position:absolute;inset-inline-start:0;bottom:0;max-width:100%;box-sizing:border-box;text-align:start;padding:10px 12px;font-family:var(--font-heading);font-size:13px;font-weight:800;line-height:1.35;background:${c.plateBg};color:${c.plateFg}`)}>{c.full}</span>
    </button>
    </React.Fragment>))}
    </div>
    </div>
    </>) : null}
    
    {v.isCart ? (<>
    <div data-screen-label="Cart" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    
    <div style={sx("display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:2px solid #201e1d;background:#fff;position:sticky;top:0;z-index:5")}>
    <button onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex;flex:none")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("flex:1;min-width:0")}><span style={sx("display:block;font:800 13px var(--font-heading)")}>{v.brandName}</span><span style={sx("display:block;font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:2px")}>{v.areaName} · {v.areaMins} {T['common.minutes']}</span></span>
    <img src={v.brandLogo} alt="" style={sx("height:26px;width:auto;max-width:96px;object-fit:contain;flex:none")} />
    </div>
    
    {v.cartEmpty ? (<>
    <div style={sx("padding:48px 20px 40px;flex:1;background:#fff;border-bottom:2px solid #201e1d")}>
    <h3 style={sx("margin:0;font-size:22px;line-height:1.3")}>{v.emptyCartTitle}</h3>
    <p style={sx("margin:9px 0 20px;font-size:12.5px;color:var(--color-neutral-700);line-height:1.7")}>{v.emptyCartBody}</p>
    <button onClick={v.goMenu} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px")}>{T['cart.browseMenu']}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div>
    
    <div style={sx("background:#fff;border-bottom:2px solid #201e1d")}>
    <div style={sx("display:flex;align-items:flex-start;gap:12px;padding:15px 16px 12px")}>
    <span style={sx("flex:1;min-width:0")}><span style={sx("display:block;font:800 17px var(--font-heading)")}>{T['cart.title']}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{v.cartCount}</span></span>
    <button onClick={v.goMenu} style={sx("flex:none;display:flex;align-items:center;gap:6px;background:none;border:0;padding:0;cursor:pointer;font:800 11.5px var(--font-heading);color:var(--color-accent-700)")}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg>{T['cart.addMore']}</button>
    </div>
    {(v.lines || []).map((l, $index) => (<React.Fragment key={$index}>
    <div style={sx("display:flex;gap:12px;padding:13px 16px;border-top:1px solid var(--color-divider)")}>
    <span style={sx("position:relative;flex:none;width:52px;height:52px;overflow:hidden")}><ImageArea slot={l.image} /></span>
    <span style={sx("flex:1;min-width:0")}>
    <span style={sx("display:flex;align-items:baseline;gap:10px")}><span style={sx("flex:1;font:800 13.5px/1.4 var(--font-heading)")}>{l.n}</span><span style={sx("font:800 13px var(--font-heading);white-space:nowrap")}>{l.total} <span style={sx("font-size:9px")}>{T['common.currency']}</span></span></span>
    {(l.notes || []).map((note, $index) => (<React.Fragment key={$index}>
    <span style={sx("display:block;font-size:11px;color:var(--color-neutral-700);line-height:1.6;margin-top:3px")}>{note}</span>
    </React.Fragment>))}
    <span style={sx("display:flex;align-items:center;gap:10px;margin-top:9px")}>
    <span style={sx("display:flex;align-items:center;border:2px solid #201e1d")}>
    <button onClick={l.dec} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${l.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${l.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 13px var(--font-heading);width:26px;text-align:center")}>{l.qty}</span>
    <button onClick={l.inc} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </span>
    <span style={sx("flex:1")}></span>
    </span>
    </span>
    </div>
    </React.Fragment>))}
    <button onClick={v.toggleKitchenNote} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:14px 16px;cursor:pointer")}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={sx("flex:none")}><path d="M4 3h16v18l-3-2-3 2-3-2-3 2z"></path><path d="M8 8h8"></path><path d="M8 12h5"></path></svg>
    <span style={sx("flex:1;min-width:0;font-size:13px")}>{v.kitchenNoteLabel}</span>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round" style={sx("flex:none")}><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    {v.kitchenNoteOpen ? (<>
    <div style={sx("padding:0 16px 14px")}>
    <textarea value={v.orderNote} onChange={v.onOrderNote} placeholder={T['cart.orderNotePlaceholder']} rows={2} maxLength={v.orderNoteMax} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:11px;font-size:12.5px;line-height:1.6;resize:none")}></textarea>
    </div>
    </>) : null}
    </div>
    
    {v.showUpsell ? (<>
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div style={sx("padding:15px 16px 12px")}><span style={sx("display:block;font:800 17px var(--font-heading)")}>{v.upsellTitle}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{v.upsellHint}</span></div>
    <div style={sx("display:flex;gap:2px;padding:0 16px 12px")}>
    {(v.upsellTabs || []).map((t, $index) => (<React.Fragment key={$index}>
    <button onClick={t.pick} style={sx(`flex:1;min-width:0;box-sizing:border-box;cursor:pointer;padding:11px 8px;border:2px solid ${t.bc};background:${t.bg};color:${t.fg};font-family:var(--font-heading);font-size:12.5px;font-weight:${t.w}`)}>{t.label}</button>
    </React.Fragment>))}
    </div>
    <div className="cc-x" style={sx("display:flex;gap:2px;overflow-x:auto;padding:0 16px 16px")}>
    {(v.upsell || []).map((u, $index) => (<React.Fragment key={$index}>
    <div style={sx("flex:none;width:118px;border:2px solid #201e1d;background:var(--color-bg)")}>
    <div style={sx("position:relative;height:88px;overflow:hidden")}><ImageArea slot={u.image} />
    <button onClick={u.add} style={sx("position:absolute;bottom:0;inset-inline-end:0;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:var(--color-accent);border:0;cursor:pointer")}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </div>
    <div style={sx("padding:9px 10px 11px")}>
    <div style={sx("font:700 11.5px/1.4 var(--font-heading);height:32px;overflow:hidden")}>{u.n}</div>
    <div style={sx("font:800 12.5px var(--font-heading);margin-top:5px")}>{u.price} <span style={sx("font-size:8.5px")}>{T['common.currency']}</span></div>
    </div>
    </div>
    </React.Fragment>))}
    </div>
    </div>
    </>) : null}
    
    
    {v.showPromo ? (<>
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;padding:15px 16px 16px")}>
    <span style={sx("display:block;font:800 17px var(--font-heading)")}>{v.promoTitle}</span>
    <div style={sx("display:flex;gap:2px;margin-top:11px")}>
    <input value={v.promo} onChange={v.onPromo} placeholder={v.promoPlaceholder} style={sx("flex:1;min-width:0;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:12px;font-size:12.5px")} />
    <button onClick={v.applyPromo} style={sx("flex:none;border:2px solid #201e1d;background:none;cursor:pointer;font:800 11.5px var(--font-heading);padding:12px 16px")}>{T['cart.applyPromo']}</button>
    </div>
    {v.promoOn ? (<>
    <div style={sx("margin-top:10px;font-size:11.5px;color:var(--color-accent-700);font-weight:600")}>{T['cart.promoApplied']} {v.promoCode} {T['cart.promoDiscountOf']} {v.promoPercent}%</div>
    </>) : null}
    </div>
    </>) : null}
    
    
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div style={sx("padding:15px 16px 12px")}><span style={sx("display:block;font:800 17px var(--font-heading)")}>{T['cart.summaryTitle']}</span></div>
    <div style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span style={sx("color:var(--color-neutral-700)")}>{T['cart.subtotal']}</span><span style={sx("font-weight:600")}>{v.cartSubtotal} {T['common.currency']}</span></div>
    <div style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span style={sx(`font-weight:600;color:${v.feeFg}`)}>{v.feeLabel}</span></div>
    {v.showFreeHint ? (<>
    <div style={sx("padding:11px 16px;border-top:1px solid var(--color-divider);font-size:11.5px;color:var(--color-accent-700);font-weight:600")}>{v.freeHint}</div>
    </>) : null}
    {v.promoOn ? (<>
    <div style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.promoCode}</span><span style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.discount} {T['common.currency']}</span></div>
    </>) : null}
    <div style={sx("display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-top:2px solid #201e1d")}><span style={sx("font:800 15px var(--font-heading)")}>{T['cart.orderTotal']}</span><span style={sx("font:800 19px var(--font-heading)")}>{v.total} <span style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    </div>
    
    <div style={sx("height:14px")}></div>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;display:flex;align-items:stretch;gap:10px;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <div style={sx("flex:none;display:flex;flex-direction:column;justify-content:center;border:2px solid var(--color-divider);background:#fff;padding:8px 11px")}>
    <span style={sx("font:700 8.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['cart.paymentLabel']}</span>
    <span style={sx("font:800 11.5px var(--font-heading);margin-top:2px")}>{T['cart.cashShort']}</span>
    </div>
    <button disabled={v.busy} onClick={v.goCheckout} style={sx(`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:9px;border:0;cursor:pointer;font-family:var(--font-heading);font-size:13px;font-weight:800;padding:12px 14px;background:${v.checkoutBg};color:${v.checkoutFg}`)}>{v.busy ? (v.lang === 'ar' ? 'جاري التحقق…' : 'Checking…') : v.checkoutLabel}<span style={sx(`opacity:${v.checkoutPriceOp}`)}>· {v.total} {T['common.currency']}</span></button>
    </div>
    </>) : null}
    
    </div>
    </>) : null}
    
    {v.isCheckout ? (<>
    <div data-screen-label="Checkout" style={sx("flex:1")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button onClick={v.goCart} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 12px var(--font-heading)")}>{T['checkout.title']}</span>
    <span style={sx("width:20px")}></span>
    </div>
    <div style={sx("background:#201e1d;color:#f3f2f2;padding:13px 16px;display:flex;align-items:center;gap:11px")}>
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-400)" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3.5 2"></path></svg>
    <div style={sx("flex:1")}><div style={sx("font:800 13px var(--font-heading)")}>{v.areaName} {T['checkout.etaPrefix']} {v.areaMins} {T['common.minutes']}</div><div style={sx("font-size:11px;color:var(--color-neutral-400);margin-top:3px")}>{T['checkout.areaFeeLabel']} {v.areaFee} {T['common.currency']}</div></div>
    </div>
    <div style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;margin-bottom:8px")}><h6 style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.addressLabel']}</h6><button onClick={v.goAddress} style={sx("background:none;border:0;padding:0;cursor:pointer;font:700 11px var(--font-heading);color:var(--color-accent-700)")}>{T['common.edit']}</button></div>
    <div style={sx("font-size:13px;font-weight:600;line-height:1.7")}>{v.addrStreet}<br /><span style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.addrLandmark} · {v.addrPhone}</span></div>
    </div>
    <div style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.timeLabel']}</h6>
    <div style={sx("display:grid;grid-template-columns:1fr 1fr;gap:2px")}>
    <button onClick={v.pickAsap} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:${v.asapW};border:2px solid ${v.asapBc};background:${v.asapBg};color:${v.asapFg}`)}>{T['checkout.asap']}</button>
    <div style={sx("display:flex;align-items:center;justify-content:center;gap:7px;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:600;border:2px solid var(--color-divider);color:var(--color-neutral-600);opacity:.45")}>{T['checkout.scheduled']}<span style={sx("font:700 9px var(--font-heading);border:2px solid var(--color-divider);padding:3px 5px")}>{T['common.comingSoon']}</span></div>
    </div>
    </div>
    <div style={sx("padding:14px 16px;border-bottom:2px solid #201e1d")}>
    <h6 style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.paymentLabel']}</h6>
    <div style={sx("display:flex;align-items:center;gap:11px;border:2px solid var(--color-accent);background:var(--color-accent-100);padding:13px 12px")}>
    <span style={sx("width:17px;height:17px;border:2px solid var(--color-accent);border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none")}><span style={sx("width:7px;height:7px;background:var(--color-accent);border-radius:50%")}></span></span>
    <span style={sx("flex:1")}><span style={sx("display:block;font:800 13px var(--font-heading)")}>{T['payment.cash']}</span><span style={sx("display:block;font-size:11px;color:var(--color-neutral-700);margin-top:3px")}>{T['checkout.prepareCash']} {v.total} {T['checkout.forDriver']}</span></span>
    </div>
    <div style={sx(`display:flex;align-items:center;gap:11px;border:2px solid var(--color-divider);border-top:0;padding:13px 12px;opacity:${v.cardOpacity}`)}>
    <span style={sx("width:17px;height:17px;border:2px solid var(--color-neutral-500);border-radius:50%;flex:none")}></span>
    <span style={sx("flex:1;font:800 13px var(--font-heading)")}>{T['payment.card']}</span>
    <span style={sx("font:700 9.5px var(--font-heading);border:2px solid var(--color-divider);padding:4px 6px")}>{v.cardTag}</span>
    </div>
    </div>
    <div style={sx("padding:14px 16px 6px")}><h6 style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.orderLabel']} {v.cartCount}</h6></div>
    {(v.lines || []).map((l, $index) => (<React.Fragment key={$index}>
    <div style={sx("display:flex;gap:10px;padding:10px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}>
    <span style={sx("font:800 12.5px var(--font-heading);color:var(--color-accent-700)")}>{l.qty}×</span>
    <span style={sx("flex:1;line-height:1.6")}>{l.n}<br /><span style={sx("font-size:11px;color:var(--color-neutral-600)")}>{l.noteLine}</span></span>
    <span style={sx("font:800 12.5px var(--font-heading);white-space:nowrap")}>{l.total}</span>
    </div>
    </React.Fragment>))}
    <div style={sx("padding:13px 16px;border-top:2px solid #201e1d;display:flex;flex-direction:column;gap:8px;font-size:12.5px")}>
    <div style={sx("display:flex;justify-content:space-between")}><span style={sx("color:var(--color-neutral-700)")}>{T['checkout.subtotal']}</span><span style={sx("font-weight:600")}>{v.cartSubtotal} {T['common.currency']}</span></div>
    <div style={sx("display:flex;justify-content:space-between")}><span style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span style={sx("font-weight:600")}>{v.areaFee} {T['common.currency']}</span></div>
    {v.promoOn ? (<>
    <div style={sx("display:flex;justify-content:space-between")}><span style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.promoCode}</span><span style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.discount} {T['common.currency']}</span></div>
    </>) : null}
    </div>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-top:2px solid var(--color-divider)")}><span style={sx("font:800 15px var(--font-heading)")}>{T['checkout.total']}</span><span style={sx("font:800 19px var(--font-heading)")}>{v.total} <span style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    <div style={sx("padding:0 16px 22px")}><button disabled={v.busy} onClick={v.placeOrder} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:16px 14px")}>{v.busy ? (v.lang === 'ar' ? 'جاري إرسال الطلب…' : 'Placing order…') : T['checkout.placeOrder']}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isConfirm ? (<>
    <div data-screen-label="Confirmation" style={sx("flex:1")}>
    <div style={sx("background:var(--color-accent);padding:26px 18px 22px")}>
    <div style={sx("font:700 10.5px var(--font-heading);color:rgba(255,255,255,.85)")}>{T['confirm.orderNo']} {v.orderNo}</div>
    <h1 style={sx("margin:11px 0 0;font-size:36px;line-height:1.18;color:#fff")}>{T['confirm.line1']}<br />{T['confirm.line2']}</h1>
    </div>
    <div style={sx("display:flex;border-bottom:2px solid #201e1d")}>
    <div style={sx("flex:1;padding:13px 16px;border-inline-start:2px solid var(--color-divider)")}><div style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.etaLabel']}</div><div style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.areaMins} {T['common.minutes']}</div></div>
    <div style={sx("flex:1;padding:13px 16px")}><div style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.cashLabel']}</div><div style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.orderTotal} {T['common.currency']}</div></div>
    </div>
    <div style={sx("padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 style={sx("margin:0 0 8px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.deliverTo']}</h6>
    <div style={sx("font-size:13px;font-weight:600;line-height:1.7")}>{v.addrStreet}<br /><span style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.areaName} · {v.addrPhone}</span></div>
    </div>
    <div style={sx("padding:15px 16px 6px")}><h6 style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['confirm.itemsLabel']}</h6></div>
    {(v.orderLines || []).map((ol, $index) => (<React.Fragment key={$index}>
    <div style={sx("padding:10px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}>{ol}</div>
    </React.Fragment>))}
    <div style={sx("padding:18px 16px 22px;display:flex;flex-direction:column;gap:2px;border-top:2px solid #201e1d")}>
    <button onClick={v.goOrders} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px")}>{T['confirm.trackOrders']}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
    <button onClick={v.goMenu} style={sx("text-align:start;border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 12.5px var(--font-heading);padding:14px")}>{T['confirm.backToMenu']}</button>
    </div>
    </div>
    </>) : null}
    
    {v.isArea ? (<>
    <div data-screen-label="Area" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d;background:#fff")}>
    <button onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 12px var(--font-heading)")}>{T['common.deliverTo']}</span>
    <span style={sx("width:20px")}></span>
    </div>
    
    {v.hasSaved ? (<>
    <div style={sx("background:#fff;border-bottom:2px solid #201e1d")}>
    <div style={sx("padding:15px 16px 12px")}><span style={sx("display:block;font:800 16px var(--font-heading)")}>{T['area.savedTitle']}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{T['area.savedHint']}</span></div>
    {(v.savedList || []).map((sa, $index) => (<React.Fragment key={$index}>
    <button onClick={sa.pick} style={sx(`display:flex;align-items:flex-start;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:13px 16px;background:${sa.bg}`)}>
    <span style={sx(`flex:none;margin-top:2px;width:18px;height:18px;border:2px solid ${sa.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center`)}><span style={sx(`width:8px;height:8px;border-radius:50%;background:${sa.dotBg}`)}></span></span>
    <span style={sx("flex:1;min-width:0")}>
    <span style={sx("display:flex;align-items:center;gap:7px")}><span style={sx("font:800 13.5px var(--font-heading)")}>{sa.label}</span><span style={sx("font:700 9px var(--font-heading);border:2px solid var(--color-divider);padding:3px 5px;color:var(--color-neutral-600)")}>{sa.area}</span></span>
    <span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6;margin-top:4px")}>{sa.street}</span>
    </span>
    </button>
    </React.Fragment>))}
    </div>
    </>) : null}
    
    <div style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div style={sx("padding:15px 16px 12px")}><span style={sx("display:block;font:800 16px var(--font-heading)")}>{v.areaPanelTitle}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{T['area.pickHint']}</span></div>
    <div style={sx("padding:0 16px 14px")}>
    <div style={sx("display:flex;align-items:center;gap:9px;border:2px solid var(--color-divider);background:#fff;padding:12px")}>
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
    <input value={v.areaQuery} onChange={v.onAreaQuery} placeholder={T['area.searchPlaceholder']} style={sx("flex:1;min-width:0;border:0;background:none;font-size:13px;padding:0")} />
    {v.hasAreaQuery ? (<>
    <button onClick={v.clearAreaQuery} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg></button>
    </>) : null}
    </div>
    </div>
    
    {v.hasAreaQuery ? (<>
    {(v.areaList || []).map((ar, $index) => (<React.Fragment key={$index}>
    <button onClick={ar.pick} style={sx(`display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:14px 16px;background:${ar.bg}`)}>
    <span style={sx(`flex:none;width:18px;height:18px;border:2px solid ${ar.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center`)}><span style={sx(`width:8px;height:8px;border-radius:50%;background:${ar.dotBg}`)}></span></span>
    <span style={sx(`flex:1;min-width:0;font-family:var(--font-heading);font-size:14px;font-weight:${ar.w}`)}>{ar.n}</span>
    </button>
    </React.Fragment>))}
    {v.noAreaResults ? (<>
    <div style={sx("padding:22px 16px;border-top:1px solid var(--color-divider)")}><div style={sx("font:800 14px var(--font-heading)")}>{v.outsideZone}</div><div style={sx("font-size:11.5px;color:var(--color-neutral-700);line-height:1.7;margin-top:6px")}>{T['area.noResultsBody']}</div></div>
    </>) : null}
    </>) : null}
    </div>
    
    <div style={sx("height:14px")}></div>
    
    <div className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <button onClick={v.goMenu} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:15px 14px")}>{T['area.confirmPrefix']} {v.areaName}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M20 6 9 17l-5-5"></path></svg></button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isAddress ? (<>
    <div data-screen-label="Address" style={sx("flex:1")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button onClick={v.addrBack} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 12px var(--font-heading)")}>{T['address.title']}</span>
    <span style={sx("width:20px")}></span>
    </div>
    <div style={sx("height:136px;background:repeating-linear-gradient(135deg,#dedbdb 0 7px,#eae9e9 7px 14px);display:flex;align-items:flex-end;padding:10px;border-bottom:2px solid #201e1d")}>
    <span style={sx("font:400 9.5px ui-monospace,monospace;color:var(--color-neutral-700);background:var(--color-bg);padding:3px 6px")}>{T['address.mapPlaceholder']}</span>
    </div>
    <div style={sx("padding:16px 16px 6px")}><h3 style={sx("margin:0;font-size:20px;line-height:1.3")}>{T['address.heading']}</h3><p style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['address.body']}</p></div>
    <div style={sx("padding:12px 16px 0")}>
    <h6 style={sx("margin:0 0 7px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.areaLabel']}</h6>
    <div style={sx("border:2px solid #201e1d;background:#fff")}>
    {(v.areas || []).map((ar, $index) => (<React.Fragment key={$index}>
    <button onClick={ar.pick} style={sx(`display:flex;align-items:center;gap:10px;width:100%;text-align:start;border:0;border-top:1px solid var(--color-divider);cursor:pointer;padding:12px;background:${ar.bg}`)}>
    <span style={sx(`width:16px;height:16px;border:2px solid ${ar.dotBc};border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none`)}><span style={sx(`width:7px;height:7px;border-radius:50%;background:${ar.dotBg}`)}></span></span>
    <span style={sx(`flex:1;font-family:var(--font-heading);font-size:13px;font-weight:${ar.w}`)}>{ar.n}</span>
    <span style={sx("font-size:11.5px;font-weight:600;color:var(--color-neutral-700)")}>{ar.meta}</span>
    </button>
    </React.Fragment>))}
    <div style={sx("display:flex;align-items:center;gap:10px;padding:12px;border-top:1px solid var(--color-divider);opacity:.45")}>
    <span style={sx("width:16px;height:16px;border:2px solid var(--color-neutral-500);border-radius:50%;flex:none")}></span>
    <span style={sx("flex:1;font:600 13px var(--font-heading)")}>{T['address.otherAreas']}</span>
    <span style={sx("font-size:11.5px")}>{T['address.outsideZone']}</span>
    </div>
    </div>
    </div>
    <div style={sx("padding:14px 16px 0;display:flex;flex-direction:column;gap:12px")}>
    <div><h6 style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.streetLabel']}</h6><input value={v.addrStreet} onChange={v.onStreet} style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div>
    <div><h6 style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.landmarkLabel']}</h6><input value={v.addrLandmark} onChange={v.onLandmark} placeholder={T['address.landmarkPlaceholder']} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:#fff;padding:12px;font-size:13px")} /></div>
    <div><h6 style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.phoneLabel']}</h6><div style={sx("display:flex;gap:2px")}><span style={sx("border:2px solid var(--color-divider);padding:12px;font-size:13px;font-weight:600")}>{T['common.dialCode']}</span><input value={v.addrPhone} onChange={v.onPhone} style={sx("flex:1;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div></div>
    <div><h6 style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.labelLabel']}</h6><div style={sx("display:flex;gap:2px")}>
    {(v.labels || []).map((lb, $index) => (<React.Fragment key={$index}>
    <button onClick={lb.pick} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:11.5px;padding:11px 13px;font-weight:${lb.w};border:2px solid ${lb.bc};background:${lb.bg};color:${lb.fg}`)}>{lb.n}</button>
    </React.Fragment>))}
    </div></div>
    </div>
    <div style={sx("padding:20px 16px 22px")}><button disabled={v.busy} onClick={v.saveAddress} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:15px 14px")}>{T['address.save']}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M20 6 9 17l-5-5"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isOrders ? (<>
    <div data-screen-label="Orders" style={sx("flex:1")}>
    <div style={sx("padding:16px 16px 14px;border-bottom:2px solid #201e1d")}><h3 style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['nav.orders']}</h3><p style={sx("margin:6px 0 0;font-size:11.5px;color:var(--color-neutral-700)")}>{v.historyCount}</p></div>
    {(v.history || []).map((o, $index) => (<React.Fragment key={$index}>
    <div style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div style={sx("display:flex;align-items:baseline;gap:10px")}>
    <span style={sx("flex:1;font:800 14px var(--font-heading)")}>{o.no}</span>
    <span style={sx("font-size:11px;color:var(--color-neutral-600)")}>{o.when}</span>
    </div>
    <div style={sx("font-size:11.5px;color:var(--color-neutral-700);line-height:1.7;margin-top:5px")}>{o.summary}</div>
    <div style={sx("display:flex;align-items:center;gap:10px;margin-top:11px")}>
    <span style={sx("flex:1;font:800 14px var(--font-heading)")}>{o.total} <span style={sx("font-size:9px")}>{T['common.currency']}</span></span>
    <button onClick={o.reorder} style={sx("border:2px solid #201e1d;background:none;cursor:pointer;font:800 11.5px var(--font-heading);padding:9px 14px")}>{T['orders.reorder']}</button>
    </div>
    </div>
    </React.Fragment>))}
    <div style={sx("height:22px")}></div>
    </div>
    </>) : null}
    
    {v.isAccount ? (<>
    <div data-screen-label="Account" style={sx("flex:1")}>
    <div style={sx("padding:16px 16px 14px;border-bottom:2px solid #201e1d")}><h3 style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['nav.account']}</h3><p style={sx("margin:6px 0 0;font-size:12px;color:var(--color-neutral-700)")}>{v.addrPhone}</p></div>
    <button onClick={v.goAddress} style={sx("display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--color-divider);padding:15px 16px;cursor:pointer")}>
    <span style={sx("flex:1")}><span style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['account.addresses']}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{v.addrLabel} · {v.addrStreet}</span></span>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    <button onClick={v.goOrders} style={sx("display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--color-divider);padding:15px 16px;cursor:pointer")}>
    <span style={sx("flex:1")}><span style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['account.orderHistory']}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{v.historyCount}</span></span>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    <div style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span style={sx("flex:1")}><span style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['checkout.paymentLabel']}</span><span style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{T['account.paymentSummary']} {v.cardTag}</span></span>
    </div>
    <div style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span style={sx("flex:1;font:800 13.5px var(--font-heading)")}>{T['account.notifications']}</span>
    <button onClick={v.toggleNotif} style={sx(`width:46px;height:26px;border:2px solid #201e1d;background:${v.notifBg};cursor:pointer;padding:0;display:flex;align-items:center;justify-content:${v.notifJustify}`)}><span style={sx(`width:18px;height:18px;background:${v.notifKnob};margin:0 2px`)}></span></button>
    </div>
    <div style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span style={sx("flex:1;font:800 13.5px var(--font-heading)")}>{T['account.language']}</span>
    <button onClick={v.toggleLanguage} style={sx("display:flex;gap:2px;border:0;background:none;padding:0;cursor:pointer")}>
    <span style={sx(`font:800 11.5px var(--font-heading);padding:8px 12px;${v.lang === 'ar' ? 'background:#201e1d;color:var(--color-bg)' : 'border:2px solid var(--color-divider)'}`)}>{T['account.arabic']}</span>
    <span style={sx(`font:800 11.5px var(--font-heading);padding:8px 12px;${v.lang === 'en' ? 'background:#201e1d;color:var(--color-bg)' : 'border:2px solid var(--color-divider)'}`)}>EN</span>
    </button>
    </div>
    
    <div style={sx("padding:18px 16px 24px")}><button onClick={v.goSignin} style={sx("text-align:start;width:100%;border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 12.5px var(--font-heading);color:var(--color-accent-700);padding:14px")}>{v.accountActionLabel}</button></div>
    </div>
    </>) : null}
    
    {v.isSignin ? (<>
    <div data-screen-label="Sign in" style={sx("flex:1;display:flex;flex-direction:column")}>
    <div style={sx("display:flex;align-items:center;padding:18px 16px;background:#fff;border-bottom:2px solid #201e1d")}>
    <img src={v.brandLogo} alt={T['brand.logoAlt']} style={sx("height:52px;width:auto;max-width:170px;object-fit:contain")} />
    </div>
    <div style={sx("background:var(--color-accent);padding:26px 18px 22px")}>
    <div style={sx("font:700 10.5px var(--font-heading);color:rgba(255,255,255,.85)")}>{T['signin.kicker']}</div>
    <h1 style={sx("margin:11px 0 0;font-size:34px;line-height:1.2;color:#fff")}>{T['signin.line1']}<br />{T['signin.line2']}</h1>
    </div>
    <div style={sx("padding:20px 16px 0")}>
    <h6 style={sx("margin:0 0 7px;font-size:11px;color:var(--color-neutral-600)")}>{v.lang === 'ar' ? 'البريد الإلكتروني' : 'Email address'}</h6>
    <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={v.email} onChange={v.onEmail} placeholder="name@example.com" style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:14px;font-size:15px;font-weight:600")} />
    {v.authError ? <p role="alert" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-accent-700);font-weight:700")}>{v.authError}</p> : null}
    <p style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.7")}>{T['signin.legal']}</p>
    </div>
    <div style={sx("padding:20px 16px 24px;margin-top:auto")}><button disabled={v.busy} onClick={v.sendOtp} style={sx(`display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);padding:16px 14px;background:${v.otpSendBg};color:${v.otpSendFg}`)}>{v.lang === 'ar' ? 'متابعة' : 'Continue'}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isOtp ? (<>
    <div data-screen-label="Password" style={sx("flex:1;display:flex;flex-direction:column")}>
    <div style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button onClick={v.goSignin} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span style={sx("font:800 12px var(--font-heading)")}>{v.lang === 'ar' ? 'كلمة المرور' : 'Password'}</span>
    <span style={sx("width:20px")}></span>
    </div>
    <div style={sx("padding:24px 16px 0")}>
    <h3 style={sx("margin:0;font-size:22px;line-height:1.3")}>{v.lang === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}</h3>
    <p style={sx("margin:9px 0 0;font-size:12.5px;color:var(--color-neutral-700);line-height:1.7;direction:ltr;text-align:start")}>{v.email}</p>
    <input type="password" autoComplete="current-password" dir="ltr" value={v.password} onChange={v.onPassword} style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:15px;font-size:16px;font-weight:600;margin-top:20px")} />
    {v.authError ? <p role="alert" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-accent-700);font-weight:700")}>{v.authError}</p> : null}
    </div>
    <div style={sx("padding:20px 16px 24px;margin-top:auto")}><button disabled={v.busy} onClick={v.verifyOtp} style={sx(`display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);padding:16px 14px;background:${v.verifyBg};color:${v.verifyFg}`)}>{v.busy ? (v.lang === 'ar' ? 'جاري الدخول…' : 'Signing in…') : (v.lang === 'ar' ? 'تسجيل الدخول' : 'Sign in')}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.error ? <button onClick={v.dismissError} role="alert" style={sx("position:fixed;z-index:20;inset-inline:12px;top:12px;max-width:406px;margin:auto;border:2px solid #201e1d;background:#fff;color:#ae1800;padding:12px 14px;text-align:start;font-weight:700;cursor:pointer")}>{v.error}</button> : null}
    <div className="cc-safe-nav" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto")}>
    {v.showCartBar ? (<>
    <button onClick={v.goCart} style={sx("display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:start;border:0;border-top:2px solid #201e1d;background:var(--color-accent);padding:12px 16px;cursor:pointer")}>
    <span><span style={sx("display:block;font:800 12.5px var(--font-heading);color:#fff")}>{v.cartCount} · {v.cartSubtotal} {T['common.currency']}</span><span style={sx("display:block;font-size:10.5px;color:rgba(255,255,255,.85)")}>+ {v.areaFee} {T['cartbar.feeSuffix']} {v.areaName}</span></span>
    <span style={sx("font:800 11.5px var(--font-heading);background:#fff;color:var(--color-accent-700);padding:9px 12px")}>{T['nav.cart']}</span>
    </button>
    </>) : null}
    {v.showNav ? (<>
    <div style={sx("display:flex;border-top:2px solid #201e1d;background:var(--color-bg)")}>
    <button onClick={v.goMenu} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabMenuFg}`)}>
    <span style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabMenuBar}`)}></span>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabMenuSw} strokeLinecap="round" strokeLinejoin="round"><path d="M4 14a8 8 0 0 1 16 0"></path><path d="M2 14h20"></path><path d="M6 18h12"></path></svg>
    <span style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabMenuW}`)}>{T['nav.menu']}</span>
    </button>
    <button onClick={v.goCart} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabCartFg}`)}>
    <span style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabCartBar}`)}></span>
    <span style={sx("position:relative;display:flex")}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabCartSw} strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
    {v.hasCart ? (<><span style={sx("position:absolute;top:-6px;inset-inline-end:-9px;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;background:var(--color-accent);color:#fff;font:800 10px var(--font-heading);display:flex;align-items:center;justify-content:center")}>{v.cartQty}</span></>) : null}
    </span>
    <span style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabCartW}`)}>{T['nav.cart']}</span>
    </button>
    <button onClick={v.goOrders} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabOrdersFg}`)}>
    <span style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabOrdersBar}`)}></span>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabOrdersSw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v5l3 2"></path><circle cx="12" cy="12" r="9"></circle></svg>
    <span style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabOrdersW}`)}>{T['nav.orders']}</span>
    </button>
    <button onClick={v.goAccount} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid transparent;box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabAccountFg}`)}>
    <span style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabAccountBar}`)}></span>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabAccountSw} strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
    <span style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabAccountW}`)}>{T['nav.account']}</span>
    </button>
    </div>
    </>) : null}
    </div>
    
    </div>
  );
}
