import React from 'react';
import { sx } from '../lib/sx';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';
import type { AssetRef } from '../config/schema';

/**
 * ImageArea — a configured image slot (hero, category tile, product photo).
 * With no image configured it renders the approved design's hatched placeholder and
 * the slot's recommended size, so an empty slot is obvious in review but never broken.
 * Focal point comes from the config so crops keep the food centred on narrow screens.
 */
export function ImageArea({ slot, override }: { slot: string; override?: AssetRef }) {
  const { config } = useConfig();
  const { locale } = useI18n();
  const asset = override || config.assets[slot];
  if (asset?.enabled === false) return null;
  if (asset && asset.src) {
    return (
      <picture>
        {asset.srcMobile ? <source media="(max-width: 430px)" srcSet={asset.srcMobile} /> : null}
      <img
        src={asset.src}
        alt={asset.alt ? asset.alt[locale] : ''}
        style={sx('position:absolute;inset:0;width:100%;height:100%;object-fit:' + (asset.fit || 'cover') + ';object-position:' + (asset.focal || 'center'))}
      />
      </picture>
    );
  }
  return (
    <div style={sx('position:absolute;inset:0;display:flex;align-items:flex-end;padding:10px;background:repeating-linear-gradient(135deg,#dedbdb 0 7px,#eae9e9 7px 14px)')}>
      {/* Upload guidance belongs in admin settings, never in the customer flow. */}
    </div>
  );
}
