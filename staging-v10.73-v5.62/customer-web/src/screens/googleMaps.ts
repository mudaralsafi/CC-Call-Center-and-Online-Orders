interface Coordinates { lat: number; lng: number }
interface MapsPosition { lat(): number; lng(): number }
interface MapEvent { remove(): void }
interface MapsInstance {
  getCenter(): MapsPosition | null;
  setCenter(position: Coordinates): void;
  setZoom(zoom: number): void;
  addListener(event: 'center_changed' | 'idle', handler: () => void): MapEvent;
}
interface MapsLibrary {
  Map: new (container: HTMLElement, options: {
    center: Coordinates; zoom: number; maxZoom: number; clickableIcons: boolean;
    disableDefaultUI: boolean; zoomControl: boolean; gestureHandling: 'greedy';
  }) => MapsInstance;
}
type MapsWindow = Window & {
  google?: { maps: MapsLibrary };
  ccDeliveryMapsReady?: () => void;
};

let loading: Promise<MapsLibrary> | undefined;

export function loadGoogleMaps(key: string): Promise<MapsLibrary> {
  const host = window as MapsWindow;
  if (host.google?.maps?.Map) return Promise.resolve(host.google.maps);
  if (loading) return loading;
  loading = new Promise<MapsLibrary>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      window.clearTimeout(timer);
      delete host.ccDeliveryMapsReady;
      script.remove();
      reject(new Error('Could not load Google Maps'));
    };
    const timer = window.setTimeout(fail, 7000);
    host.ccDeliveryMapsReady = () => {
      const maps = host.google?.maps;
      if (!maps?.Map) { fail(); return; }
      window.clearTimeout(timer);
      delete host.ccDeliveryMapsReady;
      resolve(maps);
    };
    script.async = true;
    script.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({
      key, callback: 'ccDeliveryMapsReady', loading: 'async', v: 'quarterly', language: 'ar', region: 'IQ',
    });
    script.addEventListener('error', fail, { once: true });
    document.head.append(script);
  }).catch((cause) => { loading = undefined; throw cause; });
  return loading;
}
