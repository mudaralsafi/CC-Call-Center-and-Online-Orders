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
    <div data-cc-element="shared.div.001" dir={v.dir} lang={v.lang} className="cc-root" style={sx("max-width:430px;margin:0 auto;min-height:100vh;background:var(--color-bg);border-inline:2px solid #201e1d;display:flex;flex-direction:column;position:relative")}>
    
    
    
    {v.isMenu ? (<>
    <div data-cc-element="menu.div.001" data-cc-orderable data-screen-label="Menu" style={sx("flex:1")}>
    <div data-cc-element="menu.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;background:#fff;border-bottom:2px solid #201e1d;position:sticky;top:0;z-index:5")}>
    <img data-cc-element="menu.img.003" src={v.brandLogo} alt={T['brand.logoAlt']} style={sx("height:44px;width:auto;max-width:148px;object-fit:contain;flex:none")} />
    <div data-cc-element="menu.div.004" style={sx("display:flex;align-items:center;gap:6px")}>
    <button data-cc-element="menu.button.005" onClick={v.goOrders} style={sx("display:flex;align-items:center;height:40px;padding:0 11px;background:none;border:2px solid var(--color-divider);cursor:pointer;font:800 11px var(--font-heading);color:#201e1d;white-space:nowrap")}>{T['nav.orders']}</button>
    <button data-cc-element="menu.button.006" onClick={v.goCart} style={sx("display:flex;align-items:center;gap:7px;height:40px;padding:0 11px;background:none;border:2px solid #201e1d;cursor:pointer;font:800 11px var(--font-heading);color:#201e1d;white-space:nowrap")}>
    <span data-cc-element="menu.span.007">{T['nav.cart']}</span>
    {v.hasCart ? (<><span data-cc-element="menu.span.008" style={sx("min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;background:var(--color-accent);color:#fff;font:800 10.5px var(--font-heading);display:flex;align-items:center;justify-content:center")}>{v.cartQty}</span></>) : null}
    </button>
    </div>
    </div>
    
    {v.showPoster ? (<>
    <div data-cc-element="menu.div.009" data-cc-section="home.poster" style={sx("background:var(--color-accent);padding:24px 18px 22px;border-top:2px solid #201e1d")}>
    <div data-cc-element="menu.div.010" style={sx("display:inline-block;font:800 10px var(--font-heading);color:var(--color-accent);background:#fff;padding:6px 8px")}>{v.posterKicker}</div>
    <h1 data-cc-element="menu.h1.011" style={sx("margin:14px 0 0;font-size:38px;line-height:1.5;color:#fff")}>{v.posterLine1}<br />{v.posterLine2}</h1>
    <div data-cc-element="menu.div.012" data-cc-section="home.deliveryBar" style={sx("margin-top:22px;background:#fff")}>
    <button data-cc-element="menu.button.013" onClick={v.goArea} style={sx("display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:start;border:0;background:none;cursor:pointer;padding:13px 14px")}>
    <svg data-cc-element="menu.svg.014" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={sx("flex:none")}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle></svg>
    <span data-cc-element="menu.span.015" style={sx("flex:1;min-width:0")}><span data-cc-element="menu.span.016" style={sx("display:block;font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.areaLabel']}</span><span data-cc-element="menu.span.017" style={sx("display:block;font:800 15px var(--font-heading);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap")}>{v.areaName}</span></span>
    <span data-cc-element="menu.span.018" style={sx("flex:none;font:800 10.5px var(--font-heading);border:2px solid #201e1d;padding:8px 10px")}>{T['common.change']}</span>
    </button>
    <div data-cc-element="menu.div.019" style={sx("display:flex;border-top:1px solid var(--color-divider)")}>
    <div data-cc-element="menu.div.020" style={sx("flex:1;padding:10px 14px;border-inline-end:1px solid var(--color-divider)")}><span data-cc-element="menu.span.021" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.etaLabel']}</span><span data-cc-element="menu.span.022" style={sx("display:block;font:800 13px var(--font-heading);margin-top:2px")}>{v.areaMins} {T['common.minutes']}</span></div>
    <div data-cc-element="menu.div.023" style={sx("flex:1;padding:10px 14px")}><span data-cc-element="menu.span.024" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['home.feeLabel']}</span><span data-cc-element="menu.span.025" style={sx("display:block;font:800 13px var(--font-heading);margin-top:2px")}>{v.areaFee} {T['common.currency']}</span></div>
    </div>
    </div>
    </div>
    </>) : null}
    
    {v.showHero ? (<>
    <div data-cc-element="menu.div.026" data-cc-section="home.featured" style={sx("height:188px;position:relative;border-bottom:2px solid #201e1d")}><ImageArea slot="home.hero" />
    <button data-cc-element="menu.button.027" onClick={v.openFeature} style={sx("position:absolute;inset-inline-start:0;bottom:0;background:#201e1d;color:#f3f2f2;padding:11px 14px;border:0;cursor:pointer;text-align:start")}><span data-cc-element="menu.span.028" style={sx("display:block;font:700 9.5px var(--font-heading);color:var(--color-accent-400)")}>{v.featuredKicker}</span><span data-cc-element="menu.span.029" style={sx("display:block;font:800 15px/1.35 var(--font-heading)")}>{v.featuredTitle}</span></button>
    </div>
    </>) : null}
    
    {v.showSearch ? (<>
    <div data-cc-element="menu.div.030" data-cc-section="home.search" style={sx("display:flex;align-items:center;gap:9px;padding:11px 16px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;background:#fff")}>
    <svg data-cc-element="menu.svg.031" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
    <input data-cc-element="menu.input.032" value={v.query} onChange={v.onQuery} placeholder={v.searchPlaceholder} style={sx("flex:1;border:0;background:none;font-size:13px;padding:0")} />
    {v.hasQuery ? (<>
    <button data-cc-element="menu.button.033" onClick={v.clearQuery} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="menu.svg.034" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg></button>
    </>) : null}
    </div>
    </>) : null}
    
    
    {v.noQuery ? (<>
    <div data-cc-element="menu.div.035" data-cc-section="home.categoryNav" style={sx("border-bottom:2px solid #201e1d")}>
    <div data-cc-element="menu.div.036" style={sx("display:flex;border-bottom:2px solid #201e1d")}>
    {(v.cats || []).map((c, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="menu.button.037" onClick={c.pick} style={sx(`flex:1;min-width:0;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;cursor:pointer;padding:13px 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--font-heading);font-size:11.5px;font-weight:${c.w};background:${c.bg};color:${c.fg}`)}>{c.short}</button>
    </React.Fragment>))}
    <button data-cc-element="menu.button.038" onClick={v.goCats} style={sx("flex:none;display:flex;align-items:center;gap:7px;border:0;cursor:pointer;background:var(--color-accent);color:#fff;padding:13px 11px;font:800 11px var(--font-heading);white-space:nowrap")}>
    <svg data-cc-element="menu.svg.039" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect></svg>
    {T['menu.allCategories']}
    </button>
    </div>
    </div>
    </>) : null}
    
    
    <h3 data-cc-element="menu.h3.040" data-cc-section="home.itemList" style={sx("margin:0;padding:17px 16px 8px;font-size:20px;line-height:1.3")}>{v.listTitle}</h3>
    
    {(v.items || []).map((it, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="menu.button.041" data-cc-section="home.itemList" onClick={it.open} style={sx("display:flex;gap:12px;width:100%;text-align:start;background:none;border:0;border-top:1px solid var(--color-divider);padding:12px 16px;cursor:pointer")}>
    <span data-cc-element="menu.span.042" style={sx("flex:1;min-width:0")}>
    <span data-cc-element="menu.span.043" style={sx("display:block;font:800 14px/1.4 var(--font-heading)")}>{it.n}</span>
    <span data-cc-element="menu.span.044" style={sx("display:block;font-size:11px;color:var(--color-neutral-700);line-height:1.6;margin-top:3px")}>{it.d}</span>
    <span data-cc-element="menu.span.045" style={sx("display:flex;align-items:center;gap:7px;margin-top:7px")}>
    <span data-cc-element="menu.span.046" style={sx("font:800 13.5px var(--font-heading)")}>{it.price} <span data-cc-element="menu.span.047" style={sx("font-size:9px")}>{T['common.currency']}</span></span>
    {it.tag ? (<><span data-cc-element="menu.span.048" style={sx("font:700 9px var(--font-heading);background:var(--color-accent-200);color:var(--color-accent-700);padding:4px 6px")}>{it.tag}</span></>) : null}
    </span>
    </span>
    <span data-cc-element="menu.span.049" style={sx("position:relative;width:70px;height:70px;flex:none;overflow:hidden")}><ImageArea slot={it.image} /></span>
    </button>
    </React.Fragment>))}
    
    {v.noResultsVisible ? (<>
    <div data-cc-element="menu.div.050" data-cc-section="home.itemList" style={sx("padding:34px 16px;border-top:1px solid var(--color-divider)")}><h4 data-cc-element="menu.h4.051" style={sx("margin:0;font-size:17px")}>{v.noResultsTitle}</h4><p data-cc-element="menu.p.052" style={sx("margin:7px 0 0;font-size:12.5px;color:var(--color-neutral-700)")}>{T['menu.noResultsBody']}</p></div>
    </>) : null}
    
    <div data-cc-element="menu.div.053" data-cc-section="home.itemList" style={sx("height:22px")}></div>
    </div>
    </>) : null}
    
    {v.isItem ? (<>
    <div data-cc-element="item.div.001" data-cc-section="item.page" data-screen-label="Item" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    
    <div data-cc-element="item.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:2px solid #201e1d;background:#fff;position:sticky;top:0;z-index:5")}>
    <button data-cc-element="item.button.003" onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex;flex:none")}><svg data-cc-element="item.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="item.span.005" style={sx("flex:1;min-width:0")}><span data-cc-element="item.span.006" style={sx("display:block;font:800 13px/1.35 var(--font-heading);overflow:hidden;text-overflow:ellipsis;white-space:nowrap")}>{v.itemName}</span><span data-cc-element="item.span.007" style={sx("display:block;font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:2px")}>{v.itemBase} {T['item.basePriceSuffix']}</span></span>
    <span data-cc-element="item.span.008" style={sx("position:relative;flex:none;width:40px;height:40px;overflow:hidden")}><ImageArea slot={v.itemImage} /></span>
    </div>
    
    <div data-cc-element="item.div.009" style={sx("height:196px;position:relative;border-bottom:2px solid #201e1d;overflow:hidden")}><ImageArea slot={v.itemImage} /></div>
    
    <div data-cc-element="item.div.010" style={sx("background:#fff;padding:16px;border-bottom:2px solid #201e1d")}>
    <h3 data-cc-element="item.h3.011" style={sx("margin:0;font-size:22px;line-height:1.3")}>{v.itemName}</h3>
    <p data-cc-element="item.p.012" style={sx("margin:8px 0 0;font-size:12px;color:var(--color-neutral-700);line-height:1.8")}>{v.itemDesc}</p>
    <div data-cc-element="item.div.013" style={sx("font:800 19px var(--font-heading);margin-top:11px")}>{v.itemBase} <span data-cc-element="item.span.014" style={sx("font-size:11px")}>{T['common.currency']}</span></div>
    </div>
    
    <div data-cc-element="item.div.015" data-cc-section="item.modifiers" style={sx("padding:15px 16px 3px")}><h6 data-cc-element="item.h6.016" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['item.choicesHeading']}</h6></div>
    
    {(v.groups || []).map((g, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="item.div.017" data-cc-section="item.modifiers" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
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
    
    <div data-cc-element="item.div.045" data-cc-section="item.notes" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;padding:14px 16px 16px")}>
    <h5 data-cc-element="item.h5.046" style={sx("margin:0;font-size:15px")}>{v.itemNotesTitle}</h5>
    <p data-cc-element="item.p.047" style={sx("margin:5px 0 11px;font-size:11.5px;color:var(--color-neutral-600);line-height:1.7")}>{v.itemNotesHint}</p>
    <textarea data-cc-element="item.textarea.048" value={v.notes} onChange={v.onNotes} placeholder={T['item.notesPlaceholder']} rows={3} maxLength={v.itemNoteMax} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:11px;font-size:12.5px;line-height:1.6;resize:none")}></textarea>
    <div data-cc-element="item.div.049" style={sx("font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:6px")}>{v.notesCount}</div>
    </div>
    
    <div data-cc-element="item.div.050" style={sx("height:14px")}></div>
    
    <div data-cc-element="item.div.051" data-cc-section="item.actionBar" className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;display:flex;align-items:stretch;gap:10px;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <div data-cc-element="item.div.052" style={sx("flex:none;display:flex;align-items:center;border:2px solid #201e1d;background:#fff")}>
    <button data-cc-element="item.button.053" onClick={v.qtyDown} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg data-cc-element="item.svg.054" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${v.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg data-cc-element="item.svg.055" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${v.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="item.span.056" style={sx("font:800 15px var(--font-heading);width:28px;text-align:center")}>{v.qty}</span>
    <button data-cc-element="item.button.057" onClick={v.qtyUp} style={sx("width:40px;height:44px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg data-cc-element="item.svg.058" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </div>
    <button data-cc-element="item.button.059" onClick={v.addToCart} style={sx(`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:9px;border:0;cursor:pointer;font-family:var(--font-heading);font-size:13px;font-weight:800;padding:12px 14px;background:${v.addBg};color:${v.addFg}`)}><span data-cc-element="item.span.060">{v.addLabel}</span><span data-cc-element="item.span.061" style={sx(`opacity:${v.addPriceOp}`)}>· {v.itemTotal} {T['common.currency']}</span></button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isCats ? (<>
    <div data-cc-element="categories.div.001" data-cc-section="categories.page" data-screen-label="Categories" style={sx("flex:1")}>
    <div data-cc-element="categories.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button data-cc-element="categories.button.003" onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="categories.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="categories.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['categories.title']}</span>
    <span data-cc-element="categories.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="categories.div.007" style={sx("padding:17px 16px 13px")}>
    <h3 data-cc-element="categories.h3.008" style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['categories.heading']}</h3>
    <p data-cc-element="categories.p.009" style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['categories.body']}</p>
    </div>
    <div data-cc-element="categories.div.010" style={sx("display:grid;grid-template-columns:1fr 1fr;gap:2px;padding:0 16px 20px")}>
    {(v.catTiles || []).map((c, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="categories.button.011" onClick={c.pick} style={sx(`position:relative;display:block;padding:0;border:2px solid #201e1d;cursor:pointer;background:none;grid-column:${c.span};overflow:hidden`)}>
    <span data-cc-element="categories.span.012" style={sx(`display:block;position:relative;height:${c.h}`)}><ImageArea slot={c.image} /></span>
    <span data-cc-element="categories.span.013" style={sx(`position:absolute;inset-inline-start:0;bottom:0;max-width:100%;box-sizing:border-box;text-align:start;padding:10px 12px;font-family:var(--font-heading);font-size:13px;font-weight:800;line-height:1.35;background:${c.plateBg};color:${c.plateFg}`)}>{c.full}</span>
    </button>
    </React.Fragment>))}
    </div>
    </div>
    </>) : null}
    
    {v.isCart ? (<>
    <div data-cc-element="cart.div.001" data-screen-label="Cart" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    
    <div data-cc-element="cart.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:2px solid #201e1d;background:#fff;position:sticky;top:0;z-index:5")}>
    <button data-cc-element="cart.button.003" onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex;flex:none")}><svg data-cc-element="cart.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="cart.span.005" style={sx("flex:1;min-width:0")}><span data-cc-element="cart.span.006" style={sx("display:block;font:800 13px var(--font-heading)")}>{v.brandName}</span><span data-cc-element="cart.span.007" style={sx("display:block;font:600 10.5px var(--font-heading);color:var(--color-neutral-600);margin-top:2px")}>{v.areaName} · {v.areaMins} {T['common.minutes']}</span></span>
    <img data-cc-element="cart.img.008" src={v.brandLogo} alt="" style={sx("height:26px;width:auto;max-width:96px;object-fit:contain;flex:none")} />
    </div>
    
    {v.cartEmpty ? (<>
    <div data-cc-element="cart.div.009" style={sx("padding:48px 20px 40px;flex:1;background:#fff;border-bottom:2px solid #201e1d")}>
    <h3 data-cc-element="cart.h3.010" style={sx("margin:0;font-size:22px;line-height:1.3")}>{v.emptyCartTitle}</h3>
    <p data-cc-element="cart.p.011" style={sx("margin:9px 0 20px;font-size:12.5px;color:var(--color-neutral-700);line-height:1.7")}>{v.emptyCartBody}</p>
    <button data-cc-element="cart.button.012" onClick={v.goMenu} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px")}>{T['cart.browseMenu']}<svg data-cc-element="cart.svg.013" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div data-cc-element="cart.div.014" data-cc-orderable>
    
    <div data-cc-element="cart.div.015" data-cc-section="cart.lines" style={sx("background:#fff;border-bottom:2px solid #201e1d")}>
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
    <span data-cc-element="cart.span.031" style={sx("display:flex;align-items:center;border:2px solid #201e1d")}>
    <button data-cc-element="cart.button.032" onClick={l.dec} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:none;border:0;cursor:pointer")}><svg data-cc-element="cart.svg.033" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={sx(`opacity:${l.trashOp}`)}><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path></svg><svg data-cc-element="cart.svg.034" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="3" strokeLinecap="round" style={sx(`position:absolute;opacity:${l.minusOp}`)}><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="cart.span.035" style={sx("font:800 13px var(--font-heading);width:26px;text-align:center")}>{l.qty}</span>
    <button data-cc-element="cart.button.036" onClick={l.inc} style={sx("width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#201e1d;border:0;cursor:pointer")}><svg data-cc-element="cart.svg.037" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f3f2f2" strokeWidth="3" strokeLinecap="round"><path d="M5 12h14M12 5v14"></path></svg></button>
    </span>
    <span data-cc-element="cart.span.038" style={sx("flex:1")}></span>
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
    <div data-cc-element="cart.div.045" data-cc-section="cart.upsell" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div data-cc-element="cart.div.046" style={sx("padding:15px 16px 12px")}><span data-cc-element="cart.span.047" style={sx("display:block;font:800 17px var(--font-heading)")}>{v.upsellTitle}</span><span data-cc-element="cart.span.048" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-600);margin-top:4px")}>{v.upsellHint}</span></div>
    <div data-cc-element="cart.div.049" style={sx("display:flex;gap:2px;padding:0 16px 12px")}>
    {(v.upsellTabs || []).map((t, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="cart.button.050" onClick={t.pick} style={sx(`flex:1;min-width:0;box-sizing:border-box;cursor:pointer;padding:11px 8px;border:2px solid ${t.bc};background:${t.bg};color:${t.fg};font-family:var(--font-heading);font-size:12.5px;font-weight:${t.w}`)}>{t.label}</button>
    </React.Fragment>))}
    </div>
    <div data-cc-element="cart.div.051" className="cc-x" style={sx("display:flex;gap:2px;overflow-x:auto;padding:0 16px 16px")}>
    {(v.upsell || []).map((u, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="cart.div.052" style={sx("flex:none;width:118px;border:2px solid #201e1d;background:var(--color-bg)")}>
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
    <div data-cc-element="cart.div.060" data-cc-section="cart.promo" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d;padding:15px 16px 16px")}>
    <span data-cc-element="cart.span.061" style={sx("display:block;font:800 17px var(--font-heading)")}>{v.promoTitle}</span>
    <div data-cc-element="cart.div.062" style={sx("display:flex;gap:2px;margin-top:11px")}>
    <input data-cc-element="cart.input.063" value={v.promo} onChange={v.onPromo} placeholder={v.promoPlaceholder} style={sx("flex:1;min-width:0;box-sizing:border-box;border:2px solid var(--color-divider);background:var(--color-bg);padding:12px;font-size:12.5px")} />
    <button data-cc-element="cart.button.064" onClick={v.applyPromo} style={sx("flex:none;border:2px solid #201e1d;background:none;cursor:pointer;font:800 11.5px var(--font-heading);padding:12px 16px")}>{T['cart.applyPromo']}</button>
    </div>
    {v.promoOn ? (<>
    <div data-cc-element="cart.div.065" style={sx("margin-top:10px;font-size:11.5px;color:var(--color-accent-700);font-weight:600")}>{T['cart.promoApplied']} {v.promoCode} {T['cart.promoDiscountOf']} {v.promoPercent}%</div>
    </>) : null}
    </div>
    </>) : null}
    
    
    <div data-cc-element="cart.div.066" data-cc-section="cart.summary" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
    <div data-cc-element="cart.div.067" style={sx("padding:15px 16px 12px")}><span data-cc-element="cart.span.068" style={sx("display:block;font:800 17px var(--font-heading)")}>{T['cart.summaryTitle']}</span></div>
    <div data-cc-element="cart.div.069" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.070" style={sx("color:var(--color-neutral-700)")}>{T['cart.subtotal']}</span><span data-cc-element="cart.span.071" style={sx("font-weight:600")}>{v.cartSubtotal} {T['common.currency']}</span></div>
    <div data-cc-element="cart.div.072" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.073" style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span data-cc-element="cart.span.074" style={sx(`font-weight:600;color:${v.feeFg}`)}>{v.feeLabel}</span></div>
    {v.showFreeHint ? (<>
    <div data-cc-element="cart.div.075" style={sx("padding:11px 16px;border-top:1px solid var(--color-divider);font-size:11.5px;color:var(--color-accent-700);font-weight:600")}>{v.freeHint}</div>
    </>) : null}
    {v.promoOn ? (<>
    <div data-cc-element="cart.div.076" style={sx("display:flex;justify-content:space-between;gap:12px;padding:11px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}><span data-cc-element="cart.span.077" style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.promoCode}</span><span data-cc-element="cart.span.078" style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.discount} {T['common.currency']}</span></div>
    </>) : null}
    <div data-cc-element="cart.div.079" style={sx("display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-top:2px solid #201e1d")}><span data-cc-element="cart.span.080" style={sx("font:800 15px var(--font-heading)")}>{T['cart.orderTotal']}</span><span data-cc-element="cart.span.081" style={sx("font:800 19px var(--font-heading)")}>{v.total} <span data-cc-element="cart.span.082" style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    </div>
    
    <div data-cc-element="cart.div.083" style={sx("height:14px")}></div>
    </div>
    </>) : null}
    
    {v.cartFull ? (<>
    <div data-cc-element="cart.div.084" data-cc-section="cart.actionBar" className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;display:flex;align-items:stretch;gap:10px;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <div data-cc-element="cart.div.085" style={sx("flex:none;display:flex;flex-direction:column;justify-content:center;border:2px solid var(--color-divider);background:#fff;padding:8px 11px")}>
    <span data-cc-element="cart.span.086" style={sx("font:700 8.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['cart.paymentLabel']}</span>
    <span data-cc-element="cart.span.087" style={sx("font:800 11.5px var(--font-heading);margin-top:2px")}>{T['cart.cashShort']}</span>
    </div>
    <button data-cc-element="cart.button.088" disabled={v.busy} onClick={v.goCheckout} style={sx(`flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:9px;border:0;cursor:pointer;font-family:var(--font-heading);font-size:13px;font-weight:800;padding:12px 14px;background:${v.checkoutBg};color:${v.checkoutFg}`)}>{v.busy ? (v.lang === 'ar' ? 'جاري التحقق…' : 'Checking…') : v.checkoutLabel}<span data-cc-element="cart.span.089" style={sx(`opacity:${v.checkoutPriceOp}`)}>· {v.total} {T['common.currency']}</span></button>
    </div>
    </>) : null}
    
    </div>
    </>) : null}
    
    {v.isCheckout ? (<>
    <div data-cc-element="checkout.div.001" data-cc-orderable data-screen-label="Checkout" style={sx("flex:1")}>
    <div data-cc-element="checkout.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button data-cc-element="checkout.button.003" onClick={v.goCart} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="checkout.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="checkout.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['checkout.title']}</span>
    <span data-cc-element="checkout.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="checkout.div.007" data-cc-section="checkout.eta" style={sx("background:#201e1d;color:#f3f2f2;padding:13px 16px;display:flex;align-items:center;gap:11px")}>
    <svg data-cc-element="checkout.svg.008" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-400)" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3.5 2"></path></svg>
    <div data-cc-element="checkout.div.009" style={sx("flex:1")}><div data-cc-element="checkout.div.010" style={sx("font:800 13px var(--font-heading)")}>{v.areaName} {T['checkout.etaPrefix']} {v.areaMins} {T['common.minutes']}</div><div data-cc-element="checkout.div.011" style={sx("font-size:11px;color:var(--color-neutral-400);margin-top:3px")}>{T['checkout.areaFeeLabel']} {v.areaFee} {T['common.currency']}</div></div>
    </div>
    <div data-cc-element="checkout.div.012" data-cc-section="checkout.address" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div data-cc-element="checkout.div.013" style={sx("display:flex;align-items:center;justify-content:space-between;margin-bottom:8px")}><h6 data-cc-element="checkout.h6.014" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.addressLabel']}</h6><button data-cc-element="checkout.button.015" onClick={v.goAddress} style={sx("background:none;border:0;padding:0;cursor:pointer;font:700 11px var(--font-heading);color:var(--color-accent-700)")}>{T['common.edit']}</button></div>
    <div data-cc-element="checkout.div.016" style={sx("font-size:13px;font-weight:600;line-height:1.7")}>{v.addrStreet}<br /><span data-cc-element="checkout.span.017" style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.addrLandmark} · {v.addrPhone}</span></div>
    </div>
    <div data-cc-element="checkout.div.018" data-cc-section="checkout.time" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 data-cc-element="checkout.h6.019" style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.timeLabel']}</h6>
    <div data-cc-element="checkout.div.020" style={sx("display:grid;grid-template-columns:1fr 1fr;gap:2px")}>
    <button data-cc-element="checkout.button.021" onClick={v.pickAsap} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:${v.asapW};border:2px solid ${v.asapBc};background:${v.asapBg};color:${v.asapFg}`)}>{T['checkout.asap']}</button>
    <div data-cc-element="checkout.div.022" style={sx("display:flex;align-items:center;justify-content:center;gap:7px;font-family:var(--font-heading);font-size:12.5px;padding:12px 10px;font-weight:600;border:2px solid var(--color-divider);color:var(--color-neutral-600);opacity:.45")}>{T['checkout.scheduled']}<span data-cc-element="checkout.span.023" style={sx("font:700 9px var(--font-heading);border:2px solid var(--color-divider);padding:3px 5px")}>{T['common.comingSoon']}</span></div>
    </div>
    </div>
    <div data-cc-element="checkout.div.024" data-cc-section="checkout.payment" style={sx("padding:14px 16px;border-bottom:2px solid #201e1d")}>
    <h6 data-cc-element="checkout.h6.025" style={sx("margin:0 0 9px;font-size:11px;color:var(--color-neutral-600)")}>{T['checkout.paymentLabel']}</h6>
    <div data-cc-element="checkout.div.026" style={sx("display:flex;align-items:center;gap:11px;border:2px solid var(--color-accent);background:var(--color-accent-100);padding:13px 12px")}>
    <span data-cc-element="checkout.span.027" style={sx("width:17px;height:17px;border:2px solid var(--color-accent);border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none")}><span data-cc-element="checkout.span.028" style={sx("width:7px;height:7px;background:var(--color-accent);border-radius:50%")}></span></span>
    <span data-cc-element="checkout.span.029" style={sx("flex:1")}><span data-cc-element="checkout.span.030" style={sx("display:block;font:800 13px var(--font-heading)")}>{T['payment.cash']}</span><span data-cc-element="checkout.span.031" style={sx("display:block;font-size:11px;color:var(--color-neutral-700);margin-top:3px")}>{T['checkout.prepareCash']} {v.total} {T['checkout.forDriver']}</span></span>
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
    <span data-cc-element="checkout.span.042" style={sx("font:800 12.5px var(--font-heading);white-space:nowrap")}>{l.total}</span>
    </div>
    </React.Fragment>))}
    <div data-cc-element="checkout.div.043" data-cc-section="checkout.totals" style={sx("padding:13px 16px;border-top:2px solid #201e1d;display:flex;flex-direction:column;gap:8px;font-size:12.5px")}>
    <div data-cc-element="checkout.div.044" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.045" style={sx("color:var(--color-neutral-700)")}>{T['checkout.subtotal']}</span><span data-cc-element="checkout.span.046" style={sx("font-weight:600")}>{v.cartSubtotal} {T['common.currency']}</span></div>
    <div data-cc-element="checkout.div.047" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.048" style={sx("color:var(--color-neutral-700)")}>{T['cart.deliveryFeeFor']} {v.areaName}</span><span data-cc-element="checkout.span.049" style={sx("font-weight:600")}>{v.areaFee} {T['common.currency']}</span></div>
    {v.promoOn ? (<>
    <div data-cc-element="checkout.div.050" style={sx("display:flex;justify-content:space-between")}><span data-cc-element="checkout.span.051" style={sx("color:var(--color-accent-700)")}>{T['cart.discount']} {v.promoCode}</span><span data-cc-element="checkout.span.052" style={sx("font-weight:600;color:var(--color-accent-700)")}>−{v.discount} {T['common.currency']}</span></div>
    </>) : null}
    </div>
    <div data-cc-element="checkout.div.053" data-cc-section="checkout.totals" style={sx("display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-top:2px solid var(--color-divider)")}><span data-cc-element="checkout.span.054" style={sx("font:800 15px var(--font-heading)")}>{T['checkout.total']}</span><span data-cc-element="checkout.span.055" style={sx("font:800 19px var(--font-heading)")}>{v.total} <span data-cc-element="checkout.span.056" style={sx("font-size:11px")}>{T['common.currency']}</span></span></div>
    <div data-cc-element="checkout.div.057" style={sx("padding:0 16px 22px")}><button data-cc-element="checkout.button.058" disabled={v.busy} onClick={v.placeOrder} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:16px 14px")}>{v.busy ? (v.lang === 'ar' ? 'جاري إرسال الطلب…' : 'Placing order…') : T['checkout.placeOrder']}<svg data-cc-element="checkout.svg.059" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isConfirm ? (<>
    <div data-cc-element="confirmation.div.001" data-cc-section="confirm.page" data-screen-label="Confirmation" style={sx("flex:1")}>
    <div data-cc-element="confirmation.div.002" style={sx("background:var(--color-accent);padding:26px 18px 22px")}>
    <div data-cc-element="confirmation.div.003" style={sx("font:700 10.5px var(--font-heading);color:rgba(255,255,255,.85)")}>{T['confirm.orderNo']} {v.orderNo}</div>
    <h1 data-cc-element="confirmation.h1.004" style={sx("margin:11px 0 0;font-size:36px;line-height:1.18;color:#fff")}>{T['confirm.line1']}<br />{T['confirm.line2']}</h1>
    </div>
    <div data-cc-element="confirmation.div.005" style={sx("display:flex;border-bottom:2px solid #201e1d")}>
    <div data-cc-element="confirmation.div.006" style={sx("flex:1;padding:13px 16px;border-inline-start:2px solid var(--color-divider)")}><div data-cc-element="confirmation.div.007" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.etaLabel']}</div><div data-cc-element="confirmation.div.008" style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.areaMins} {T['common.minutes']}</div></div>
    <div data-cc-element="confirmation.div.009" style={sx("flex:1;padding:13px 16px")}><div data-cc-element="confirmation.div.010" style={sx("font:700 9.5px var(--font-heading);color:var(--color-neutral-600)")}>{T['confirm.cashLabel']}</div><div data-cc-element="confirmation.div.011" style={sx("font:800 15px var(--font-heading);margin-top:3px")}>{v.orderTotal} {T['common.currency']}</div></div>
    </div>
    <div data-cc-element="confirmation.div.012" style={sx("padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <h6 data-cc-element="confirmation.h6.013" style={sx("margin:0 0 8px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.deliverTo']}</h6>
    <div data-cc-element="confirmation.div.014" style={sx("font-size:13px;font-weight:600;line-height:1.7")}>{v.addrStreet}<br /><span data-cc-element="confirmation.span.015" style={sx("font-weight:400;color:var(--color-neutral-700);font-size:12px")}>{v.areaName} · {v.addrPhone}</span></div>
    </div>
    <div data-cc-element="confirmation.div.016" style={sx("padding:15px 16px 6px")}><h6 data-cc-element="confirmation.h6.017" style={sx("margin:0;font-size:11px;color:var(--color-neutral-600)")}>{T['confirm.itemsLabel']}</h6></div>
    {(v.orderLines || []).map((ol, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="confirmation.div.018" style={sx("padding:10px 16px;border-top:1px solid var(--color-divider);font-size:12.5px")}>{ol}</div>
    </React.Fragment>))}
    <div data-cc-element="confirmation.div.019" style={sx("padding:18px 16px 22px;display:flex;flex-direction:column;gap:2px;border-top:2px solid #201e1d")}>
    <button data-cc-element="confirmation.button.020" onClick={v.goOrders} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 12.5px var(--font-heading);background:var(--color-accent);color:#fff;padding:14px")}>{T['confirm.trackOrders']}<svg data-cc-element="confirmation.svg.021" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button>
    <button data-cc-element="confirmation.button.022" onClick={v.goMenu} style={sx("text-align:start;border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 12.5px var(--font-heading);padding:14px")}>{T['confirm.backToMenu']}</button>
    </div>
    </div>
    </>) : null}
    
    {v.isArea ? (<>
    <div data-cc-element="area.div.001" data-screen-label="Area" style={sx("flex:1;display:flex;flex-direction:column;background:var(--color-bg)")}>
    <div data-cc-element="area.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d;background:#fff")}>
    <button data-cc-element="area.button.003" onClick={v.goMenu} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="area.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="area.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['common.deliverTo']}</span>
    <span data-cc-element="area.span.006" style={sx("width:20px")}></span>
    </div>
    
    {v.hasSaved ? (<>
    <div data-cc-element="area.div.007" data-cc-section="area.saved" style={sx("background:#fff;border-bottom:2px solid #201e1d")}>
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
    
    <div data-cc-element="area.div.019" data-cc-section="area.picker" style={sx("background:#fff;margin-top:10px;border-top:2px solid #201e1d;border-bottom:2px solid #201e1d")}>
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
    
    <div data-cc-element="area.div.037" className="cc-safe-bar" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto;background:var(--color-bg);border-top:2px solid #201e1d;padding:12px 16px 14px")}>
    <button data-cc-element="area.button.038" onClick={v.goMenu} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:15px 14px")}>{T['area.confirmPrefix']} {v.areaName}<svg data-cc-element="area.svg.039" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M20 6 9 17l-5-5"></path></svg></button>
    </div>
    
    </div>
    </>) : null}
    
    {v.isAddress ? (<>
    <div data-cc-element="address.div.001" data-screen-label="Address" style={sx("flex:1")}>
    <div data-cc-element="address.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button data-cc-element="address.button.003" onClick={v.addrBack} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="address.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="address.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['address.title']}</span>
    <span data-cc-element="address.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="address.div.007" data-cc-section="address.map" style={sx("height:136px;background:repeating-linear-gradient(135deg,#dedbdb 0 7px,#eae9e9 7px 14px);display:flex;align-items:flex-end;padding:10px;border-bottom:2px solid #201e1d")}>
    <span data-cc-element="address.span.008" style={sx("font:400 9.5px ui-monospace,monospace;color:var(--color-neutral-700);background:var(--color-bg);padding:3px 6px")}>{T['address.mapPlaceholder']}</span>
    </div>
    <div data-cc-element="address.div.009" style={sx("padding:16px 16px 6px")}><h3 data-cc-element="address.h3.010" style={sx("margin:0;font-size:20px;line-height:1.3")}>{T['address.heading']}</h3><p data-cc-element="address.p.011" style={sx("margin:7px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.6")}>{T['address.body']}</p></div>
    <div data-cc-element="address.div.012" style={sx("padding:12px 16px 0")}>
    <h6 data-cc-element="address.h6.013" style={sx("margin:0 0 7px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.areaLabel']}</h6>
    <div data-cc-element="address.div.014" style={sx("border:2px solid #201e1d;background:#fff")}>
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
    </div>
    <div data-cc-element="address.div.024" data-cc-section="address.form" style={sx("padding:14px 16px 0;display:flex;flex-direction:column;gap:12px")}>
    <div data-cc-element="address.div.025"><h6 data-cc-element="address.h6.026" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.streetLabel']}</h6><input data-cc-element="address.input.027" value={v.addrStreet} onChange={v.onStreet} style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div>
    <div data-cc-element="address.div.028"><h6 data-cc-element="address.h6.029" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.landmarkLabel']}</h6><input data-cc-element="address.input.030" value={v.addrLandmark} onChange={v.onLandmark} placeholder={T['address.landmarkPlaceholder']} style={sx("width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:#fff;padding:12px;font-size:13px")} /></div>
    <div data-cc-element="address.div.031"><h6 data-cc-element="address.h6.032" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['common.phoneLabel']}</h6><div data-cc-element="address.div.033" style={sx("display:flex;gap:2px")}><span data-cc-element="address.span.034" style={sx("border:2px solid var(--color-divider);padding:12px;font-size:13px;font-weight:600")}>{T['common.dialCode']}</span><input data-cc-element="address.input.035" value={v.addrPhone} onChange={v.onPhone} style={sx("flex:1;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:12px;font-size:13px;font-weight:600")} /></div></div>
    <div data-cc-element="address.div.036"><h6 data-cc-element="address.h6.037" style={sx("margin:0 0 6px;font-size:11px;color:var(--color-neutral-600)")}>{T['address.labelLabel']}</h6><div data-cc-element="address.div.038" style={sx("display:flex;gap:2px")}>
    {(v.labels || []).map((lb, $index) => (<React.Fragment key={$index}>
    <button data-cc-element="address.button.039" onClick={lb.pick} style={sx(`cursor:pointer;font-family:var(--font-heading);font-size:11.5px;padding:11px 13px;font-weight:${lb.w};border:2px solid ${lb.bc};background:${lb.bg};color:${lb.fg}`)}>{lb.n}</button>
    </React.Fragment>))}
    </div></div>
    </div>
    <div data-cc-element="address.div.040" style={sx("padding:20px 16px 22px")}><button data-cc-element="address.button.041" disabled={v.busy} onClick={v.saveAddress} style={sx("display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);background:var(--color-accent);color:#fff;padding:15px 14px")}>{T['address.save']}<svg data-cc-element="address.svg.042" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M20 6 9 17l-5-5"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isOrders ? (<>
    <div data-cc-element="orders.div.001" data-cc-section="orders.page" data-screen-label="Orders" style={sx("flex:1")}>
    <div data-cc-element="orders.div.002" style={sx("padding:16px 16px 14px;border-bottom:2px solid #201e1d")}><h3 data-cc-element="orders.h3.003" style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['nav.orders']}</h3><p data-cc-element="orders.p.004" style={sx("margin:6px 0 0;font-size:11.5px;color:var(--color-neutral-700)")}>{v.historyCount}</p></div>
    {(v.history || []).map((o, $index) => (<React.Fragment key={$index}>
    <div data-cc-element="orders.div.005" style={sx("padding:14px 16px;border-bottom:1px solid var(--color-divider)")}>
    <div data-cc-element="orders.div.006" style={sx("display:flex;align-items:baseline;gap:10px")}>
    <span data-cc-element="orders.span.007" style={sx("flex:1;font:800 14px var(--font-heading)")}>{o.no}</span>
    <span data-cc-element="orders.span.008" style={sx("font-size:11px;color:var(--color-neutral-600)")}>{o.when}</span>
    </div>
    <div data-cc-element="orders.div.009" style={sx("font-size:11.5px;color:var(--color-neutral-700);line-height:1.7;margin-top:5px")}>{o.summary}</div>
    <div data-cc-element="orders.div.010" style={sx("display:flex;align-items:center;gap:10px;margin-top:11px")}>
    <span data-cc-element="orders.span.011" style={sx("flex:1;font:800 14px var(--font-heading)")}>{o.total} <span data-cc-element="orders.span.012" style={sx("font-size:9px")}>{T['common.currency']}</span></span>
    <button data-cc-element="orders.button.013" onClick={o.reorder} style={sx("border:2px solid #201e1d;background:none;cursor:pointer;font:800 11.5px var(--font-heading);padding:9px 14px")}>{T['orders.reorder']}</button>
    </div>
    </div>
    </React.Fragment>))}
    <div data-cc-element="orders.div.014" style={sx("height:22px")}></div>
    </div>
    </>) : null}
    
    {v.isAccount ? (<>
    <div data-cc-element="account.div.001" data-cc-section="account.page" data-screen-label="Account" style={sx("flex:1")}>
    <div data-cc-element="account.div.002" style={sx("padding:16px 16px 14px;border-bottom:2px solid #201e1d")}><h3 data-cc-element="account.h3.003" style={sx("margin:0;font-size:21px;line-height:1.3")}>{T['nav.account']}</h3><p data-cc-element="account.p.004" style={sx("margin:6px 0 0;font-size:12px;color:var(--color-neutral-700)")}>{v.addrPhone}</p></div>
    <button data-cc-element="account.button.005" onClick={v.goAddress} style={sx("display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--color-divider);padding:15px 16px;cursor:pointer")}>
    <span data-cc-element="account.span.006" style={sx("flex:1")}><span data-cc-element="account.span.007" style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['account.addresses']}</span><span data-cc-element="account.span.008" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{v.addrLabel} · {v.addrStreet}</span></span>
    <svg data-cc-element="account.svg.009" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    <button data-cc-element="account.button.010" onClick={v.goOrders} style={sx("display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:none;border:0;border-bottom:1px solid var(--color-divider);padding:15px 16px;cursor:pointer")}>
    <span data-cc-element="account.span.011" style={sx("flex:1")}><span data-cc-element="account.span.012" style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['account.orderHistory']}</span><span data-cc-element="account.span.013" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{v.historyCount}</span></span>
    <svg data-cc-element="account.svg.014" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" strokeWidth="2.4" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg>
    </button>
    <div data-cc-element="account.div.015" style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span data-cc-element="account.span.016" style={sx("flex:1")}><span data-cc-element="account.span.017" style={sx("display:block;font:800 13.5px var(--font-heading)")}>{T['checkout.paymentLabel']}</span><span data-cc-element="account.span.018" style={sx("display:block;font-size:11.5px;color:var(--color-neutral-700);margin-top:3px")}>{T['account.paymentSummary']} {v.cardTag}</span></span>
    </div>
    <div data-cc-element="account.div.019" style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span data-cc-element="account.span.020" style={sx("flex:1;font:800 13.5px var(--font-heading)")}>{T['account.notifications']}</span>
    <button data-cc-element="account.button.021" onClick={v.toggleNotif} style={sx(`width:46px;height:26px;border:2px solid #201e1d;background:${v.notifBg};cursor:pointer;padding:0;display:flex;align-items:center;justify-content:${v.notifJustify}`)}><span data-cc-element="account.span.022" style={sx(`width:18px;height:18px;background:${v.notifKnob};margin:0 2px`)}></span></button>
    </div>
    <div data-cc-element="account.div.023" style={sx("display:flex;align-items:center;gap:12px;padding:15px 16px;border-bottom:1px solid var(--color-divider)")}>
    <span data-cc-element="account.span.024" style={sx("flex:1;font:800 13.5px var(--font-heading)")}>{T['account.language']}</span>
    <button data-cc-element="account.button.025" onClick={v.toggleLanguage} style={sx("display:flex;gap:2px;border:0;background:none;padding:0;cursor:pointer")}>
    <span data-cc-element="account.span.026" style={sx(`font:800 11.5px var(--font-heading);padding:8px 12px;${v.lang === 'ar' ? 'background:#201e1d;color:var(--color-bg)' : 'border:2px solid var(--color-divider)'}`)}>{T['account.arabic']}</span>
    <span data-cc-element="account.span.027" style={sx(`font:800 11.5px var(--font-heading);padding:8px 12px;${v.lang === 'en' ? 'background:#201e1d;color:var(--color-bg)' : 'border:2px solid var(--color-divider)'}`)}>{T['language.english']}</span>
    </button>
    </div>
    
    <div data-cc-element="account.div.028" style={sx("padding:18px 16px 24px")}><button data-cc-element="account.button.029" onClick={v.goSignin} style={sx("text-align:start;width:100%;border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 12.5px var(--font-heading);color:var(--color-accent-700);padding:14px")}>{v.accountActionLabel}</button></div>
    </div>
    </>) : null}
    
    {v.isSignin ? (<>
    <div data-cc-element="sign-in.div.001" data-cc-section="auth.signin" data-screen-label="Sign in" style={sx("flex:1;display:flex;flex-direction:column")}>
    <div data-cc-element="sign-in.div.002" style={sx("display:flex;align-items:center;padding:18px 16px;background:#fff;border-bottom:2px solid #201e1d")}>
    <img data-cc-element="sign-in.img.003" src={v.brandLogo} alt={T['brand.logoAlt']} style={sx("height:52px;width:auto;max-width:170px;object-fit:contain")} />
    </div>
    <div data-cc-element="sign-in.div.004" style={sx("background:var(--color-accent);padding:26px 18px 22px")}>
    <div data-cc-element="sign-in.div.005" style={sx("font:700 10.5px var(--font-heading);color:rgba(255,255,255,.85)")}>{T['signin.kicker']}</div>
    <h1 data-cc-element="sign-in.h1.006" style={sx("margin:11px 0 0;font-size:34px;line-height:1.2;color:#fff")}>{T['signin.line1']}<br />{T['signin.line2']}</h1>
    </div>
    <div data-cc-element="sign-in.div.007" style={sx("padding:20px 16px 0")}>
    <h6 data-cc-element="sign-in.h6.008" style={sx("margin:0 0 7px;font-size:11px;color:var(--color-neutral-600)")}>{T['auth.email']}</h6>
    <input data-cc-element="sign-in.input.009" type="email" inputMode="email" autoComplete="email" dir="ltr" value={v.email} onChange={v.onEmail} placeholder="name@example.com" style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:14px;font-size:15px;font-weight:600")} />
    {v.authError ? <p data-cc-element="sign-in.p.010" role="alert" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-accent-700);font-weight:700")}>{v.authError}</p> : null}
    <p data-cc-element="sign-in.p.011" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-neutral-700);line-height:1.7")}>{T['signin.legal']}</p>
    </div>
    <div data-cc-element="sign-in.div.012" style={sx("padding:20px 16px 24px;margin-top:auto")}><button data-cc-element="sign-in.button.013" disabled={v.busy} onClick={v.sendOtp} style={sx(`display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);padding:16px 14px;background:${v.otpSendBg};color:${v.otpSendFg}`)}>{T['auth.continue']}<svg data-cc-element="sign-in.svg.014" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.isOtp ? (<>
    <div data-cc-element="password.div.001" data-cc-section="auth.password" data-screen-label="Password" style={sx("flex:1;display:flex;flex-direction:column")}>
    <div data-cc-element="password.div.002" data-cc-section="header" style={sx("display:flex;align-items:center;justify-content:space-between;padding:11px 16px;border-bottom:2px solid #201e1d")}>
    <button data-cc-element="password.button.003" onClick={v.goSignin} style={sx("background:none;border:0;padding:0;cursor:pointer;display:flex")}><svg data-cc-element="password.svg.004" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#201e1d" strokeWidth="2.4" strokeLinecap="round"><path d="m12 19 7-7-7-7"></path><path d="M5 12h14"></path></svg></button>
    <span data-cc-element="password.span.005" style={sx("font:800 12px var(--font-heading)")}>{T['auth.password']}</span>
    <span data-cc-element="password.span.006" style={sx("width:20px")}></span>
    </div>
    <div data-cc-element="password.div.007" style={sx("padding:24px 16px 0")}>
    <h3 data-cc-element="password.h3.008" style={sx("margin:0;font-size:22px;line-height:1.3")}>{T['auth.enterPassword']}</h3>
    <p data-cc-element="password.p.009" style={sx("margin:9px 0 0;font-size:12.5px;color:var(--color-neutral-700);line-height:1.7;direction:ltr;text-align:start")}>{v.email}</p>
    <input data-cc-element="password.input.010" type="password" autoComplete="current-password" dir="ltr" value={v.password} onChange={v.onPassword} style={sx("width:100%;box-sizing:border-box;border:2px solid #201e1d;background:#fff;padding:15px;font-size:16px;font-weight:600;margin-top:20px")} />
    {v.authError ? <p data-cc-element="password.p.011" role="alert" style={sx("margin:12px 0 0;font-size:11.5px;color:var(--color-accent-700);font-weight:700")}>{v.authError}</p> : null}
    </div>
    <div data-cc-element="password.div.012" style={sx("padding:20px 16px 24px;margin-top:auto")}><button data-cc-element="password.button.013" disabled={v.busy} onClick={v.verifyOtp} style={sx(`display:flex;align-items:center;justify-content:space-between;width:100%;border:0;cursor:pointer;font:800 13px var(--font-heading);padding:16px 14px;background:${v.verifyBg};color:${v.verifyFg}`)}>{v.busy ? T['auth.signingIn'] : T['auth.signIn']}<svg data-cc-element="password.svg.014" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="m15 18-6-6 6-6"></path></svg></button></div>
    </div>
    </>) : null}
    
    {v.error ? <button data-cc-element="shared.button.002" onClick={v.dismissError} role="alert" style={sx("position:fixed;z-index:20;inset-inline:12px;top:12px;max-width:406px;margin:auto;border:2px solid #201e1d;background:#fff;color:#ae1800;padding:12px 14px;text-align:start;font-weight:700;cursor:pointer")}>{v.error}</button> : null}
    <div data-cc-element="shared.div.003" className="cc-safe-nav" style={sx("position:sticky;bottom:0;z-index:6;margin-top:auto")}>
    {v.showCartBar ? (<>
    <button data-cc-element="shared.button.004" data-cc-section="cartBar" onClick={v.goCart} style={sx("display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:start;border:0;border-top:2px solid #201e1d;background:var(--color-accent);padding:12px 16px;cursor:pointer")}>
    <span data-cc-element="shared.span.005"><span data-cc-element="shared.span.006" style={sx("display:block;font:800 12.5px var(--font-heading);color:#fff")}>{v.cartCount} · {v.cartSubtotal} {T['common.currency']}</span><span data-cc-element="shared.span.007" style={sx("display:block;font-size:10.5px;color:rgba(255,255,255,.85)")}>+ {v.areaFee} {T['cartbar.feeSuffix']} {v.areaName}</span></span>
    <span data-cc-element="shared.span.008" style={sx("font:800 11.5px var(--font-heading);background:#fff;color:var(--color-accent-700);padding:9px 12px")}>{T['nav.cart']}</span>
    </button>
    </>) : null}
    {v.showNav ? (<>
    <div data-cc-element="shared.div.009" data-cc-section="bottomNav" style={sx("display:flex;border-top:2px solid #201e1d;background:var(--color-bg)")}>
    <button data-cc-element="shared.button.010" onClick={v.goMenu} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabMenuFg}`)}>
    <span data-cc-element="shared.span.011" style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabMenuBar}`)}></span>
    <svg data-cc-element="shared.svg.012" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabMenuSw} strokeLinecap="round" strokeLinejoin="round"><path d="M4 14a8 8 0 0 1 16 0"></path><path d="M2 14h20"></path><path d="M6 18h12"></path></svg>
    <span data-cc-element="shared.span.013" style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabMenuW}`)}>{T['nav.menu']}</span>
    </button>
    <button data-cc-element="shared.button.014" onClick={v.goCart} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabCartFg}`)}>
    <span data-cc-element="shared.span.015" style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabCartBar}`)}></span>
    <span data-cc-element="shared.span.016" style={sx("position:relative;display:flex")}>
    <svg data-cc-element="shared.svg.017" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabCartSw} strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
    {v.hasCart ? (<><span data-cc-element="shared.span.018" style={sx("position:absolute;top:-6px;inset-inline-end:-9px;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;background:var(--color-accent);color:#fff;font:800 10px var(--font-heading);display:flex;align-items:center;justify-content:center")}>{v.cartQty}</span></>) : null}
    </span>
    <span data-cc-element="shared.span.019" style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabCartW}`)}>{T['nav.cart']}</span>
    </button>
    <button data-cc-element="shared.button.020" onClick={v.goOrders} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid var(--color-divider);box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabOrdersFg}`)}>
    <span data-cc-element="shared.span.021" style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabOrdersBar}`)}></span>
    <svg data-cc-element="shared.svg.022" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabOrdersSw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v5l3 2"></path><circle cx="12" cy="12" r="9"></circle></svg>
    <span data-cc-element="shared.span.023" style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabOrdersW}`)}>{T['nav.orders']}</span>
    </button>
    <button data-cc-element="shared.button.024" onClick={v.goAccount} style={sx(`flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;border-inline-end:1px solid transparent;box-sizing:border-box;padding:11px 4px 12px;cursor:pointer;background:none;color:${v.tabAccountFg}`)}>
    <span data-cc-element="shared.span.025" style={sx(`position:absolute;top:0;inset-inline:0;height:3px;background:${v.tabAccountBar}`)}></span>
    <svg data-cc-element="shared.svg.026" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={v.tabAccountSw} strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
    <span data-cc-element="shared.span.027" style={sx(`font-family:var(--font-heading);font-size:10.5px;font-weight:${v.tabAccountW}`)}>{T['nav.account']}</span>
    </button>
    </div>
    </>) : null}
    </div>
    
    </div>
  );
}
