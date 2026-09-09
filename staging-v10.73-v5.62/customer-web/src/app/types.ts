import type { ChangeEvent } from 'react';
import type { Dictionary } from '../i18n';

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

export interface CategoryStripVM { short: string; w: number; bg: string; fg: string; pick: Handler }
export interface CategoryTileVM { full: string; image: string; span: string; h: string; plateBg: string; plateFg: string; pick: Handler }
export interface MenuItemVM { n: string; d: string; image: string; price: string; tag: string; open: Handler }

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
}

export interface UpsellTabVM { label: string; w: number; bc: string; bg: string; fg: string; pick: Handler }
export interface UpsellItemVM { n: string; image: string; price: string; add: Handler }
export interface SavedAddressVM { label: string; street: string; area: string; bg: string; dotBc: string; dotBg: string; pick: Handler }
/** Area rows on the address screen carry a fee/time meta line; the picker rows do not. */
export interface AreaRowVM { n: string; w: number; bg: string; dotBc: string; dotBg: string; pick: Handler; meta?: string }
export interface AddressLabelVM { n: string; w: number; bc: string; bg: string; fg: string; pick: Handler }
export interface HistoryRowVM { no: string; when: string; total: string; summary: string; reorder: Handler }
export interface OtpBoxVM { ch: string; bc: string; bg: string }
export interface KeypadKeyVM { label: string; bg: string; fg: string; press: Handler }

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
  showPoster: boolean; showHero: boolean; showSearch: boolean;
  posterKicker: string; posterLine1: string; posterLine2: string;
  featuredKicker: string; featuredTitle: string;
  brandName: string; brandLogo: string;

  areaName: string; areaMins: number; areaFee: string;
  addrStreet: string; addrLandmark: string; addrPhone: string; addrLabel: string;

  query: string; hasQuery: boolean; noQuery: boolean;
  searchPlaceholder: string;
  onQuery: InputHandler; clearQuery: Handler;

  catName: string;
  cats: CategoryStripVM[];
  catTiles: CategoryTileVM[];
  goCats: Handler; goArea: Handler;

  hasSaved: boolean;
  savedList: SavedAddressVM[];

  areaPanelTitle: string; areaQuery: string; hasAreaQuery: boolean;
  onAreaQuery: InputHandler; clearAreaQuery: Handler;
  areaList: AreaRowVM[]; noAreaResults: boolean; outsideZone: string;

  listTitle: string; listCount: string;
  items: MenuItemVM[];
  noResultsVisible: boolean; noResultsTitle: string;
  openFeature: Handler;

  /* item */
  itemCat: string; itemName: string; itemDesc: string; itemBase: string; itemImage: string;
  groups: GroupVM[];
  qty: number; notes: string;
  itemNotesTitle: string; itemNotesHint: string; itemNoteMax: number; notesCount: string;
  onNotes: TextAreaHandler;
  qtyUp: Handler; qtyDown: Handler;
  trashOp: number; minusOp: number;
  itemTotal: string;
  addLabel: string; addBg: string; addFg: string; addPriceOp: number; addToCart: Handler;

  /* cart */
  cartCount: string; cartSubtotal: string;
  showCartBar: boolean; hasCart: boolean; cartQty: number;
  cartEmpty: boolean; cartFull: boolean;
  emptyCartTitle: string; emptyCartBody: string;
  lines: CartLineVM[];

  showUpsell: boolean; upsellTitle: string; upsellHint: string;
  upsellTabs: UpsellTabVM[]; upsell: UpsellItemVM[];

  kitchenNoteOpen: boolean; kitchenNoteLabel: string; toggleKitchenNote: Handler;
  orderNote: string; orderNoteMax: number; onOrderNote: TextAreaHandler;

  showPromo: boolean; promo: string; promoOn: boolean; discount: string;
  promoTitle: string; promoPlaceholder: string; promoCode: string; promoPercent: number;
  onPromo: InputHandler; applyPromo: Handler;

  total: string; feeLabel: string; feeFg: string;
  showFreeHint: boolean; freeHint: string;
  checkoutLabel: string; checkoutBg: string; checkoutFg: string; checkoutPriceOp: number;

  /* checkout */
  isLater: boolean;
  asapW: number; asapBc: string; asapBg: string; asapFg: string; pickAsap: Handler;
  cashOnly: boolean; cardOpacity: number; cardTag: string;
  placeOrder: Handler;

  /* confirmation */
  orderNo: string; orderTotal: string; orderLines: string[];

  /* address */
  addrBack: Handler; saveAddress: Handler;
  areas: AreaRowVM[];
  onStreet: InputHandler; onLandmark: InputHandler; onPhone: InputHandler;
  labels: AddressLabelVM[];

  /* orders + account */
  history: HistoryRowVM[]; historyCount: string;
  notifBg: string; notifKnob: string; notifJustify: string; toggleNotif: Handler;

  /* auth */
  email: string; password: string; onEmail: InputHandler; onPassword: InputHandler;
  authError: string; accountActionLabel: string;
  otpSendBg: string; otpSendFg: string; sendOtp: Handler;
  otpBoxes: OtpBoxVM[]; keys: KeypadKeyVM[];
  verifyBg: string; verifyFg: string; verifyOtp: Handler;

  busy: boolean; error: string; dismissError: Handler; toggleLanguage: Handler;

  /* shell */
  showNav: boolean;
  tabMenuFg: string; tabMenuW: number; tabMenuBar: string; tabMenuSw: number;
  tabCartFg: string; tabCartW: number; tabCartBar: string; tabCartSw: number;
  tabOrdersFg: string; tabOrdersW: number; tabOrdersBar: string; tabOrdersSw: number;
  tabAccountFg: string; tabAccountW: number; tabAccountBar: string; tabAccountSw: number;

  goMenu: Handler; goCart: Handler; goCheckout: Handler;
  goOrders: Handler; goAccount: Handler; goAddress: Handler; goSignin: Handler;
}
