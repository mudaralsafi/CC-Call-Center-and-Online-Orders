import React from 'react';
import type { CCConfig, ElementConfig, Locale } from './schema';
import { defaultConfig } from './defaultConfig';
import { elementRegistry } from './elementRegistry';
import { ImageArea } from '../components/ImageArea';

/** Only presentation properties are allowed. No raw CSS, scripts, events or navigation. */
export const elementStyleProperties = [
  'color', 'backgroundColor', 'borderColor', 'fontFamily', 'fontSize', 'fontWeight',
  'lineHeight', 'letterSpacing', 'textAlign', 'width', 'height', 'minHeight', 'maxWidth',
  'padding', 'margin', 'gap', 'borderWidth', 'borderRadius', 'boxShadow', 'opacity', 'objectFit',
] as const;
const allowed = new Set<string>(elementStyleProperties);
export function cleanElementStyle(style: ElementConfig['style'] = {}): React.CSSProperties {
  return Object.fromEntries(Object.entries(style).filter(([key, value]) => allowed.has(key)
    && ['string', 'number'].includes(typeof value) && String(value).length < 200
    && !/[;{}<>]|url\(|expression\(/i.test(String(value)))) as React.CSSProperties;
}

function pixels(value: string): number {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n * (/r?em$/.test(value) ? 16 : 1) : 13;
}

/** Retain approved values by default, then apply global and per-element edits. */
export function themedStyle(original: React.CSSProperties = {}, tag: string, config: CCConfig): React.CSSProperties {
  const out: Record<string, any> = { ...original };
  const theme = config.theme, defaults = defaultConfig.theme;
  const ratio = Math.max(0.5, Math.min(4, pixels(theme.type.baseSize) / 13));
  for (const [key, raw] of Object.entries(out)) {
    let value = String(raw);
    value = value.replace(/#201e1d\b/gi, 'var(--color-text)').replace(/#f3f2f2\b/gi, 'var(--color-bg)')
      .replace(/#fff(?:fff)?\b/gi, key === 'color' ? 'var(--cc-on-accent)' : 'var(--color-surface)');
    if (theme.colors.mutedText !== defaults.colors.mutedText) value = value.replace(/var\(--color-neutral-[67]00\)/g, 'var(--cc-muted-text)');
    if (/^border/.test(key)) value = value.replace(/\b2px\b/g, theme.spacing.ruleWeight).replace(/\b1px\b/g, theme.spacing.hairline);
    if (/^padding/.test(key)) value = value.replace(/\b16px\b/g, theme.spacing.screenPadding);
    if (/^(gap|marginTop)$/.test(key) && value === '10px') value = theme.spacing.sectionGap;
    if ((key === 'fontSize' || key === 'font') && ratio !== 1) value = value.replace(/(\d+(?:\.\d+)?)px/g, (_, n) => `${Math.round(Number(n) * ratio * 100) / 100}px`);
    out[key] = typeof raw === 'number' && value === String(raw) ? raw : value;
  }
  const heading = /^h[1-6]$/.test(tag) || String(out.font || '').includes('--font-heading') || String(out.fontFamily || '').includes('--font-heading');
  if (heading && theme.type.headingWeight !== defaults.type.headingWeight) {
    if (out.font) out.font = String(out.font).replace(/^\d{3}\s/, theme.type.headingWeight + ' ');
    out.fontWeight = theme.type.headingWeight;
  } else if (!heading && theme.type.bodyWeight !== defaults.type.bodyWeight) out.fontWeight = theme.type.bodyWeight;
  if (/^h[1-6]$/.test(tag)) {
    if (theme.type.scale[tag] !== defaults.type.scale[tag]) out.fontSize = theme.type.scale[tag];
    out.letterSpacing = config.theme.type.headingLetterSpacing;
  }
  if (theme.type.bodyLineHeight !== defaults.type.bodyLineHeight && (out.lineHeight || !out.font)) out.lineHeight = theme.type.bodyLineHeight;
  if (theme.radius.md !== defaults.radius.md && tag !== 'svg' && out.borderRadius !== '50%' && (out.border || out.background || tag === 'img')) out.borderRadius = theme.radius.md;
  if (theme.shadows.md !== defaults.shadows.md && ['button', 'input', 'textarea'].includes(tag)) out.boxShadow = theme.shadows.md;
  // Avoid React shorthand/longhand update conflicts when theme and element styles change together.
  const font = String(out.font || '').match(/^(\d{3})\s+([\d.]+px)(?:\/([\d.]+))?\s+(.+)$/);
  if (font) {
    out.fontWeight ??= Number(font[1]); out.fontSize ??= font[2];
    if (font[3]) out.lineHeight ??= font[3];
    out.fontFamily ??= font[4]; delete out.font;
  }
  return out as React.CSSProperties;
}

const registry = new Map(elementRegistry.map((entry) => [entry.key, entry]));
function flatten(nodes: React.ReactNode, parentKey = ''): React.ReactNode[] {
  return React.Children.toArray(nodes).flatMap((child) => {
    if (!React.isValidElement(child)) return [child];
    const key = JSON.stringify([parentKey, child.key]);
    return child.type === React.Fragment
      ? flatten((child.props as { children?: React.ReactNode }).children, key)
      : [React.cloneElement(child, { key })];
  });
}

export function customizeTree(node: React.ReactNode, config: CCConfig, locale: Locale): React.ReactNode {
  if (Array.isArray(node)) return node.map((child) => customizeTree(child, config, locale));
  if (!React.isValidElement<any>(node)) return node;
  const key = node.props['data-cc-element'];
  const entry = key ? registry.get(key) : undefined;
  const setting = key ? config.elements?.[key] : undefined;
  const section = node.props['data-cc-section'] as string | undefined;
  const sectionConfig = section ? config.sections[section] : undefined;
  if (setting?.enabled === false || (sectionConfig && (!sectionConfig.enabled
      || (sectionConfig.startAt && Date.now() < Date.parse(sectionConfig.startAt))
      || (sectionConfig.endAt && Date.now() > Date.parse(sectionConfig.endAt))))) return null;

  let children = node.props.children;
  if (node.props['data-cc-orderable']) {
    const list = flatten(children);
    const slots = list.map((child, i) => ({ child, i })).filter(({ child }) => React.isValidElement<any>(child) && child.props['data-cc-section']);
    const sorted = [...slots].sort((a, b) => (config.sections[(a.child as React.ReactElement<any>).props['data-cc-section']]?.order || 0)
      - (config.sections[(b.child as React.ReactElement<any>).props['data-cc-section']]?.order || 0));
    slots.forEach(({ i }, index) => { list[i] = sorted[index].child; });
    children = list;
  }
  children = React.Children.map(children, (child) => customizeTree(child, config, locale));
  if (entry?.textEditable && setting?.text?.[locale]?.trim()) children = setting.text[locale];
  if (typeof node.type !== 'string') return React.cloneElement(node, {}, children);
  if (node.type === 'img' && !node.props.src && !setting?.image?.src) return null;
  const style = { ...themedStyle(node.props.style, node.type, config), ...cleanElementStyle(setting?.style) };
  if (['input', 'textarea', 'select'].includes(node.type)) (style as any)['--cc-field-size'] = typeof style.fontSize === 'number' ? style.fontSize + 'px' : style.fontSize;
  if (node.props.className === 'cc-root') {
    style.maxWidth = config.theme.frame.maxWidth === defaultConfig.theme.frame.maxWidth ? 'var(--cc-app-max)' : config.theme.frame.maxWidth;
    if (!config.theme.frame.showSideRules) style.borderInlineWidth = 0;
  }
  const image = setting?.image;
  if (image) children = React.Children.map(children, child => React.isValidElement<any>(child) && child.type === ImageArea ? React.cloneElement(child, { override: image }) : child);
  if (node.type === 'img' && /^(menu|cart|sign-in)\.img\./.test(key || '')) {
    style.objectFit = config.assets['brand.logo']?.fit || 'contain';
    style.objectPosition = config.assets['brand.logo']?.focal || 'center';
  }
  if ((node.type === 'svg' || node.type === 'img') && image) {
    if (image.enabled === false || !image.src) return null;
    return <img key={node.key} data-cc-element={key} data-cc-section={section}
      src={image.src} alt={image.alt?.[locale] || node.props.alt || ''}
      width={node.props.width} height={node.props.height}
      style={{ width: node.props.width, height: node.props.height, objectFit: image.fit || 'contain', ...style }} />;
  }
  if (image?.src && image.enabled !== false) {
    style.backgroundImage = `url(${JSON.stringify(image.src)})`;
    style.backgroundSize = image.fit || 'cover';
    style.backgroundPosition = image.focal || 'center';
    style.backgroundRepeat = 'no-repeat';
  }
  const extras: Record<string, unknown> = { style };
  if (['input','textarea'].includes(node.type) && setting?.text?.[locale]?.trim()) extras.placeholder = setting.text[locale];
  if (node.type === 'svg') {
    extras.stroke = setting?.style?.color || (node.props.stroke === '#201e1d' ? 'var(--color-text)' : node.props.stroke);
    if (node.props.fill && node.props.fill !== 'none') extras.fill = setting?.style?.color || node.props.fill;
  }
  if (['input', 'textarea', 'img', 'br', 'hr'].includes(node.type)) return React.cloneElement(node, extras);
  return React.cloneElement(node, extras, children);
}
