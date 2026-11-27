/** Scope customer mobile styles to the ordering screens. */
export function attachCustomerViewport(): () => void {
  document.documentElement.classList.add('cc-customer-viewport');
  return () => document.documentElement.classList.remove('cc-customer-viewport');
}
