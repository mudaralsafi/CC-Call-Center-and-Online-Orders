import type { ChangeEvent } from 'react';
import type { Dictionary } from '../i18n';
import type { ConfirmedDeliveryPin, DeliveryPin } from '../api/cityCenterGateway';
import type { ConfirmedOrderLine } from './orderDetails';

export type Locale = 'ar' | 'en';
export type Dir = 'rtl' | 'ltr';

/* ------------------------------------------------------------------ selections */

/** Stepper groups keep a count per option index. */
export type ModifierCounts = Record<number, number>;
/**
 * What one modifier group holds:
 *   'one'    -> the chosen option index
 *   'remove' -> the list of removed option indexes
 *   'many' / 'quota' -> a count per option index
 */
export type ModifierValue = number | number[] | ModifierCounts;
export type ModifierSelection = Record<string, ModifierValue | undefined>;

/* ------------------------------------------------------------------- view model */

export type Handler = () => void;
export type InputHandler = (e: ChangeEvent<HTMLInputElement>) => void;
export type TextAreaHandler = (e: ChangeEvent<HTMLTextAreaElement>) => void;

export interface CategoryStripVM { key: string; short: string; full: string; image: string; icon: string; pick: Handler }
export interface MenuItemVM {
  key: string; n: string; d: string; image: string; icon: string; price: string; tag: string;
  prices: { label: string; price: string }[];
  cartQuantity: number; open: Handler; add: Handler;
}
export interface MenuSectionVM { key: string; name: string; count: string; items: MenuItemVM[] }

/**
 * One modifier row. A group renders either as pick rows (radio / strike-through) or as
 * stepper rows, never both, so the fields of the other shape are absent — which is why
 * they are optional here rather than filled with placeholder values.
 */
export interface OptionVM {
  n: string;
  plus: string;
  w: number;
  fg: string;
  priceFg: string;
  /* pick rows */
  deco?: string;
  dotRadius?: string;
  boxBg?: string;
  dotBc?: string;
  dotBg?: string;
  dotOp?: number;
  tick?: number;
  pick?: Handler;
  /* stepper rows */
  count?: number;
  bc?: string;
  decOp?: number;
  incOp?: number;
  incBg?: string;
  incFg?: string;
  inc?: Handler;
  dec?: Handler;
}

export interface QuotaBarVM { bg: string }

export interface GroupVM {
  name: string;
  hint: string;
  badge: string;
  badgeBg: string;
  badgeFg: string;
  badgeBc: string;
  isPick: boolean;
  isCount: boolean;
  isQuota: boolean;
  opts: OptionVM[];
  /* quota groups only */
  quotaLabel?: string;
  quotaLeft?: string;
  bars?: QuotaBarVM[];
}

export interface CartLineVM {
  n: string; qty: number; unit: string; total: string;
  image: string;
  notes: string[]; noteLine: string;
  trashOp: number; minusOp: number;
  inc: Handler; dec: Handler; remove: Handler;
  edit?: Handler;
}

export interface UpsellTabVM { label: string; w: number; bc: string; bg: string; fg: string; pick: Handler }
export interface UpsellItemVM { n: string; image: string; price: string; add: Handler }
export interface SavedAddressVM {
  id: string; label: string; street: string; area: string; details: string; delivery: string;
  selected: boolean; bg: string; dotBc: string; dotBg: string; pick: Handler; edit: Handler;
}
/** Area rows on the address screen carry a fee/time meta line; the picker rows do not. */
export interface AreaRowVM { n: string; w: number; bg: string; dotBc: string; dotBg: string; pick: Handler; meta?: string }
export interface AddressLabelVM { n: string; w: number; bc: string; bg: string; fg: string; pick: Handler }
export interface HistoryRowVM {
  no: string; when: string; total: string; summary: string;
  status: string; needsSupport: boolean; overdue: boolean; eta: number | null; reorder: Handler;
  detailsHref: string | null; detailsLabel: string;
}

/**
 * Every named value the approved design's markup reads, in the order AppScreens uses
 * them. This interface is the contract between OrderingApp.buildViewModel() and
 * AppScreens — adding a value to one without the other is a compile error, which is the
 * point. See COMPONENT-INVENTORY.md for where each one appears on screen.
 */
export interface ViewModel {
  t: Dictionary;
  dir: Dir;
  lang: Locale;

  /* which screen */
  isMenu: boolean; isItem: boolean; isCart: boolean; isCheckout: boolean; isConfirm: boolean;
  isAddress: boolean; isOrders: boolean; isAccount: boolean; isSignin: boolean; isOtp: boolean;
  isCats: boolean; isArea: boolean;

  /* home */
  showPoster: boolean; showHero: boolean;
  posterKicker: string; posterLine1: string; posterLine2: string;
  featuredKicker: string;
  brandName: string; brandLogo: string;

  areaName: string; areaMins: number; areaFee: string;
  hasDeliveryAddress: boolean; deliveryNotice: string; canRetryDelivery: boolean; retryDelivery: Handler;
  addrStreet: string; addrLandmark: string; addrPhone: string; addrLabel: string;
  addressAreaName: string;

  catName: string;
  isLanding: boolean;
  menuCurrent: boolean;
  goHome: Handler;
  featureImage: string;
  featureIcon: string;
  featureName: string;
  featureDescription: string;
  featurePrice: string;
  homePicks: MenuItemVM[];
  homeFamilies: MenuItemVM[];
  homeNew: MenuItemVM[];
  activeMenuCategory: string;
  menuSections: MenuSectionVM[];
  onVisibleCategory: (key: string) => void;
  cats: CategoryStripVM[];
  goCats: Handler; goArea: Handler;

  hasSaved: boolean;
  savedList: SavedAddressVM[];
  addressPickerOpen: boolean;
  closeAddressPicker: Handler;
  addAddress: Handler;

  areaPanelTitle: string; areaQuery: string; hasAreaQuery: boolean;
  onAreaQuery: InputHandler; clearAreaQuery: Handler;
  areaList: AreaRowVM[]; noAreaResults: boolean; outsideZone: string;

  noResultsVisible: boolean; noResultsTitle: string;
  openFeature: Handler;

  /* item */
  itemCat: string; itemName: string; itemDesc: string; itemBase: string; itemImage: string;
  itemIcon: string;
  itemBack: Handler;
  reviewItemOptions: boolean;
  itemSizes: { key: string; label: string; price: string; selected: boolean; pick: Handler }[];
  groups: GroupVM[];
  qty: number; notes: string;
  itemNotesTitle: string; itemNotesHint: string; itemNoteMax: number; notesCount: string;
  onNotes: TextAreaHandler;
  qtyUp: Handler; qtyDown: Handler;
  qtyDownDisabled: boolean;
  trashOp: number; minusOp: number;
  itemTotal: string;
  addLabel: string; addBg: string; addFg: string; addDisabled: boolean; addToCart: Handler;

  /* cart */
  cartCount: string; cartSubtotal: string;
  showCartBar: boolean; hasCart: boolean; cartQty: number;
  cartEmpty: boolean; cartFull: boolean;
  reorderReview: { id: string; title: string; canReview: boolean; review: Handler; skip: Handler }[];
  emptyCartTitle: string; emptyCartBody: string;
  lines: CartLineVM[];

  showUpsell: boolean; upsellTitle: string; upsellHint: string;
  upsellTabs: UpsellTabVM[]; upsell: UpsellItemVM[];

  kitchenNoteOpen: boolean; kitchenNoteLabel: string; toggleKitchenNote: Handler;
  orderNote: string; orderNoteMax: number; onOrderNote: TextAreaHandler;

  showPromo: boolean; promo: string; promoOn: boolean; discount: string;
  promoTitle: string; promoPlaceholder: string; promoCode: string; promoReadOnly: boolean;
  promoApplyDisabled: boolean; promoMessage: string; promoMessageIsError: boolean; promoRemoveLabel: string;
  onPromo: InputHandler; applyPromo: Handler; removePromo: Handler;

  total: string; feeLabel: string; feeFg: string;
  showFreeHint: boolean; freeHint: string;
  orderingPauseNotice: boolean; checkoutLabel: string; checkoutDisabled: boolean;

  /* checkout */
  deliveryRecovery: { message: string; retry?: Handler; changeAddress: Handler; busy: boolean; retryDisabled: boolean } | null;
  checkoutAddress: { street: string; details: string } | null;
  checkoutEta: number | null;
  checkoutLineTotals: string[];
  checkoutPricing: {
    subtotal: string; total: string; deliveryFee: string | null; rounding: string | null;
    promo: { code: string; discount: string } | null;
  } | null;
  checkoutPriceReview: { total: string; subtotal: string } | null;
  placeOrderLabel: string;
  isLater: boolean;
  asapW: number; asapBc: string; asapBg: string; asapFg: string; pickAsap: Handler;
  cashOnly: boolean; cardOpacity: number; cardTag: string;
  placeOrderDisabled: boolean; placeOrder: Handler;

  /* confirmation */
  orderLoaded: boolean; orderUnavailable: boolean; retryTracking: Handler;
  orderNo: string; orderTotal: string; orderEta: number | null; orderLines: ConfirmedOrderLine[]; orderStage: number;
  orderDelayed: boolean; orderOverdue: boolean;
  orderAddress: { street: string; area: string; phone: string } | null;

  /* address */
  addrBack: Handler; saveAddress: Handler; addressSaveLabel: string; canSaveAddress: boolean;
  addressMap: { open: boolean; pin: DeliveryPin | null; show: Handler; close: Handler; confirm: (pin: ConfirmedDeliveryPin) => void } | null;
  addressPinned: boolean;
  askToRemoveAddress?: Handler;
  addressRemoval: { name: string; busy: boolean; failed: boolean; cancel: Handler; confirm: Handler } | null;
  areas: AreaRowVM[];
  onStreet: InputHandler; onLandmark: InputHandler;
  labels: AddressLabelVM[];

  /* orders + account */
  orderStatusLabel: string; orderNeedsSupport: boolean; trackingInterrupted: boolean;
  history: HistoryRowVM[]; historyCount: string;
  historyHasMore: boolean; historyLoadingMore: boolean; historyPageError: boolean; loadOlderOrders: Handler;
  notificationsEnabled: boolean; notifBg: string; notifKnob: string; notifJustify: string; toggleNotif: Handler;

  /* auth */
  phoneInput: string; code: string; onPhone: InputHandler; onCode: InputHandler;
  sentPhone: string; canSendCode: boolean; canVerifyCode: boolean; resendIn: number;
  accountSetup: boolean; retryAccountSetup: Handler; loadingAccountSetup: boolean;
  changeSignInPhone: Handler;
  pressCodeKey: (digit: string) => void;
  authError: string; accountActionLabel: string; isSignedIn: boolean; profileName: string;
  profileEdit: boolean; profileEditName: string;
  accountLanguage: boolean;
  complaintOpen: boolean; complaintOrderNo: string | null; goComplaint: Handler;
  goOrderComplaint: (orderNo: string) => void;
  openProfile: Handler; closeProfile: Handler; onProfileName: InputHandler; saveProfile: Handler; canSaveProfile: boolean;
  otpSendBg: string; otpSendFg: string; sendOtp: Handler;
  verifyBg: string; verifyFg: string; verifyOtp: Handler;

  busy: boolean; error: string; dismissError: Handler; toggleLanguage: Handler;

  /* shell */
  showNav: boolean;
  tabMenuW: number; tabMenuSw: number;
  tabCartW: number; tabCartSw: number;
  tabOrdersW: number; tabOrdersSw: number;
  tabAccountW: number; tabAccountSw: number;

  goMenu: Handler; goCart: Handler; goCheckout: Handler;
  goOrders: Handler; goOrder: (orderNo: string) => void; goAccount: Handler; goAddress: Handler; goSignin: Handler;
}
