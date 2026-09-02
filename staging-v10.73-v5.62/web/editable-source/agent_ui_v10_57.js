(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const callAppVisible = () => byId('callApp') && !byId('callApp').classList.contains('hidden');
  const modalOpen = () => !!document.querySelector('.modal:not(.hidden)');

  function syncHeaderNavigation() {
    const navigation = byId('callCenterNav');
    if (!navigation) return;
    const visible = callAppVisible() && !document.body.classList.contains('login-view');
    navigation.classList.toggle('hidden', !visible);
    navigation.setAttribute('aria-hidden', String(!visible));
    document.body.classList.toggle('call-center-header-nav', visible);
  }

  function watchHeaderNavigation() {
    const observer = new MutationObserver(syncHeaderNavigation);
    const callApp = byId('callApp');
    if (callApp) observer.observe(callApp, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncHeaderNavigation();
  }

  function syncMainNav(page, statusKind) {
    const target = page === 'complaint' ? 'complaints' :
      ['customer', 'menu', 'review'].includes(page) ? 'new-order' :
      (page === 'orders' || statusKind) ? 'orders' : 'dashboard';
    document.querySelectorAll('#callCenterNav [data-call-nav]').forEach(button => {
      button.classList.toggle('active', button.dataset.callNav === target);
    });
    const statusVisible = page === 'orders' || !!statusKind;
    byId('orderStatusTabs')?.classList.toggle('hidden', !statusVisible);
    if (statusKind) {
      const normalized = statusKind === 'live' ? 'active' : statusKind;
      document.querySelectorAll('#orderStatusTabs [data-order-status]').forEach(button => {
        button.classList.toggle('active', button.dataset.orderStatus === normalized);
      });
    }
  }

  function updateComplaintProgress() {
    const spans = [...document.querySelectorAll('#complaintProgress span')];
    if (!spans.length) return;
    const hasCustomer = !byId('complaintCustomerDetails')?.classList.contains('hidden');
    const hasOrder = !byId('complaintOrderDetails')?.classList.contains('hidden');
    const hasType = !!byId('complaintType')?.value;
    const hasText = !!byId('complaintText')?.value.trim();
    const stage = hasText && hasType ? 3 : hasOrder ? 2 : hasCustomer ? 1 : 0;
    spans.forEach((span, index) => {
      span.classList.toggle('active', index === stage);
      span.classList.toggle('done', index < stage);
    });
  }

  function installNavigation() {
    document.querySelector('[data-call-nav="dashboard"]')?.addEventListener('click', () => window.showPage?.('dashboard'));
    document.querySelector('[data-call-nav="new-order"]')?.addEventListener('click', () => byId('dashboardNewOrder')?.click());
    document.querySelector('[data-call-nav="orders"]')?.addEventListener('click', () => window.CC_SHOW_ORDER_STATUS?.('waiting'));
    document.querySelector('[data-call-nav="complaints"]')?.addEventListener('click', () => byId('dashboardComplaint')?.click());

    document.querySelectorAll('#orderStatusTabs [data-order-status]').forEach(button => {
      button.addEventListener('click', () => {
        const kind = button.dataset.orderStatus;
        window.CC_SHOW_ORDER_STATUS?.(kind);
        syncMainNav('orders', kind);
      });
    });

    if (typeof window.showPage === 'function') {
      const previousShowPage = window.showPage;
      window.showPage = function(page) {
        const result = previousShowPage.apply(this, arguments);
        syncMainNav(page);
        return result;
      };
    }

    if (typeof window.CC_SHOW_ORDER_STATUS === 'function') {
      const previousStatusPage = window.CC_SHOW_ORDER_STATUS;
      window.CC_SHOW_ORDER_STATUS = function(kind) {
        const result = previousStatusPage.apply(this, arguments);
        syncMainNav('orders', kind);
        return result;
      };
    }
  }

  function installShortcuts() {
    document.addEventListener('keydown', event => {
      if (!callAppVisible() || modalOpen()) return;
      const editing = event.target?.matches?.('input,textarea,select,[contenteditable="true"]');
      if (event.key === 'F2') {
        event.preventDefault();
        byId('dashboardNewOrder')?.click();
      } else if (event.key === 'F4') {
        event.preventDefault();
        byId('dashboardComplaint')?.click();
      } else if (event.key === '/' && !editing) {
        event.preventDefault();
        const focusTarget = !byId('customerPage')?.classList.contains('hidden') ? byId('phone') :
          !byId('menuPage')?.classList.contains('hidden') ? byId('searchProduct') :
          !byId('complaintPage')?.classList.contains('hidden') ? byId('complaintCustomerSearch') : null;
        focusTarget?.focus();
      }
    });
  }

  function start() {
    document.body.dataset.callCenterUiVersion = '10.58';
    watchHeaderNavigation();
    installNavigation();
    installShortcuts();
    ['complaintSearchBtn', 'complaintType', 'complaintText'].forEach(id => {
      const element = byId(id);
      if (!element) return;
      ['click', 'change', 'input'].forEach(eventName => element.addEventListener(eventName, () => setTimeout(updateComplaintProgress, 0)));
    });
    byId('complaintOrderMatches')?.addEventListener('click', () => setTimeout(updateComplaintProgress, 0));
    syncMainNav('dashboard');
    updateComplaintProgress();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
