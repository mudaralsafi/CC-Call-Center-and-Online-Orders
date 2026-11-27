# 03 · Data contract & business rules

TypeScript shapes are in `types/models.ts`. Sample content (menu, prices, areas, modifier groups, promo code) is in `design/src/city-center-config.js` — use it as **seed data** for development only.

## What the app reads

| Endpoint / query (suggested) | Returns | Used on |
|---|---|---|
| `GET /settings` | `AppSettings` | Splash, welcome, checkout rules, contact buttons |
| `GET /menu` | `{ categories: Category[], items: MenuItem[], modifierGroups: ModifierGroup[] }` | Homepage rows + category cards, Menu, dish screen |
| `GET /promotions` | `Promotion[]` (active, sorted) | Homepage slider |
| `GET /areas` | `DeliveryArea[]` | Address flow, fees, ETA |
| `GET /me` | `Customer` | Account |
| `GET /me/addresses` | `Address[]` | Address picker |
| `GET /me/orders` | `Order[]` (newest first) | Orders, complaint form |

## What the app writes

| Action | Payload | Result |
|---|---|---|
| Send code | `{ phone }` | 4-digit SMS code; resend allowed after 30 s |
| Verify code | `{ phone, code }` | session; guest cart is kept |
| Save / edit address | `Address` without id / with id | saved address |
| Validate promo | `{ code, subtotal }` | `{ valid, percent }` |
| Place order | `{ lines, addressId, kitchenNote, promoCode, payment:'cash', deliveryTime:'asap' }` | `Order` (number `CC-xxxx`) — **server recalculates all prices** |
| Update profile | `{ name, phone?, email? }` | new phone requires a new code |
| Settings | `{ language, notifications }` | — |
| Send complaint | `{ type, orderId?, details, photo?, contactPhone }` | `{ reference: 'CP-xxxx' }` |

## Business rules (must match the design)

1. **Unit price** = size price (or item price) + Σ(paid option price × qty). `remove` options are free.
2. **Required groups**: `one` needs a choice; `quota` needs exactly `max` picks (repeats allowed). Add-to-cart is blocked until done; label: `أكمل N من الخيارات المطلوبة`.
3. **`many` add-ons**: 0–10 each (`addonMax`).
4. **Sizes**: one card per dish; dish screen shows a size selector (default middle size); cart line name includes the size, e.g. `بيتزا بيبروني كبير`. Size-specific add-on groups switch with the size.
5. **Quick add**: + on a dish without options or sizes adds 1 directly; otherwise opens the dish screen. Same dish + same options merges into one line.
6. **Delivery fee & ETA** come from the selected address's area. `freeDeliveryOver > 0` and subtotal ≥ it ⇒ fee 0 (show hint).
7. **Promo**: percent of subtotal, rounded to whole IQD. Copy button on Homepage pre-fills the cart field.
8. **Total** = subtotal + fee − discount. **Minimum order**: if set and not reached, checkout button disabled: `الحد الأدنى X د.ع`.
9. **Notes**: item note ≤ 150 chars, order note ≤ 150 chars.
10. **Payment**: cash only. Card and scheduled time are visible but disabled (`قريباً`).
11. **Areas**: an address outside every active zone cannot be saved (`هذا الموقع خارج نطاق التوصيل`).
12. **Opening hours / busy message** (settings): when closed or busy, show the message above the menu and block checkout (copy to be confirmed with the owner).
13. **Guests** can browse and order (`guestCheckout: true` in the sample settings); the delivery phone from the address is used. If the owner later requires sign-in before ordering, send the guest to phone sign-in from checkout and return them to checkout after the code.

## Suggested Supabase tables

`categories`, `items`, `item_sizes`, `modifier_groups`, `modifier_options`, `item_modifier_groups`, `areas` (with `zone geography`), `customers`, `addresses`, `orders`, `order_lines`, `promotions`, `promo_codes`, `complaints`, `app_settings`.
- Row Level Security: customers read/write only their own `addresses`, `orders`, `complaints`, profile.
- Public read for `categories`, `items`, `item_sizes`, modifiers, `areas` (without internal fields), active `promotions`, `app_settings`.
- Place orders through a server function that recalculates prices — never trust totals sent by the app.
- Keys (Supabase URL / anon key, SMS provider, maps key) go in environment variables only.
