/** Scope gesture restrictions to customer screens. Admin and OS accessibility remain independent. */
export function lockCustomerViewport(): () => void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  const before = meta?.content;
  if (meta) meta.content = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
  document.documentElement.classList.add('cc-customer-viewport');
  const cancelGesture = (event: Event) => { if (event.cancelable) event.preventDefault(); };
  const cancelPinch = (event: TouchEvent) => { if (event.touches.length > 1 && event.cancelable) event.preventDefault(); };
  const options = { passive: false };
  const gestures = ['gesturestart', 'gesturechange', 'gestureend'];
  gestures.forEach((name) => document.addEventListener(name, cancelGesture, options));
  document.addEventListener('touchstart', cancelPinch, options);
  document.addEventListener('touchmove', cancelPinch, options);
  return () => {
    if (meta && before !== undefined) meta.content = before;
    document.documentElement.classList.remove('cc-customer-viewport');
    gestures.forEach((name) => document.removeEventListener(name, cancelGesture));
    document.removeEventListener('touchstart', cancelPinch);
    document.removeEventListener('touchmove', cancelPinch);
  };
}
