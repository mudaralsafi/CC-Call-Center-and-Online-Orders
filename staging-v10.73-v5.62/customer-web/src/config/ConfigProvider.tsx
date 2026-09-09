import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CCConfig } from './schema';
import { defaultConfig } from './defaultConfig';
import { configAdapter } from './configAdapter';

interface Ctx {
  config: CCConfig;
  /** Replace the in-memory config (used by the admin live preview). */
  setConfig: (c: CCConfig) => void;
  ready: boolean;
  error: string;
  reload: () => void;
}

const ConfigContext = createContext<Ctx>({ config: defaultConfig, setConfig: () => {}, ready: true, error: '', reload: () => {} });

export function ConfigProvider({ children, value }: { children: React.ReactNode; value?: CCConfig }) {
  const [config, setConfig] = useState<CCConfig>(value ?? defaultConfig);
  const [ready, setReady] = useState(!!value);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (value) { setConfig(value); setReady(true); return; }
    let alive = true;
    setReady(false);
    setError('');
    configAdapter.load().then((c) => { if (alive) { setConfig(c); setReady(true); } })
      .catch((cause) => { if (alive) { setError(cause instanceof Error ? cause.message : String(cause)); setReady(true); } });
    return () => { alive = false; };
  }, [value, attempt]);

  // The admin preview posts a draft config into the iframe.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.data && e.data.type === 'cc:preview-config') setConfig(e.data.config as CCConfig);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const ctx = useMemo(() => ({ config, setConfig, ready, error, reload: () => setAttempt((n) => n + 1) }), [config, ready, error]);
  return <ConfigContext.Provider value={ctx}>{children}</ConfigContext.Provider>;
}

export function useConfig() { return useContext(ConfigContext); }

/** Is a section visible right now (enabled + inside its promo window)? */
export function sectionVisible(config: CCConfig, key: string, now = new Date()): boolean {
  const s = config.sections[key];
  if (!s || !s.enabled) return false;
  if (s.startAt && now < new Date(s.startAt)) return false;
  if (s.endAt && now > new Date(s.endAt)) return false;
  return true;
}
