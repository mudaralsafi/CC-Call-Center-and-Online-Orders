import { customerRequest } from '../api/cityCenterGateway';

function supported() {
  return window.parent === window && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
}

export function notificationsOn(scope: string) {
  return supported() && Notification.permission === 'granted' && localStorage.getItem('cc.order-notifications.' + scope) === 'on';
}

export async function enableOrderNotifications(scope: string) {
  if (!supported()) return false;
  // Request from the customer action so browsers keep the user gesture.
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') return false;
  const { publicKey } = await customerRequest<{ publicKey: string | null }>('push-public-key');
  if (!publicKey) return false;
  await navigator.serviceWorker.register('/customer-notifications.js');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription() ??
    await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  try {
    await customerRequest('push-subscribe', subscription.toJSON());
    localStorage.setItem('cc.order-notifications.' + scope, 'on');
    return true;
  } catch (error) {
    await subscription.unsubscribe().catch(() => false);
    throw error;
  }
}

export async function disableOrderNotifications(scope: string) {
  if (!supported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    const [server, browser] = await Promise.allSettled([
      customerRequest('push-unsubscribe', { endpoint: subscription.endpoint }),
      subscription.unsubscribe(),
    ]);
    if (server.status === 'rejected' && browser.status === 'rejected') throw browser.reason;
  }
  localStorage.removeItem('cc.order-notifications.' + scope);
}
