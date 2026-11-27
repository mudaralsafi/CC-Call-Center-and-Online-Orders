import React, { useEffect, useRef, useState } from 'react';
import { ImageArea } from '../components/ImageArea';
import type { CategoryStripVM, MenuItemVM, ViewModel } from '../app/types';
import { sx } from '../lib/sx';

function PromoRail({ children, label }: { children: React.ReactNode; label: string }) {
  const [active, setActive] = useState(0);
  const index = useRef(0);
  const pauseUntil = useRef(0);
  const rail = useRef<HTMLDivElement>(null);
  const slides = React.Children.toArray(children);
  const pause = () => { pauseUntil.current = Date.now() + 7000; };
  useEffect(() => {
    if (slides.length < 2) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const timer = window.setInterval(() => {
      const element = rail.current;
      if (!element || reducedMotion.matches || document.hidden || Date.now() < pauseUntil.current) return;
      const first = element.firstElementChild;
      if (!first || element.contains(document.activeElement)) return;
      const direction = getComputedStyle(element).direction === 'rtl' ? -1 : 1;
      element.scrollTo({ left: direction * ((index.current + 1) % slides.length) * (first.clientWidth + 10), behavior: 'smooth' });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [slides.length]);
  return (
    <>
      <div
        className={`cc-promo-rail cc-x${slides.length > 1 ? ' has-more' : ''}`}
        role="region"
        aria-label={label}
        ref={rail}
        onPointerDown={pause}
        onWheel={pause}
        onScroll={(event) => {
          const element = event.currentTarget;
          const first = element.firstElementChild;
          if (!first) return;
          const offset = Math.abs(element.scrollLeft);
          const atEnd = offset > 0 && offset >= element.scrollWidth - element.clientWidth - 1;
          index.current = atEnd ? slides.length - 1 : Math.min(slides.length - 1, Math.round(offset / (first.clientWidth + 10)));
          setActive(index.current);
        }}
      >
        {children}
      </div>
      {slides.length > 1 && <div className="cc-promo-dots" aria-hidden="true">
        {slides.map((slide, index) => <span key={React.isValidElement(slide) ? slide.key : index} className={index === active ? 'is-active' : ''} />)}
      </div>}
    </>
  );
}

function CatalogFrame({ children, onCategory, topLabel }: { children: React.ReactNode; onCategory: ViewModel['onVisibleCategory']; topLabel: string }) {
  const root = useRef<HTMLDivElement>(null);
  const callback = useRef(onCategory);
  const [showTop, setShowTop] = useState(false);
  callback.current = onCategory;

  useEffect(() => {
    const frame = root.current;
    const header = frame?.querySelector<HTMLElement>('.cc-catalog-sticky');
    if (!frame || !header) return;
    let raf = 0;
    const measure = () => frame.style.setProperty('--cc-catalog-header', `${header.offsetHeight}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    measure();
    const track = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setShowTop(window.scrollY > 500);
        const headerBottom = header.getBoundingClientRect().bottom;
        const sections = Array.from(frame.querySelectorAll<HTMLElement>('[data-category-id]'));
        const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
        const active = atEnd ? sections[sections.length - 1] : sections.reverse().find((section) => section.getBoundingClientRect().top <= headerBottom + 10);
        if (active?.dataset.categoryId) callback.current(active.dataset.categoryId);
      });
    };
    window.addEventListener('scroll', track, { passive: true });
    track();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', track);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div className="cc-full-catalog" ref={root}>
    {children}
    {showTop && <button className="cc-catalog-top" type="button" onClick={() => window.scrollTo({
      top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })} aria-label={topLabel}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </button>}
  </div>;
}

function brandLogo(v: ViewModel) {
  return <img data-cc-element="menu.img.003" src={v.brandLogo} alt={v.t['brand.logoAlt']} className="cc-store-logo" />;
}

function Description({ children, expandable, more, less }: {
  children: React.ReactNode; expandable: boolean; more: string; less: string;
}) {
  const [expanded, setExpanded] = useState(false);
  return <>
    <span className={`cc-product-description${expanded ? ' is-expanded' : ''}`}>{children}</span>
    {expandable && <button type="button" className="cc-description-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? less : more}
    </button>}
  </>;
}

function productCard(v: ViewModel, item: MenuItemVM, horizontal: boolean) {
  const T = v.t;
  const currency = T['common.currency'];
  const price = horizontal && item.prices.length ? item.prices[0].price : item.price;
  return <article key={item.key} data-cc-section="home.itemList" className="cc-store-product cc-product-card">
      <span data-cc-element="menu.span.042" className="cc-product-copy">
        {item.tag && <span data-cc-element="menu.span.048" className="cc-product-tag">{item.tag}</span>}
        <button data-cc-element="menu.button.041" type="button" onClick={item.open} className="cc-product-open">
          <span data-cc-element="menu.span.043" className="cc-product-name">{item.n}</span>
        </button>
        {!horizontal && item.d && <Description expandable={item.d.length > 60} more={T['menu.descriptionMore']} less={T['menu.descriptionLess']}>
          <span data-cc-element="menu.span.044">{item.d}</span>
        </Description>}
        <span data-cc-element="menu.span.045" className="cc-product-amount">
          {!horizontal && item.prices.length ? item.prices.map((size) => (
            <span key={size.label} className="cc-product-price"><small>{size.label}</small> {size.price} {currency}</span>
          )) : <span data-cc-element="menu.span.046" className="cc-product-price">
            {horizontal && item.prices.length ? T['menu.priceFrom'] + ' ' : ''}{price} <span data-cc-element="menu.span.047">{currency}</span>
          </span>}
        </span>
      </span>
      <span data-cc-element="menu.span.049" className="cc-product-art">
        <button type="button" className="cc-product-photo" onClick={item.open} aria-label={T['menu.productDetails'] + ' ' + item.n}>
          <ImageArea slot={item.image} fallback={item.icon} lazy />
        </button>
        <button type="button" className="cc-product-plus" onClick={item.add} data-in-cart={item.cartQuantity > 0}
          aria-label={T['menu.addProduct'] + ' ' + item.n}>
          <span className="cc-product-plus-icon" aria-hidden="true">{item.cartQuantity > 0 ? <bdi>×{item.cartQuantity}</bdi> : '+'}</span>
        </button>
      </span>
  </article>;
}

function productSection(v: ViewModel, title: string, list: MenuItemVM[], horizontal: boolean, subtitle?: string) {
  return <>
    <header className="cc-store-section-heading">
      <h2 data-cc-element="menu.h3.040" data-cc-section="home.itemList">{title}</h2>
      {subtitle && (horizontal ? <p>{subtitle}</p> : <small>{subtitle}</small>)}
    </header>
    <div className={horizontal ? 'cc-product-strip cc-x' : 'cc-product-list'}>
      {list.map((item) => productCard(v, item, horizontal))}
    </div>
  </>;
}

function categoryChip(v: ViewModel, category: CategoryStripVM) {
  return <button key={category.key} data-cc-element="menu.button.037" type="button" onClick={category.pick}
    aria-label={category.full} aria-current={!v.isLanding && category.key === v.activeMenuCategory ? 'true' : undefined}
    className={v.isLanding ? 'cc-home-category' : 'cc-category-chip'}>
    <span className="cc-category-art">
      {v.isLanding ? <ImageArea slot={category.image} fallback={category.icon} lazy />
        : <img src={category.icon} alt="" decoding="async" />}
    </span>
    <span className={v.isLanding ? 'cc-home-category-label' : undefined}>{v.isLanding ? category.full : category.short}
      {v.isLanding && <span className="cc-home-category-arrow" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><path d="m15 18-6-6 6-6" /></svg>
      </span>}
    </span>
  </button>;
}

function categoryList(v: ViewModel) {
  return <section data-cc-element="menu.div.035" data-cc-section="home.categoryNav" className={v.isLanding ? 'cc-home-categories' : 'cc-catalog-categories'}>
    {v.isLanding && <header className="cc-store-section-heading">
      <h2>{v.t['home.chooseCategory']}</h2>
      <p>{v.t['home.categoriesHint']}</p>
    </header>}
    <div data-cc-element="menu.div.036" className={v.isLanding ? 'cc-home-category-grid' : 'cc-category-strip cc-x'} role="group" aria-label={v.t['categories.title']}>
      {v.cats.map((category) => categoryChip(v, category))}
    </div>
    {v.isLanding && <button data-cc-element="menu.button.038" type="button" onClick={v.goCats} className="cc-link-pill">
      <svg data-cc-element="menu.svg.039" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
      {v.t['menu.allCategories']}
    </button>}
  </section>;
}

function deliveryPill(v: ViewModel) {
  const T = v.t;
  return <div data-cc-element="menu.div.012" data-cc-section="home.deliveryBar" className="cc-delivery-pill">
    <button data-cc-element="menu.button.013" type="button" onClick={v.goArea} aria-describedby="cc-delivery-fee">
      <svg data-cc-element="menu.svg.014" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></svg>
      <span data-cc-element="menu.span.015" className="cc-delivery-copy">
        <span data-cc-element="menu.div.019">
          <span data-cc-element="menu.span.016">{T['home.deliverTo']}</span>
          {v.areaMins > 0 && <span data-cc-element="menu.div.020"> · <span data-cc-element="menu.span.022">{v.areaMins}</span> <span data-cc-element="menu.span.021">{T['common.minutes']}</span></span>}
        </span>
        <strong data-cc-element="menu.span.017">{v.hasDeliveryAddress ? v.areaName : T['common.deliverTo']}</strong>
      </span>
      <span data-cc-element="menu.span.018" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg></span>
    </button>
    <span data-cc-element="menu.div.023" id="cc-delivery-fee" className="cc-visually-hidden">
      <span data-cc-element="menu.span.024">{T['home.feeLabel']}</span> <span data-cc-element="menu.span.025">{v.areaFee} {T['common.currency']}</span>
    </span>
  </div>;
}

function storeHeader(v: ViewModel) {
  const T = v.t;
  return <header data-cc-element="menu.div.002" data-cc-section="header" className={v.isLanding ? 'cc-store-header cc-home-header' : 'cc-store-header cc-catalog-header'}>
    {!v.isLanding && <h1>{T['nav.menu']}</h1>}
    {brandLogo(v)}
    {v.isLanding && deliveryPill(v)}
    {v.isLanding && <div data-cc-element="menu.div.004">
      <button data-cc-element="menu.button.006" type="button" onClick={v.goCart} aria-label={T['nav.cart']} className="cc-header-cart">
        <span data-cc-element="menu.span.007"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18m-5 4a4 4 0 0 1-8 0" /></svg></span>
        {v.hasCart && <span data-cc-element="menu.span.008" className="cc-header-cart-count">{v.cartQty}</span>}
      </button>
    </div>}
  </header>;
}

function home(v: ViewModel) {
  const T = v.t;
  return <>
    {storeHeader(v)}
    <DeliveryNotice v={v} />
    {(v.showHero || v.showPoster) && <section className="cc-store-promos">
      <header className="cc-store-section-heading">
        <h2>{T['home.offers']}</h2>
        {v.showHero && v.showPoster && <small>{T['home.swipeOffers']}</small>}
      </header>
      <PromoRail label={T['home.offers']}>
        {v.showHero && <div key="featured" data-cc-element="menu.div.026" data-cc-section="home.featured" className="cc-promo-feature">
          <button data-cc-element="menu.button.027" className="cc-feature-button" type="button" onClick={v.openFeature}>
          <span className="cc-feature-copy">
            <span data-cc-element="menu.span.028" className="cc-promo-kicker">{v.featuredKicker}</span>
            <strong data-cc-element="menu.span.029">{v.featureName}</strong>
            {v.featureDescription && <span className="cc-feature-desc">{v.featureDescription}</span>}
            <span className="cc-offer-actions"><b>{v.featurePrice} {T['common.currency']}</b><span aria-hidden="true">+</span></span>
          </span>
          <span className="cc-feature-photo"><ImageArea slot="home.hero" fallbackSlot={v.featureImage} fallback={v.featureIcon} /></span>
          </button>
        </div>}
        {v.showPoster && <div key="poster" data-cc-element="menu.div.009" data-cc-section="home.poster" className="cc-promo-brand">
          <span data-cc-element="menu.div.010" className="cc-promo-kicker">{v.posterKicker}</span>
          <h2 data-cc-element="menu.h1.011">{v.posterLine1}<small>{v.posterLine2}</small></h2>
          <button className="cc-promo-link" type="button" onClick={v.goMenu}>{T['home.browseMenu']}</button>
        </div>}
      </PromoRail>
    </section>}
    {v.homePicks.length > 0 && <section data-cc-section="home.itemList" className="cc-home-products">{productSection(v, T['home.picks'], v.homePicks, true)}</section>}
    {categoryList(v)}
    {v.homeFamilies.length > 0 && <section data-cc-section="home.itemList" className="cc-home-products cc-home-family">{productSection(v, T['home.family'], v.homeFamilies, true, T['home.familyHint'])}</section>}
    {v.homeNew.length > 0 && <section data-cc-section="home.itemList" className="cc-home-products">{productSection(v, T['home.newMenu'], v.homeNew, true)}</section>}
  </>;
}

function catalog(v: ViewModel) {
  const T = v.t;
  return <CatalogFrame onCategory={v.onVisibleCategory} topLabel={T['nav.toTop']}>
    <div className="cc-catalog-sticky">
      {storeHeader(v)}
      <DeliveryNotice v={v} showEstimate />
      {/* DESIGN-QUESTION: Config lists search. Approved screens 08–10 omit the control. */}
      {categoryList(v)}
    </div>
    {v.menuSections.map((section) => <section key={section.key} className="cc-catalog-section" id={`cc-category-${section.key}`} data-category-id={section.key} data-cc-section="home.itemList">
        {productSection(v, section.name, section.items, false, section.count)}
    </section>)}
    {v.noResultsVisible && <div data-cc-element="menu.div.050" data-cc-section="home.itemList" className="cc-empty-results">
      <h3 data-cc-element="menu.h4.051">{v.noResultsTitle}</h3>
      <p data-cc-element="menu.p.052">{T['menu.noResultsBody']}</p>
    </div>}
    <footer className="cc-catalog-footer">{T['menu.currencyFooter']}</footer>
  </CatalogFrame>;
}

export function DeliveryNotice({ v, showEstimate }: { v: ViewModel; showEstimate?: boolean }) {
  const estimate = showEstimate && v.areaMins > 0
    ? `${v.areaName} ${v.t['checkout.etaPrefix']} ${v.areaMins} ${v.t['common.minutes']}`
    : '';
  const message = v.deliveryNotice || estimate;
  return <div className="cc-delivery-notice" data-visible={Boolean(message)} data-testid="delivery-notice">
    <span role="status">{message}</span>
    {v.canRetryDelivery && <div>
      <button type="button" onClick={v.retryDelivery}>{v.t['delivery.retry']}</button>
      <button type="button" onClick={v.goArea}>{v.t['delivery.changeAddress']}</button>
    </div>}
  </div>;
}

export function Storefront(v: ViewModel) {
  return <main data-cc-element="menu.div.001" data-screen-label={v.isLanding ? 'Home' : 'Menu'} className="cc-storefront">
    {v.isLanding ? home(v) : catalog(v)}
    <div data-cc-element="menu.div.053" data-cc-section="home.itemList" style={sx('height:22px')} />
  </main>;
}
