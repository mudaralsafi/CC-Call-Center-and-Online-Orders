import type { L10n } from '../config/schema';

/**
 * DESIGN-PREVIEW DATA ONLY.
 *
 * The approved design was reviewed with a signed-in customer who already has addresses
 * and past orders. These seeds reproduce exactly that state so screenshots and visual
 * regression runs are deterministic. With VITE_DATA_SOURCE=api the same screens read
 * from src/api instead — nothing here reaches production.
 * Both languages are provided so the English build contains no Arabic leftovers.
 */
const L = (ar: string, en: string): L10n => ({ ar, en });

export const demoSavedAddresses = [
  { id: 1, label: L('البيت', 'Home'), street: L('شارع الجامعة، بناية 42، الطابق 3', 'Al-Jamiaa Street, building 42, floor 3'), areaIdx: 0 },
  { id: 2, label: L('العمل', 'Work'), street: L('شارع فلسطين، مجمع النور، مكتب 12', 'Palestine Street, Al-Noor complex, office 12'), areaIdx: 1 },
];

export const demoAddress = {
  street: L('شارع الجامعة، بناية 42، الطابق 3', 'Al-Jamiaa Street, building 42, floor 3'),
  landmark: L('قرب صيدلية النور', 'Next to Al-Noor pharmacy'),
  phone: '0770 123 4567',
  label: L('البيت', 'Home'),
};

export const demoHistory = [
  { no: 'CC-4471', when: L('12 آذار', '12 March'), total: 24625,
    lines: [L('كنتاكي 5 قطع', 'Fried Chicken · 5 pieces'), L('ساندويتش شاورما لحم', 'Beef Shawarma Sandwich'), L('2× بيبسي', '2× Pepsi')] },
  { no: 'CC-4318', when: L('5 آذار', '5 March'), total: 19750,
    lines: [L('بيتزا بيبروني كبير', 'Pepperoni Pizza · Large'), L('بطاطا بالجبن', 'Cheese Fries')] },
];
