import type { QuickSettings } from '../config/quickDesign';

interface QuickSettingsView extends QuickSettings {
  categories: { n: string; img?: string }[];
  items: { n: string; p: number; c: number }[];
  branches: { n: string; phone: string }[];
  areas: { n: string; fee: number; mins: number; b: number }[];
}

export function mountQuickSettings(root: ShadowRoot, options: {
  settings: QuickSettingsView;
  mode?: 'published' | 'draft';
  validateField: (path: string, value: string, badInput?: boolean) => string;
  upload: (file: File, path: string) => Promise<string>;
  reset: () => QuickSettingsView;
  publish: (settings: QuickSettings) => Promise<void>;
}): () => void;
