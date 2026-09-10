import React from 'react';
import { sx } from '../lib/sx';
import type { AssetRef, L10n, Locale } from '../config/schema';
import { assetSpec } from '../config/assetSpecs';
import { COLOR_SWATCHES, FONT_OPTIONS, type Field } from './adminSchema';
import { mediaUploadAdapter } from '../api/media';

/* The admin chrome uses the same visual language as the customer site: flat surfaces,
   2px ink rules, zero radius, one red accent. */
const INK = '#201e1d';
const RULE = '2px solid #201e1d';
const HAIR = '1px solid var(--color-divider)';
const label = 'font:700 10.5px var(--font-heading);color:var(--color-neutral-600)';
const input = 'width:100%;box-sizing:border-box;border:2px solid var(--color-divider);background:#fff;padding:9px 10px;font-size:12.5px';

export function Row({ field, lang, children }: { field: Field; lang: Locale; children: React.ReactNode }) {
  return (
    <div style={sx('padding:12px 16px;border-bottom:' + HAIR)}>
      <div style={sx('display:flex;align-items:baseline;gap:8px;justify-content:space-between')}>
        <span style={sx(label)}>{field.label[lang]}</span>
        <code style={sx('font:400 9px ui-monospace,monospace;color:var(--color-neutral-500)')}>{field.path}</code>
      </div>
      <div style={sx('margin-top:7px')}>{children}</div>
      {field.help ? (
        <p style={sx('margin:6px 0 0;font-size:10.5px;line-height:1.6;color:var(--color-neutral-600)')}>{field.help[lang]}</p>
      ) : null}
    </div>
  );
}

export function TextControl({ value, onChange, mono }: { value: string; onChange: (v: string) => void; mono?: boolean }) {
  return (
    <input
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      style={sx(input + (mono ? ';font-family:ui-monospace,monospace;font-size:11.5px' : ''))}
    />
  );
}

export function TextAreaControl({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <textarea rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={sx(input + ';resize:vertical;line-height:1.6')} />;
}

/** Arabic and English side by side — the only way to keep the pair honest. */
export function L10nControl({ value, onChange, area }: { value: L10n; onChange: (v: L10n) => void; area?: boolean }) {
  const Field = area ? TextAreaControl : TextControl;
  return (
    <div style={sx('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
      <div>
        <div style={sx(label + ';margin-bottom:4px')}>العربية</div>
        <div dir="rtl"><Field value={value?.ar ?? ''} onChange={(v) => onChange({ ...value, ar: v })} /></div>
      </div>
      <div>
        <div style={sx(label + ';margin-bottom:4px')}>English</div>
        <div dir="ltr"><Field value={value?.en ?? ''} onChange={(v) => onChange({ ...value, en: v })} /></div>
      </div>
    </div>
  );
}

export function NumberControl({ value, onChange, min, max, step }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <input
      type="number" value={Number.isFinite(value) ? value : 0}
      min={min} max={max} step={step ?? 1}
      onChange={(e) => onChange(Number(e.target.value))}
      style={sx(input + ';max-width:160px')}
    />
  );
}

export function ToggleControl({ value, onChange, lang }: { value: boolean; onChange: (v: boolean) => void; lang: Locale }) {
  return (
    <button
      type="button" role="switch" aria-checked={!!value} onClick={() => onChange(!value)}
      style={sx('display:flex;align-items:center;gap:10px;background:none;border:0;padding:0;cursor:pointer')}
    >
      <span style={sx('width:46px;height:26px;border:' + RULE + ';display:flex;align-items:center;justify-content:' + (value ? 'flex-start' : 'flex-end') + ';background:' + (value ? 'var(--color-accent)' : 'transparent'))}>
        <span style={sx('width:18px;height:18px;margin:0 2px;background:' + (value ? '#fff' : INK))} />
      </span>
      <span style={sx('font:800 11.5px var(--font-heading)')}>
        {value ? (lang === 'ar' ? 'ظاهر' : 'Shown') : (lang === 'ar' ? 'مخفي' : 'Hidden')}
      </span>
    </button>
  );
}

export function ColorControl({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={sx('display:flex;align-items:center;gap:8px;flex-wrap:wrap')}>
      {COLOR_SWATCHES.map((c) => (
        <button
          key={c} type="button" onClick={() => onChange(c)} title={c}
          style={sx('width:26px;height:26px;cursor:pointer;background:' + c + ';border:' + (value === c ? RULE : HAIR))}
        />
      ))}
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ec3013'} onChange={(e) => onChange(e.target.value)}
        style={sx('width:34px;height:26px;padding:0;border:' + HAIR + ';background:#fff;cursor:pointer')} />
      <input value={value ?? ''} onChange={(e) => onChange(e.target.value)}
        style={sx('width:190px;box-sizing:border-box;border:2px solid var(--color-divider);background:#fff;padding:7px 9px;font:400 11.5px ui-monospace,monospace')} />
    </div>
  );
}

export function SelectControl({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={sx(input + ';max-width:320px')}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function FontControl({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={sx('display:flex;flex-direction:column;gap:7px')}>
      <SelectControl value={value} onChange={onChange} options={FONT_OPTIONS.map((f) => ({ value: f, label: f }))} />
      <div style={sx('font-family:' + value + ';font-size:15px;font-weight:800')}>ستي سنتر · City Center 12,500</div>
    </div>
  );
}

export function ScheduleControl({ value, onChange, lang }: { value: string | null; onChange: (v: string | null) => void; lang: Locale }) {
  const date = value ? new Date(value) : null;
  const local = date && Number.isFinite(date.getTime()) ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  return (
    <div style={sx('display:flex;align-items:center;gap:8px')}>
      <input type="datetime-local" value={local}
        onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
        style={sx(input + ';max-width:230px')} />
      <button type="button" onClick={() => onChange(null)}
        style={sx('border:2px solid var(--color-divider);background:none;cursor:pointer;font:800 10.5px var(--font-heading);padding:8px 10px')}>
        {lang === 'ar' ? 'بدون توقيت' : 'No schedule'}
      </button>
    </div>
  );
}

/**
 * Image upload. The file goes through the media adapter (src/api/media.ts): in production
 * it is POSTed to the media API and only the returned URL is written into the config —
 * image bytes are never stored in the configuration. The development adapter keeps the
 * image in the browser for preview and says so on screen. The upload rules shown here
 * come from assetSpecs.ts and are enforced on format and size before anything is sent.
 */
export function AssetControl({ slot, value, onChange, lang }: { slot: string; value: AssetRef | undefined; onChange: (v: AssetRef) => void; lang: Locale }) {
  const spec = assetSpec(slot);
  const [error, setError] = React.useState<string>('');
  const [busy, setBusy] = React.useState(false);
  const current: AssetRef = { ...(value ?? { src: '', focal: spec?.focalDefault ?? 'center', fit: spec?.crop || 'cover' }), source: 'admin' };

  async function accept(file: File, key: 'src' | 'srcMobile') {
    setError('');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (spec && !spec.formats.includes(ext === 'jpeg' ? 'jpg' : ext)) {
      setError((lang === 'ar' ? 'الصيغة غير مدعومة: ' : 'Unsupported format: ') + ext);
      return;
    }
    if (spec && file.size > spec.maxKB * 1024) {
      setError((lang === 'ar' ? 'الحجم أكبر من الحد: ' : 'Over the size budget: ') + Math.round(file.size / 1024) + 'KB');
      return;
    }
    setBusy(true);
    try {
      const uploaded = await mediaUploadAdapter.upload(file, slot);
      onChange({ ...current, [key]: uploaded.url });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={sx('display:flex;flex-direction:column;gap:9px')}>
      {spec ? (
        <div style={sx('border:' + HAIR + ';padding:9px 10px;font-size:10.5px;line-height:1.7;color:var(--color-neutral-700)')}>
          <div style={sx('font:800 11px var(--font-heading);color:' + INK)}>{spec.label[lang]}</div>
          <div>{(lang === 'ar' ? 'المقاس المقترح' : 'Recommended') + ': ' + spec.width + '×' + spec.height + ' · ' + spec.aspect}</div>
          {spec.mobile ? <div>{(lang === 'ar' ? 'نسخة الموبايل' : 'Mobile variant') + ': ' + spec.mobile.width + '×' + spec.mobile.height}</div> : null}
          <div>{(lang === 'ar' ? 'الصيغ' : 'Formats') + ': ' + spec.formats.join(', ') + ' · ' + (lang === 'ar' ? 'أقصى حجم' : 'max') + ' ' + spec.maxKB + 'KB'}</div>
          <div>{spec.notes[lang]}</div>
          <div style={sx('margin-top:5px;color:' + (mediaUploadAdapter.persistent ? 'var(--color-neutral-600)' : 'var(--color-accent-700)'))}>
            {mediaUploadAdapter.persistent
              ? (lang === 'ar' ? 'تُرفع إلى خدمة الصور ويُحفظ الرابط فقط.' : 'Uploaded to the media service; only the URL is stored.')
              : (lang === 'ar' ? 'معاينة محلية فقط — لم تُرفع إلى الخادم بعد.' : 'Local preview only — not uploaded to a server yet.')}
          </div>
        </div>
      ) : null}

      <div style={sx('display:flex;align-items:center;gap:9px;flex-wrap:wrap')}>
        <span style={sx('width:96px;height:60px;flex:none;border:' + HAIR + ';background:repeating-linear-gradient(135deg,#dedbdb 0 6px,#eae9e9 6px 12px);display:flex;align-items:center;justify-content:center;overflow:hidden')}>
          {current.src ? <img src={current.src} alt="" style={sx('width:100%;height:100%;object-fit:cover;object-position:' + (current.focal || 'center'))} /> : null}
        </span>
        <label style={sx('border:' + RULE + ';background:none;cursor:pointer;font:800 11px var(--font-heading);padding:9px 12px;opacity:' + (busy ? '0.45' : '1'))}>
          {busy ? (lang === 'ar' ? 'جارٍ الرفع…' : 'Uploading…') : (lang === 'ar' ? 'ارفع صورة' : 'Upload')}
          <input type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) void accept(f, 'src'); }} style={sx('display:none')} />
        </label>
        {spec?.mobile ? (
          <label style={sx('border:' + HAIR + ';background:none;cursor:pointer;font:800 11px var(--font-heading);padding:9px 12px;opacity:' + (busy ? '0.45' : '1'))}>
            {lang === 'ar' ? 'نسخة الموبايل' : 'Mobile variant'}
            <input type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) void accept(f, 'srcMobile'); }} style={sx('display:none')} />
          </label>
        ) : null}
        {current.src ? (
          <button type="button" onClick={() => onChange({ ...current, src: '', srcMobile: '' })}
            style={sx('border:' + HAIR + ';background:none;cursor:pointer;font:800 11px var(--font-heading);padding:9px 12px;color:var(--color-accent-700)')}>
            {lang === 'ar' ? 'حذف' : 'Remove'}
          </button>
        ) : null}
      </div>

      <div style={sx('display:flex;align-items:center;gap:8px')}>
        <span style={sx(label)}>{lang === 'ar' ? 'مركز الصورة' : 'Focal point'}</span>
        <SelectControl
          value={current.focal || 'center'}
          onChange={(v) => onChange({ ...current, focal: v })}
          options={[
            { value: 'center', label: lang === 'ar' ? 'الوسط' : 'Centre' },
            { value: '50% 25%', label: lang === 'ar' ? 'أعلى الوسط' : 'Upper centre' },
            { value: '50% 75%', label: lang === 'ar' ? 'أسفل الوسط' : 'Lower centre' },
            { value: 'top', label: lang === 'ar' ? 'الأعلى' : 'Top' },
            { value: 'bottom', label: lang === 'ar' ? 'الأسفل' : 'Bottom' },
          ]}
        />
      </div>

      <TextControl mono value={current.src} onChange={(v) => onChange({ ...current, src: v })} />
      <ToggleControl lang={lang} value={current.enabled !== false} onChange={(enabled) => onChange({ ...current, enabled })} />
      <SelectControl value={current.fit || 'cover'} onChange={(fit) => onChange({ ...current, fit: fit as 'cover' | 'contain' })}
        options={[{value:'cover',label:lang === 'ar' ? 'ملء المساحة مع القص' : 'Fill and crop'}, {value:'contain',label:lang === 'ar' ? 'إظهار الصورة كاملة' : 'Fit whole image'}]} />
      <L10nControl value={current.alt || {ar:'',en:''}} onChange={(alt) => onChange({ ...current, alt })} />
      {error ? <div style={sx('font:700 11px var(--font-heading);color:var(--color-accent-700)')}>{error}</div> : null}
    </div>
  );
}

export function AdminButton({ children, onClick, tone = 'ghost', disabled }: { children: React.ReactNode; onClick: () => void; tone?: 'primary' | 'ghost' | 'ink'; disabled?: boolean }) {
  const skin =
    tone === 'primary' ? 'background:var(--color-accent);color:#fff;border:0'
    : tone === 'ink' ? 'background:' + INK + ';color:#f3f2f2;border:0'
    : 'background:none;color:' + INK + ';border:' + RULE;
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      style={sx('cursor:pointer;font:800 11.5px var(--font-heading);padding:10px 13px;opacity:' + (disabled ? '0.45' : '1') + ';' + skin)}>
      {children}
    </button>
  );
}
