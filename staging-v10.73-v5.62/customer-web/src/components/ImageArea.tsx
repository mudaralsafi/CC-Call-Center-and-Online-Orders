import React from 'react';
import { sx } from '../lib/sx';
import { useConfig } from '../config/ConfigProvider';
import { useI18n } from '../i18n';
import type { AssetRef } from '../config/schema';

interface ImageAreaProps {
  slot: string;
  override?: AssetRef;
  fallback?: string;
  fallbackSlot?: string;
  lazy?: boolean;
}

export function ImageArea({ slot, override, fallback, fallbackSlot, lazy }: ImageAreaProps) {
  const { config } = useConfig();
  const { locale } = useI18n();
  const primary = override || config.assets[slot];
  const secondary = fallbackSlot ? config.assets[fallbackSlot] : undefined;
  if (primary?.enabled === false) return null;
  const asset = primary?.src || primary?.srcMobile ? primary : secondary;
  if (asset?.enabled === false) return null;
  if (asset?.src || asset?.srcMobile) {
    const desktopSrc = asset.src || (secondary?.enabled !== false ? secondary?.src : '') || fallback;
    return (
      <picture>
        {asset.srcMobile ? <source media="(max-width: 430px)" srcSet={asset.srcMobile} /> : null}
      <img
        src={desktopSrc}
        alt={asset.alt ? asset.alt[locale] : ''}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        style={sx('position:absolute;inset:0;width:100%;height:100%;object-fit:' + (asset.fit || 'cover') + ';object-position:' + (asset.focal || 'center'))}
      />
      </picture>
    );
  }
  return fallback ? <img className="cc-art-fallback" src={fallback} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" /> : null;
}
