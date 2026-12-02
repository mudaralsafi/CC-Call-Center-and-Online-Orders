import { useEffect, useRef, useState } from 'react';
import { loadDesignState, publishAdminConfig, uploadAdminAsset } from '../api/cityCenterGateway';
import { defaultConfig } from '../config/defaultConfig';
import { applyQuickSettings, quickSettings, validateQuickField, type QuickSettings } from '../config/quickDesign';
import { reconcileSettings } from './lib/reconcile';
import { mountQuickSettings } from './quick-settings-view.js';
import type { CCConfig } from '../config/schema';

type BranchReference = { id?: string; branch_id?: string; name_ar?: string; name_en?: string; name?: string; support_phone?: string };

function catalogReference(config: CCConfig, branches: BranchReference[]) {
  return {
    categories: config.categories.map((category) => ({
      n: category.name.ar, img: config.assets[category.image ?? '']?.src,
    })),
    items: config.items.map((item) => ({
      n: item.name.ar, p: item.price, c: config.categories.findIndex((category) => category.key === item.category),
    })),
    branches: branches.map((branch) => ({ n: branch.name_ar || branch.name || branch.name_en || '', phone: branch.support_phone || '' })),
    areas: config.areas.map((area) => ({
      n: area.name.ar, fee: area.deliveryFee, mins: area.deliveryMinutes,
      b: area.primaryBranchId ? branches.findIndex((branch) => String(branch.branch_id ?? branch.id) === area.primaryBranchId) : -1,
    })),
  };
}

async function uploadQuickImage(file: File, path: string) {
  return (await uploadAdminAsset(file, path === 'brand.logo' ? 'brand.logo' : 'quick.' + path)).url;
}

export function QuickSettingsApp() {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let cancelled = false;
    let unmount: (() => void) | undefined;
    const root = node.shadowRoot ?? node.attachShadow({ mode: 'open' });
    loadDesignState('published').then((state) => {
      if (cancelled) return;
      const { config, branches } = state;
      let lastSaved = quickSettings(config);
      const reference = catalogReference(config, branches);
      unmount = mountQuickSettings(root, {
        settings: { ...lastSaved, ...reference },
        validateField: validateQuickField,
        reset: () => ({ ...quickSettings(defaultConfig), ...reference }),
        upload: uploadQuickImage,
        publish: async (edited: QuickSettings) => {
          const latest = await loadDesignState('published');
          const merged = reconcileSettings(lastSaved, edited, quickSettings(latest.config));
          if (merged.conflicts.length) throw new Error('تغيّر هذا الإعداد في نافذة أخرى. راجع آخر نسخة قبل الحفظ.');
          const config = applyQuickSettings(latest.config, merged.settings);
          await publishAdminConfig(config, latest.revision, true);
          lastSaved = edited;
        },
      });
    }).catch(() => { if (!cancelled) setError('تعذّر تحميل إعدادات الموقع. حدّث الصفحة للمحاولة مرة أخرى.'); });
    return () => { cancelled = true; unmount?.(); };
  }, []);

  return <>
    <link rel="stylesheet" href="/fonts/quick-settings/fonts.css" />
    {error && <p dir="rtl" role="alert">{error}</p>}
    <div ref={host} dir="rtl" />
  </>;
}

export function PreviewSettingsEditor({ config, branches, onEdit }: {
  config: CCConfig; branches: BranchReference[]; onEdit: (settings: QuickSettings) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const inputs = useRef({ config, branches, onEdit });
  inputs.current = { config, branches, onEdit };

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const initial = inputs.current;
    const root = node.shadowRoot ?? node.attachShadow({ mode: 'open' });
    const reference = catalogReference(initial.config, initial.branches);
    return mountQuickSettings(root, {
      mode: 'draft',
      settings: { ...quickSettings(initial.config), ...reference },
      validateField: validateQuickField,
      reset: () => ({ ...quickSettings(defaultConfig), ...reference }),
      upload: uploadQuickImage,
      publish: async (settings) => { inputs.current.onEdit(settings); },
    });
  }, []);

  return <>
    <link rel="stylesheet" href="/fonts/quick-settings/fonts.css" />
    <div ref={host} dir="rtl" />
  </>;
}
