import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../styles/address-pin-map.css';
import { customerRequest, type ConfirmedDeliveryPin, type DeliveryLocation, type DeliveryPin } from '../api/cityCenterGateway';
import type { Dictionary } from '../i18n';
import { fill, money } from '../lib/format';
import { loadGoogleMaps } from './googleMaps';

const baghdad: DeliveryPin = { latitude: 33.3128, longitude: 44.3615 };

export default function AddressPinMap({ t, lang, initial, close, confirm }: {
  t: Dictionary; lang: 'ar' | 'en'; initial: DeliveryPin | null;
  close: () => void; confirm: (pin: ConfirmedDeliveryPin) => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const map = useRef<{ moveTo: (latitude: number, longitude: number) => void } | null>(null);
  const seed = useRef(initial ?? baghdad);
  const back = useRef<HTMLButtonElement>(null);
  const [point, setPoint] = useState(seed.current);
  const [moving, setMoving] = useState(false);
  const [checked, setChecked] = useState<{ point: DeliveryPin; result: DeliveryLocation | null } | null>(null);
  const [retry, setRetry] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);

  useEffect(() => {
    const container = target.current;
    if (!container) return;
    const { latitude, longitude } = seed.current;
    const zoom = initial ? 16 : 13;
    const key = String(import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY || '').trim();
    let active = true;
    let disposeMap: (() => void) | undefined;
    const centerChanged = (lat: number, lng: number) => {
      setPoint(previous => {
        const next = { latitude: Number(lat.toFixed(7)), longitude: Number(lng.toFixed(7)) };
        return previous.latitude === next.latitude && previous.longitude === next.longitude ? previous : next;
      });
      setMoving(false);
    };
    const mountOpenStreetMap = () => {
      if (!active) return;
      disposeMap?.();
      const instance = L.map(container, { maxZoom: 19, zoomControl: false }).setView([latitude, longitude], zoom);
      L.control.zoom({ position: 'bottomright' }).addTo(instance);
      L.tileLayer(import.meta.env.VITE_DELIVERY_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(instance);
      instance.on('movestart', () => setMoving(true));
      instance.on('moveend', () => {
        const center = instance.getCenter().wrap();
        centerChanged(center.lat, center.lng);
      });
      map.current = { moveTo: (lat, lng) => instance.setView([lat, lng], 17) };
      setMoving(false);
      disposeMap = () => instance.remove();
    };
    if (!key) mountOpenStreetMap();
    else {
      setMoving(true);
      const mapsHost = window as Window & { gm_authFailure?: () => void };
      const previousFailure = mapsHost.gm_authFailure;
      let authorizationFailed = false;
      const onAuthFailure = () => {
        authorizationFailed = true;
        mountOpenStreetMap();
        previousFailure?.();
      };
      mapsHost.gm_authFailure = onAuthFailure;
      loadGoogleMaps(key).then(({ Map }) => {
        if (!active || authorizationFailed) return;
        const instance = new Map(container, {
          center: { lat: latitude, lng: longitude }, zoom, maxZoom: 19,
          disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: 'greedy',
        });
        const pan = instance.addListener('center_changed', () => setMoving(true));
        const idle = instance.addListener('idle', () => {
          const center = instance.getCenter();
          if (center) centerChanged(center.lat(), center.lng());
        });
        map.current = { moveTo: (lat, lng) => { instance.setCenter({ lat, lng }); instance.setZoom(17); } };
        disposeMap = () => { pan.remove(); idle.remove(); container.replaceChildren(); };
      }).catch(() => { if (!authorizationFailed) mountOpenStreetMap(); });
      const close = () => { if (mapsHost.gm_authFailure === onAuthFailure) mapsHost.gm_authFailure = previousFailure; };
      back.current?.focus();
      return () => { active = false; close(); map.current = null; disposeMap?.(); };
    }
    back.current?.focus();
    return () => { active = false; map.current = null; disposeMap?.(); };
  }, [initial]);

  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const result = await customerRequest<DeliveryLocation>('delivery-location', point);
        if (current) setChecked({ point, result });
      } catch {
        if (current) setChecked({ point, result: null });
      }
    }, 250);
    return () => { current = false; window.clearTimeout(timer); };
  }, [point, retry]);

  function locate() {
    if (!navigator.geolocation) { setLocationError(true); return; }
    setLocating(true);
    setLocationError(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!map.current) return;
        map.current.moveTo(coords.latitude, coords.longitude);
        setLocating(false);
      },
      () => {
        if (!map.current) return;
        setLocating(false);
        setLocationError(true);
      },
      { timeout: 12_000, maximumAge: 0 },
    );
  }

  const result = !moving && !locating && checked?.point === point ? checked.result : undefined;
  const area = result?.status === 'matched' ? result.area : null;
  const areaName = area && ((lang === 'ar' ? area.nameAr : area.nameEn) || area.nameAr || area.nameEn || area.routingKey);
  const status = areaName || (result === undefined ? t['address.mapChecking']
    : result === null ? t['address.mapCheckError']
    : result.status === 'overlap' ? t['address.mapOverlap'] : t['address.outsideZone']);

  return <main className="cc-pin-screen" data-screen-label="Address map" aria-label={t['address.chooseOnMap']}>
    <div className="cc-pin-map-stage">
      <div ref={target} className="cc-pin-map" dir="ltr" aria-label={t['address.mapMove']} data-testid="delivery-pin-map" />
      <header className="cc-pin-map-header">
        <button ref={back} type="button" className="cc-round-back cc-pin-back" aria-label={t['common.back']} onClick={close}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m12 19 7-7-7-7M19 12H5" /></svg>
        </button>
        <strong>{t['address.mapMove']}</strong>
      </header>
      <div className="cc-pin-marker" aria-hidden="true">
        <svg width="44" height="53" viewBox="0 0 44 53">
          <path d="M22 52C17 48 0 33 0 22a22 22 0 0 1 44 0c0 11-17 26-22 30Z" fill="currentColor"/>
          <circle cx="22" cy="21" r="8" fill="white"/>
        </svg>
      </div>
      <div className="cc-pin-locate">
        <button type="button" className="cc-link-pill" disabled={locating} onClick={locate}>{t['address.mapUseLocation']}</button>
        {locationError && <span role="status">{t['address.mapLocationError']}</span>}
      </div>
    </div>
    <footer className="cc-pin-footer">
      <div role="status" aria-live="polite">
        {area && <small>{t['address.areaLabel']}</small>}
        <strong>{status}</strong>
        {area && <span>{fill(t['area.meta'], { fee: money(area.deliveryFee), mins: area.baseEta })}</span>}
      </div>
      {result === null
        ? <button type="button" className="cc-handoff-primary" onClick={() => { setChecked(null); setRetry(value => value + 1); }}>{t['address.mapTryAgain']}</button>
        : <button type="button" className="cc-handoff-primary" disabled={!area}
            onClick={() => { if (area) confirm({ ...point, routingKey: area.routingKey }); }}>
            {result?.status === 'outside' || result?.status === 'overlap' ? t['address.mapChooseCovered'] : t['address.mapConfirm']}
          </button>}
    </footer>
  </main>;
}
