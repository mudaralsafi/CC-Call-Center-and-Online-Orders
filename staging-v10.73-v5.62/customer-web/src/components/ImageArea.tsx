import React from 'react';
import { sx } from '../lib/sx';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';
import { assetSpec } from '../config/assetSpecs';

/**
 * ImageArea — a configured image slot (hero, category tile, product photo).
 * With no image configured it renders the approved design's hatched placeholder and
 * the slot's recommended size, so an empty slot is obvious in review but never broken.
 * Focal point comes from the config so crops keep the food centred on narrow screens.
 */
export function ImageArea({ slot }: { slot: string }) {
  const { config } = useConfig();
  const { locale } = useI18n();
  const asset = config.assets[slot];
  const spec = assetSpec(slot);
  if (asset && asset.src) {
    return (
      <img
        src={asset.src}
        srcSet={asset.srcMobile ? asset.srcMobile + ' 430w, ' + asset.src + ' 1280w' : undefined}
        alt={asset.alt ? asset.alt[locale] : ''}
        style={sx('position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + (asset.focal || 'center'))}
      />
    );
  }
  return (
    <div style={sx('position:absolute;inset:0;display:flex;align-items:flex-end;padding:10px;background:repeating-linear-gradient(135deg,#dedbdb 0 7px,#eae9e9 7px 14px)')}>
      <span style={sx('font:400 9.5px ui-monospace,monospace;color:var(--color-neutral-700);background:var(--color-bg);padding:3px 6px')}>
        {spec ? spec.label[locale] + ' · ' + spec.width + '×' + spec.height : slot}
      </span>
    </div>
  );
}
