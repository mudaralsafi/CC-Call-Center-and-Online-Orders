import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sx } from '../lib/sx';
import { defaultConfig } from '../config/defaultConfig';
import { configAdapter } from '../config/configAdapter';
import type { CCConfig, Locale } from '../config/schema';
import { getPath, setPath } from './lib/path';
import { adminGroups, type AdminGroup, type Field } from './adminSchema';
import { dictionaries } from '../i18n';
import { mediaUploadAdapter } from '../api/media';
import { ElementsEditor } from './ElementsEditor';
import { loadDesignState, publishAdminConfig, saveAdminDraft, type DesignRevision } from '../api/cityCenterGateway';
import { reconcileSettings, type SettingConflict } from './lib/reconcile';
import { applyQuickSettings, type QuickSettings } from '../config/quickDesign';
import { PreviewSettingsEditor } from './QuickSettingsApp';
import {
  AdminButton, AssetControl, ColorControl, FontControl, L10nControl, NumberControl,
  Row, ScheduleControl, SelectControl, TextControl, ToggleControl,
} from './controls';

/**
 * AdminApp — the customization interface for the City Center customer website.
 *
 * It edits one structured config object (src/config/schema.ts) and nothing else. Storage
 * goes through the config adapter, so pointing this at the real admin backend is a
 * one-line change; there is no production state hiding in localStorage.
 *
 * Live preview: the customer site runs in an iframe and receives the draft over
 * postMessage on every keystroke, so what you see is the real interface, not a mock.
 */

const INK = '#201e1d';
const RULE = '2px solid #201e1d';
const HAIR = '1px solid var(--color-divider)';

type SaveState = 'clean' | 'dirty' | 'saving' | 'saved' | 'published' | 'error';
const previewSizes = { mobile: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };

export function AdminApp() {
  const [draft, setDraft] = useState<CCConfig>(defaultConfig);
  const [baseline, setBaseline] = useState<CCConfig>(defaultConfig);
  const [publishedBase, setPublishedBase] = useState<CCConfig>(defaultConfig);
  const [branches, setBranches] = useState<Awaited<ReturnType<typeof loadDesignState>>['branches']>([]);
  const [revision, setRevision] = useState<DesignRevision>({ publishedAt: null, draftUpdatedAt: null });
  const [conflictReview, setConflictReview] = useState<{ conflicts: SettingConflict[]; publishedAt: string | null } | null>(null);
  const [choices, setChoices] = useState<Record<string, 'draft' | 'published'>>({});
  const [state, setState] = useState<SaveState>('clean');
  const [groupId, setGroupId] = useState<string>('brand');
  const lang = 'ar' as Locale;
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [previewWidth, setPreviewWidth] = useState(0);
  const previewLang = 'ar';
  const [navOpen, setNavOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState('shared.span.013');
  const frame = useRef<HTMLIFrameElement | null>(null);
  const previewStage = useRef<HTMLDivElement>(null);
  const previewSize = previewSizes[device];
  const previewScale = previewWidth ? Math.min(1, previewWidth / previewSize.width) : 1;

  useEffect(() => {
    const stage = previewStage.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setPreviewWidth(entry.contentRect.width));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    loadDesignState('draft').then((result) => {
      setDraft(result.config); setBaseline(result.config); setPublishedBase(result.base); setRevision(result.revision); setLoaded(true);
      setBranches(result.branches);
    })
      .catch((cause) => setMessage(cause instanceof Error ? cause.message : String(cause)));
  }, []);

  const dirty = state === 'dirty' || state === 'error';

  // Unsaved-changes warning.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  // Push the draft into the preview iframe.
  const postPreview = useCallback((config: CCConfig) => {
    if (loaded) frame.current?.contentWindow?.postMessage({ type: 'cc:preview-config', config, selecting }, window.location.origin);
  }, [selecting, loaded]);
  useEffect(() => { postPreview(draft); }, [draft, postPreview, previewLang, device]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'cc:preview-ready') postPreview(draft);
      if (event.data?.type === 'cc:select-element' && typeof event.data.key === 'string') {
        setSelected(event.data.key); setGroupId('elements');
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [draft, postPreview]);

  const edit = useCallback((path: string, value: any) => {
    setDraft((d) => setPath(d, path, value));
    setConflictReview(null);
    setChoices({});
    setState('dirty');
  }, []);
  function editSettings(settings: QuickSettings) {
    setDraft((previous) => applyQuickSettings(previous, settings));
    setConflictReview(null);
    setChoices({});
    setState('dirty');
  }

  const group = adminGroups.find((g) => g.id === groupId) ?? adminGroups[0];

  async function saveDraft() {
    setState('saving');
    try {
      const latest = await loadDesignState('draft');
      if (revision.draftUpdatedAt !== latest.revision.draftUpdatedAt) throw new Error('تغيّرت المسودة في نافذة أخرى. افتح أحدث مسودة قبل الحفظ.');
      setRevision(await saveAdminDraft(draft, latest.revision)); setBaseline(draft); setState('saved'); setMessage('');
    }
    catch (cause) { setState('error'); setMessage(cause instanceof Error ? cause.message : String(cause)); }
  }
  async function publish() {
    setState('saving');
    try {
      const latest = await loadDesignState('draft');
      if (revision.draftUpdatedAt !== latest.revision.draftUpdatedAt) throw new Error('تغيّرت المسودة في نافذة أخرى. افتح أحدث مسودة قبل النشر.');
      const useChoices = conflictReview?.publishedAt === latest.revision.publishedAt ? choices : {};
      const merged = reconcileSettings(publishedBase, draft, latest.published, useChoices);
      if (merged.conflicts.length) {
        setConflictReview({ conflicts: merged.conflicts, publishedAt: latest.revision.publishedAt });
        setChoices(useChoices);
        setState('dirty');
        return;
      }
      const result = await publishAdminConfig(merged.settings, latest.revision);
      setRevision(result); setDraft(merged.settings); setBaseline(merged.settings); setPublishedBase(merged.settings);
      setConflictReview(null); setChoices({}); setState('published'); setMessage('');
    }
    catch (cause) { setState('error'); setMessage(cause instanceof Error ? cause.message : String(cause)); }
  }
  async function resetAll() {
    if (!window.confirm(lang === 'ar' ? 'استعادة تصميم المسودة الافتراضي؟ لن يتغير الموقع قبل النشر.' : 'Reset the draft design? The customer site will not change until you publish.')) return;
    setDraft({ ...draft, brand: defaultConfig.brand, theme: defaultConfig.theme, sections: defaultConfig.sections,
      features: defaultConfig.features, copy: defaultConfig.copy, assets: defaultConfig.assets, elements: {} });
    setState('dirty');
  }
  function resetGroup(g: AdminGroup) {
    let next = draft;
    for (const f of g.fields) next = setPath(next, f.path, getPath(defaultConfig, f.path));
    if (g.list) next = { ...next, [g.list === 'copy' ? 'copy' : g.list]: (defaultConfig as any)[g.list === 'copy' ? 'copy' : g.list] };
    setDraft(next); setState('dirty');
  }

  const statusLabel: Record<SaveState, string> = {
    clean: lang === 'ar' ? 'لا تغييرات' : 'No changes',
    dirty: lang === 'ar' ? 'تغييرات غير محفوظة' : 'Unsaved changes',
    saving: lang === 'ar' ? 'جاري الحفظ' : 'Saving',
    saved: lang === 'ar' ? 'المسودة محفوظة' : 'Draft saved',
    published: lang === 'ar' ? 'تم النشر' : 'Published',
    error: lang === 'ar' ? 'فشل الحفظ' : 'Save failed',
  };

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={sx('min-height:100vh;background:var(--color-bg);color:var(--color-text);display:flex;flex-direction:column')}>
      {/* top bar */}
      <div className="cc-admin-top" style={sx('display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;background:#fff;border-bottom:' + RULE)}>
        <button className="cc-admin-menu-button" type="button" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}
          style={sx('border:2px solid #201e1d;background:#fff;padding:8px 11px;font-weight:800;cursor:pointer')}>☰</button>
        <strong style={sx('font:800 15px var(--font-heading)')}>{lang === 'ar' ? 'إعدادات موقع ستي سنتر' : 'City Center site settings'}</strong>
        <span style={sx('font:700 10px var(--font-heading);border:' + HAIR + ';padding:5px 7px;color:var(--color-neutral-700)')}>
          {configAdapter.kind === 'http' ? 'الإعدادات محفوظة على خادم ستي سنتر' : 'معاينة محلية'}
        </span>
        <span style={sx('font:700 10px var(--font-heading);border:' + HAIR + ';padding:5px 7px;color:' + (mediaUploadAdapter.persistent ? 'var(--color-neutral-700)' : 'var(--color-accent-700)'))}>
          {(lang === 'ar' ? 'الصور' : 'Images') + ': ' + (mediaUploadAdapter.persistent ? (lang === 'ar' ? 'خدمة الصور' : 'media service') : (lang === 'ar' ? 'معاينة محلية' : 'local preview'))}
        </span>
        <span style={sx('flex:1')} />
        <span style={sx('font:700 10.5px var(--font-heading);color:' + (dirty ? 'var(--color-accent-700)' : 'var(--color-neutral-600)'))}>
          {dirty ? '● ' : ''}{statusLabel[state]}
        </span>
        <a href="/admin/quick-settings" style={sx('font:800 10.5px var(--font-heading);border:' + HAIR + ';padding:8px 10px;text-decoration:none;color:' + INK)}>الإعدادات السريعة</a>
        <a href="https://city-center-call-center-staging.netlify.app/" target="_blank" rel="noreferrer"
          style={sx('font:800 10.5px var(--font-heading);border:' + HAIR + ';padding:8px 10px;text-decoration:none;color:' + INK)}>
          {lang === 'ar' ? 'القائمة والأسعار والتوصيل' : 'Menu, pricing & delivery'}
        </a>
        <AdminButton onClick={resetAll} disabled={!loaded || state === 'saving'}>{lang === 'ar' ? 'استعادة الافتراضي' : 'Reset to default'}</AdminButton>
        <AdminButton tone="ink" onClick={saveDraft} disabled={!loaded || state === 'saving'}>{lang === 'ar' ? 'حفظ المسودة' : 'Save draft'}</AdminButton>
        <AdminButton tone="primary" onClick={publish} disabled={!loaded || state === 'saving'}>{lang === 'ar' ? 'نشر' : 'Publish'}</AdminButton>
      </div>

      {message ? <button type="button" onClick={() => setMessage('')} role="alert" style={sx('border:0;border-bottom:' + RULE + ';background:#fff1ef;color:#ae1800;text-align:start;padding:11px 16px;font-weight:700;cursor:pointer')}>{message}</button> : null}
      {conflictReview ? <section aria-label="مراجعة تعارض الإعدادات" style={{ padding: 16, background: '#fff2ef' }}>
        <h2>اختر القيمة التي تريد نشرها</h2>
        {conflictReview.conflicts.map(({ path, published, draft: draftValue }) => {
          const key = JSON.stringify(path);
          return <fieldset key={key}>
            <legend>{path.join(' › ')}</legend>
            <label><input type="radio" name={key} checked={choices[key] === 'published'}
              onChange={() => setChoices({ ...choices, [key]: 'published' })} /> المنشور: {JSON.stringify(published) ?? 'محذوف'}</label>
            <label><input type="radio" name={key} checked={choices[key] === 'draft'}
              onChange={() => setChoices({ ...choices, [key]: 'draft' })} /> المسودة: {JSON.stringify(draftValue) ?? 'محذوف'}</label>
          </fieldset>;
        })}
      </section> : null}
      <div className="cc-admin-layout">
        {/* sidebar */}
        <nav className={'cc-admin-nav ' + (navOpen ? 'is-open' : '')} style={sx('border-inline-end:' + RULE + ';background:#fff;min-height:100%')}>
          {adminGroups.map((g) => (
            <button key={g.id} type="button" onClick={() => { setGroupId(g.id); setNavOpen(false); }}
              style={sx('display:block;width:100%;box-sizing:border-box;text-align:start;cursor:pointer;border:0;border-bottom:' + HAIR + ';padding:12px 14px;background:' + (groupId === g.id ? 'var(--color-accent-100)' : 'transparent'))}>
              <span style={sx('display:block;font:800 12.5px var(--font-heading);color:' + (groupId === g.id ? 'var(--color-accent-700)' : INK))}>{g.label[lang]}</span>
              <span style={sx('display:block;font-size:10.5px;color:var(--color-neutral-600);margin-top:3px')}>{g.page[lang]}</span>
            </button>
          ))}
        </nav>

        {/* editor */}
        <section className="cc-admin-editor" style={sx('min-width:0')}>
          <fieldset disabled={!loaded || state === 'saving'} style={{border:0,margin:0,padding:0,minWidth:0}}>
          <header style={sx('display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:' + RULE)}>
            <h2 style={sx('margin:0;font-size:18px')}>{group.label[lang]}</h2>
            <span style={sx('flex:1')} />
            {group.id !== 'website-settings' && !['items','categories'].includes(group.list || '') ? <AdminButton onClick={() => resetGroup(group)}>{lang === 'ar' ? 'استعادة هذا القسم' : 'Reset this section'}</AdminButton> : null}
          </header>

          {group.fields.map((f) => (
            <Row key={f.path} field={f} lang={lang}>
              <FieldControl field={f} draft={draft} lang={lang} edit={edit} />
            </Row>
          ))}
          {group.id === 'website-settings' && loaded && <PreviewSettingsEditor
            key={revision.publishedAt ?? 'initial'} config={draft} branches={branches} onEdit={editSettings} />}

          {group.list === 'sections' ? <SectionsEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'items' ? <ItemsEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'categories' ? <CategoriesEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'areas' ? <AreasEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'modifierGroups' ? <ModifiersEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'copy' ? <CopyEditor draft={draft} lang={lang} edit={edit} /> : null}
          {group.list === 'elements' ? <ElementsEditor draft={draft} lang={lang} edit={edit} selected={selected} onSelect={setSelected} /> : null}
          {group.id === 'ordering' ? <p style={{padding:16}}>{lang === 'ar' ? 'الأسعار والحد الأدنى والتوصيل ومواعيد العمل والخصومات وطرق الدفع تُدار من «القائمة والأسعار والتوصيل». هذه الصفحة للمظهر فقط.' : 'Prices, minimum order, delivery rules, opening hours, discounts and payment methods are managed in Menu, pricing & delivery. This page controls presentation only.'}</p> : null}
          </fieldset>
        </section>

        {/* live preview */}
        <aside className="cc-admin-preview">
          <div style={sx('display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px')}>
            <AdminButton onClick={()=>setSelecting(!selecting)} tone={selecting ? 'primary' : 'ghost'}>{lang === 'ar' ? (selecting ? 'إيقاف اختيار العناصر' : 'اختر عنصراً') : (selecting ? 'Stop selecting' : 'Select an element')}</AdminButton>
            <span style={sx('font:700 10.5px var(--font-heading);color:var(--color-neutral-600)')}>{lang === 'ar' ? 'معاينة مباشرة' : 'Live preview'}</span>
            <span style={sx('flex:1')} />
            {(['mobile', 'desktop'] as const).map((d) => (
              <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}
                style={sx('cursor:pointer;font:800 10.5px var(--font-heading);padding:7px 9px;border:' + (device === d ? '0' : HAIR) + ';background:' + (device === d ? INK : 'transparent') + ';color:' + (device === d ? '#f3f2f2' : INK))}>
                {d === 'mobile' ? (lang === 'ar' ? 'موبايل 390' : 'Mobile 390') : (lang === 'ar' ? 'سطح المكتب' : 'Desktop')}
              </button>
            ))}
          </div>
          <div ref={previewStage} className="cc-admin-preview-stage" style={{ height: previewSize.height * previewScale }}>
            <iframe
              ref={frame}
              key={previewLang}
              title="preview"
              src={'/?lang=' + previewLang + '&preview=design'}
              onLoad={() => postPreview(draft)}
              style={{ ...previewSize, transform: `scale(${previewScale})` }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ field control */

function FieldControl({ field, draft, lang, edit }: { field: Field; draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  const value = getPath(draft, field.path);
  switch (field.kind) {
    case 'l10n-text': return <L10nControl value={value} onChange={(v) => edit(field.path, v)} />;
    case 'l10n-textarea': return <L10nControl area value={value} onChange={(v) => edit(field.path, v)} />;
    case 'toggle': return <ToggleControl lang={lang} value={!!value} onChange={(v) => edit(field.path, v)} />;
    case 'color': return <ColorControl value={value} onChange={(v) => edit(field.path, v)} />;
    case 'font': return <FontControl value={value} onChange={(v) => edit(field.path, v)} />;
    case 'schedule': return <ScheduleControl lang={lang} value={value ?? null} onChange={(v) => edit(field.path, v)} />;
    case 'asset': return <AssetControl lang={lang} slot={field.slot!} value={value} onChange={(v) => edit(field.path, v)} />;
    case 'select': return <SelectControl value={value} onChange={(v) => edit(field.path, v)} options={(field.options ?? []).map((o) => ({ value: o.value, label: o.label[lang] }))} />;
    case 'number': case 'money': case 'order':
      return <NumberControl value={Number(value)} min={field.min} max={field.max} step={field.step} onChange={(v) => edit(field.path, v)} />;
    default: return <TextControl value={value ?? ''} onChange={(v) => edit(field.path, v)} />;
  }
}

/* --------------------------------------------------------------- list editors */

const listHead = 'display:flex;align-items:center;gap:10px;padding:11px 16px;border-bottom:' + HAIR;
const cellLabel = 'font:700 10px var(--font-heading);color:var(--color-neutral-600)';

function Disclosure({ title, meta, children, tone }: { title: string; meta?: string; children: React.ReactNode; tone?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={sx('border-bottom:' + HAIR)}>
      <button type="button" onClick={() => setOpen(!open)}
        style={sx('display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:start;background:none;border:0;padding:11px 16px;cursor:pointer')}>
        <span style={sx('flex:1;min-width:0;font:800 12.5px var(--font-heading);color:' + (tone || INK))}>{title}</span>
        {meta ? <span style={sx('font-size:10.5px;color:var(--color-neutral-600)')}>{meta}</span> : null}
        <span style={sx('font:800 12px var(--font-heading)')}>{open ? '−' : '+'}</span>
      </button>
      {open ? <div style={sx('padding:0 16px 14px;display:flex;flex-direction:column;gap:10px')}>{children}</div> : null}
    </div>
  );
}

function SectionsEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  const names: Record<string, [string,string]> = {
    header:['رأس الصفحة','Header'], 'home.poster':['البوستر الرئيسي','Home poster'], 'home.deliveryBar':['معلومات التوصيل','Delivery info'],
    'home.featured':['البانر المميز','Featured banner'], 'home.search':['البحث','Search'], 'home.categoryNav':['شريط الأقسام','Category strip'], 'home.itemList':['قائمة الأصناف','Item list'],
    'categories.page':['صفحة الأقسام','Categories page'], 'item.page':['صفحة الصنف','Product page'], 'item.modifiers':['إضافات الصنف','Product modifiers'], 'item.notes':['ملاحظات الصنف','Item notes'], 'item.actionBar':['زر إضافة للسلة','Add-to-cart bar'],
    'cart.lines':['أصناف السلة','Cart items'], 'cart.orderNote':['ملاحظة الطلب','Order note'], 'cart.upsell':['أكمل وجبتك','Upsell'], 'cart.promo':['رمز الخصم','Promo code'], 'cart.summary':['ملخص السلة','Cart summary'], 'cart.actionBar':['زر إتمام الطلب','Checkout bar'],
    'checkout.eta':['وقت الوصول','ETA'], 'checkout.address':['عنوان التوصيل','Delivery address'], 'checkout.time':['موعد التوصيل','Delivery time'], 'checkout.payment':['طريقة الدفع','Payment method'], 'checkout.lines':['أصناف الطلب','Order items'], 'checkout.totals':['إجمالي الطلب','Order totals'],
    'confirm.page':['صفحة التأكيد','Confirmation'], 'area.saved':['العناوين المحفوظة','Saved addresses'], 'area.picker':['اختيار المنطقة','Area picker'], 'address.map':['خريطة العنوان','Address map'], 'address.form':['حقول العنوان','Address form'],
    'orders.page':['صفحة الطلبات','Orders page'], 'account.page':['صفحة الحساب','Account page'], 'auth.signin':['تسجيل الدخول','Sign in'], 'auth.password':['رمز التحقق','Verification code'], bottomNav:['التنقل السفلي','Bottom navigation'],cartBar:['شريط السلة','Cart bar'],
    splash:['شاشة البداية','Splash'], orderTracking:['التتبع الموسع','Extended tracking'], hamburgerMenu:['القائمة الجانبية','Side menu'],footer:['تذييل الصفحة','Footer'],
  };
  const keys = Object.keys(defaultConfig.sections).sort((a, b) => draft.sections[a].order - draft.sections[b].order);
  return (
    <div>
      <div style={sx(listHead)}>
        <span style={sx(cellLabel + ';flex:1')}>{lang === 'ar' ? 'القسم' : 'Section'}</span>
        <span style={sx(cellLabel + ';width:70px')}>{lang === 'ar' ? 'الترتيب' : 'Order'}</span>
        <span style={sx(cellLabel + ';width:130px')}>{lang === 'ar' ? 'الظهور' : 'Visibility'}</span>
      </div>
      {keys.map((k) => {
        const s = draft.sections[k];
        const absent = s.status === 'not-in-approved-design';
        return (
          <div key={k} style={sx('display:flex;align-items:center;gap:10px;padding:9px 16px;border-bottom:' + HAIR)}>
            <span style={sx('flex:1;min-width:0')}>
              <strong style={{display:'block',fontSize:12}}>{names[k]?.[lang==='ar'?0:1] || k}</strong>
              <code style={sx('font:400 10px ui-monospace,monospace')}>{k}</code>
              {absent ? (
                <span style={sx('display:block;font-size:10px;color:var(--color-accent-700);margin-top:3px')}>
                  {lang === 'ar' ? 'غير موجود في التصميم المعتمد' : 'not in the approved design'}
                </span>
              ) : null}
            </span>
            <span style={sx('width:70px')}>
              {!absent && ['home.poster','home.featured','home.search','home.categoryNav','home.itemList','cart.lines','cart.upsell','cart.promo','cart.summary','checkout.eta','checkout.address','checkout.time','checkout.payment','checkout.lines','checkout.totals'].includes(k) ? <NumberControl value={s.order} min={1} max={99} onChange={(v) => edit('sections["' + k + '"].order', v)} /> : '—'}
            </span>
            <span style={sx('width:130px')}>
              {!absent ? <ToggleControl lang={lang} value={s.enabled} onChange={(v) => edit('sections["' + k + '"].enabled', v)} /> : '—'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ItemsEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  const [q, setQ] = useState('');
  const rows = draft.items.map((it, i) => ({ it, i }))
    .filter(({ it }) => !q || it.name.ar.includes(q) || it.name.en.toLowerCase().includes(q.toLowerCase()) || it.key.includes(q));
  return (
    <div>
      <div style={sx('padding:11px 16px;border-bottom:' + HAIR)}>
        <TextControl value={q} onChange={setQ} />
        <p style={sx('margin:7px 0 0;font-size:10.5px;color:var(--color-neutral-600);line-height:1.7')}>
          {lang === 'ar'
            ? 'ارفع صورة بطاقة الصنف هنا. الاسم والسعر والحالة والإضافات تُدار من صفحة القائمة والأسعار والتوصيل بنفس حساب الإدارة.'
            : 'Upload the product-card image here. Name, price, status and modifiers are managed in Menu, pricing & delivery with the same admin account.'}
        </p>
      </div>
      {rows.map(({ it, i }) => (
        <Disclosure key={it.key} title={it.name[lang] || it.name.ar} meta={it.price.toLocaleString('en-US') + ' · ' + it.key}>
          <AssetControl lang={lang} slot="product.card" value={draft.assets['item.' + it.key]} onChange={(v) => edit('assets["item.' + it.key + '"]', v)} />
        </Disclosure>
      ))}
    </div>
  );
}

function CategoriesEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  return (
    <div>
      <p style={sx('margin:0;padding:11px 16px;border-bottom:' + HAIR + ';font-size:10.5px;line-height:1.7;color:var(--color-neutral-700)')}>
        {lang === 'ar'
          ? 'ارفع صورة بطاقة القسم هنا. الاسم والترتيب والحالة تُدار من صفحة القائمة والأسعار والتوصيل بنفس حساب الإدارة.'
          : 'Upload the category-card image here. Name, order and status are managed in Menu, pricing & delivery with the same admin account.'}
      </p>
      {draft.categories.map((c, i) => (
        <Disclosure key={c.key} title={c.name[lang]} meta={c.key}>
          <AssetControl lang={lang} slot="category.tile" value={draft.assets['category.' + c.key]} onChange={(v) => edit('assets["category.' + c.key + '"]', v)} />
        </Disclosure>
      ))}
    </div>
  );
}

function AreasEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  return (
    <div>
      <p style={sx('margin:0;padding:11px 16px;border-bottom:' + HAIR + ';font-size:10.5px;line-height:1.7;color:var(--color-neutral-700)')}>
        {lang === 'ar'
          ? 'الأجرة والوقت هنا للعرض فقط — الخادم هو المصدر الموثوق عند إتمام الطلب.'
          : 'Fee and time here are for display. The backend remains the source of truth at checkout.'}
      </p>
      {draft.areas.map((a, i) => (
        <Disclosure key={a.key} title={a.name[lang]} meta={a.deliveryFee.toLocaleString('en-US') + ' IQD · ' + a.deliveryMinutes + ' min'}>
          <L10nControl value={a.name} onChange={(v) => edit('areas.' + i + '.name', v)} />
          <div style={sx('display:flex;align-items:center;gap:16px;flex-wrap:wrap')}>
            <label style={sx('display:flex;align-items:center;gap:7px')}>
              <span style={sx(cellLabel)}>{lang === 'ar' ? 'الأجرة' : 'Fee'}</span>
              <NumberControl value={a.deliveryFee} min={0} step={250} onChange={(v) => edit('areas.' + i + '.deliveryFee', v)} />
            </label>
            <label style={sx('display:flex;align-items:center;gap:7px')}>
              <span style={sx(cellLabel)}>{lang === 'ar' ? 'الدقائق' : 'Minutes'}</span>
              <NumberControl value={a.deliveryMinutes} min={5} max={180} step={5} onChange={(v) => edit('areas.' + i + '.deliveryMinutes', v)} />
            </label>
            <label style={sx('display:flex;align-items:center;gap:7px')}>
              <span style={sx(cellLabel)}>{lang === 'ar' ? 'الترتيب' : 'Order'}</span>
              <NumberControl value={a.order} min={1} onChange={(v) => edit('areas.' + i + '.order', v)} />
            </label>
            <ToggleControl lang={lang} value={a.enabled} onChange={(v) => edit('areas.' + i + '.enabled', v)} />
          </div>
        </Disclosure>
      ))}
    </div>
  );
}

function ModifiersEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  return (
    <div>
      {draft.modifierGroups.map((g, i) => (
        <Disclosure key={g.key} title={g.name[lang]} meta={g.type + (g.max ? ' · max ' + g.max : '') + (g.required ? ' · required' : '')}>
          <L10nControl value={g.name} onChange={(v) => edit('modifierGroups.' + i + '.name', v)} />
          <div style={sx('display:flex;align-items:center;gap:16px;flex-wrap:wrap')}>
            <ToggleControl lang={lang} value={g.enabled} onChange={(v) => edit('modifierGroups.' + i + '.enabled', v)} />
            {g.max != null ? (
              <label style={sx('display:flex;align-items:center;gap:7px')}>
                <span style={sx(cellLabel)}>{lang === 'ar' ? 'العدد' : 'Pick count'}</span>
                <NumberControl value={g.max} min={1} max={12} onChange={(v) => edit('modifierGroups.' + i + '.max', v)} />
              </label>
            ) : null}
          </div>
          {g.options.map((o, j) => (
            <div key={o.key} style={sx('display:flex;align-items:center;gap:10px;border-top:' + HAIR + ';padding-top:9px;flex-wrap:wrap')}>
              <span style={sx('flex:1;min-width:180px')}>
                <L10nControl value={o.name} onChange={(v) => edit('modifierGroups.' + i + '.options.' + j + '.name', v)} />
              </span>
              <label style={sx('display:flex;align-items:center;gap:7px')}>
                <span style={sx(cellLabel)}>{lang === 'ar' ? 'السعر' : 'Price'}</span>
                <NumberControl value={o.price} min={0} step={250} onChange={(v) => edit('modifierGroups.' + i + '.options.' + j + '.price', v)} />
              </label>
              <ToggleControl lang={lang} value={o.enabled} onChange={(v) => edit('modifierGroups.' + i + '.options.' + j + '.enabled', v)} />
            </div>
          ))}
        </Disclosure>
      ))}
    </div>
  );
}

/** Every interface string, by stable key, in both languages. Empty = use the bundled default. */
function CopyEditor({ draft, lang, edit }: { draft: CCConfig; lang: Locale; edit: (p: string, v: any) => void }) {
  const [q, setQ] = useState('');
  const keys = useMemo(() => Object.keys(dictionaries.ar).sort(), []);
  const rows = keys.filter((k) => !q || k.includes(q) || dictionaries.ar[k].includes(q) || dictionaries.en[k].toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div style={sx('padding:11px 16px;border-bottom:' + HAIR)}>
        <TextControl value={q} onChange={setQ} />
        <p style={sx('margin:7px 0 0;font-size:10.5px;color:var(--color-neutral-600);line-height:1.7')}>
          {lang === 'ar'
            ? 'اترك الحقل فارغاً لاستخدام النص الافتراضي. المفاتيح ثابتة ولا تتغير مع تغيير النص.'
            : 'Leave a field empty to fall back to the bundled default. Keys are stable and never derived from the text.'}
        </p>
      </div>
      {rows.map((k) => (
        <div key={k} style={sx('padding:10px 16px;border-bottom:' + HAIR)}>
          <code style={sx('font:400 10px ui-monospace,monospace;color:var(--color-neutral-600)')}>{k}</code>
          <div style={sx('display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px')}>
            <div dir="rtl">
              <TextControl value={draft.copy.ar[k] ?? ''} onChange={(v) => edit('copy.ar["' + k + '"]', v)} />
              <div style={sx('font-size:10px;color:var(--color-neutral-500);margin-top:3px')}>{dictionaries.ar[k]}</div>
            </div>
            <div dir="ltr">
              <TextControl value={draft.copy.en[k] ?? ''} onChange={(v) => edit('copy.en["' + k + '"]', v)} />
              <div style={sx('font-size:10px;color:var(--color-neutral-500);margin-top:3px')}>{dictionaries.en[k]}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AdminApp;
