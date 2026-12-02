import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CCConfig } from './schema';
import { defaultConfig } from './defaultConfig';
import { configAdapter } from './configAdapter';
import { refreshPublishedDesign } from '../api/cityCenterGateway';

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
  const preview = useRef(false);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    if (value) { setConfig(value); setReady(true); return; }
    let alive = true;
    setReady(false);
    setError('');
    configAdapter.load().then((c) => { if (alive && !preview.current) { setConfig(c); setReady(true); } })
      .catch((cause) => { if (alive && !preview.current) { setError(cause instanceof Error ? cause.message : String(cause)); setReady(true); } });
    return () => { alive = false; };
  }, [value, attempt]);

  useEffect(() => {
    if (value || !ready || configAdapter.kind !== 'http' || window.parent !== window) return;
    const controller = new AbortController();
    let revision = '';
    let busy = false;
    async function refresh() {
      if (document.hidden || busy || preview.current || !navigator.onLine) return;
      busy = true;
      try {
        const next = await refreshPublishedDesign(revision, controller.signal);
        if (next && !controller.signal.aborted && !preview.current) {
          revision = next.revision;
          setConfig(next.config);
        }
      } catch {
        // Keep the last confirmed design during short network interruptions.
      } finally {
        busy = false;
      }
    }
    const timer = window.setInterval(refresh, 5000);
    const changes = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('cc.published-design');
    changes?.addEventListener('message', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      changes?.close();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [value, ready]);

  // The admin preview posts a draft config into the iframe.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (window.parent === window || e.source !== window.parent || e.origin !== window.location.origin) return;
      if (e.data?.type === 'cc:preview-config' && e.data.config?.schemaVersion === 1) {
        preview.current = true;
        setConfig(e.data.config as CCConfig); setReady(true); setError('');
        setSelecting(Boolean(e.data.selecting));
      }
    }
    window.addEventListener('message', onMessage);
    if (window.parent !== window) window.parent.postMessage({ type: 'cc:preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('cc-preview-select', selecting);
    if (!selecting) return;
    const pick = (event: MouseEvent) => {
      const element = (event.target as Element)?.closest?.('[data-cc-element]');
      if (!element) return;
      event.preventDefault(); event.stopPropagation();
      window.parent.postMessage({ type: 'cc:select-element', key: element.getAttribute('data-cc-element') }, window.location.origin);
    };
    document.addEventListener('click', pick, true);
    return () => { document.removeEventListener('click', pick, true); document.documentElement.classList.remove('cc-preview-select'); };
  }, [selecting]);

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
