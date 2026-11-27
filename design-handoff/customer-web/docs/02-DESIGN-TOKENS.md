# 02 · Design tokens & shared components

Values live in `tokens/tokens.css` (CSS variables) and `tokens/tokens.json` (same values for JS/Tailwind/theme files).
Everything below is measured from `design/src/index.html` at a 430 px wide viewport.

## Colour usage

| Token | Hex | Used for |
|---|---|---|
| accent | `#d42a10` | Primary buttons, + buttons, active tab text tint, selected borders/radios, sliders dots |
| accentMenu | `#ec3013` | Menu tab only: selected category ring, "الأكثر طلباً" badge fill |
| accent700 | `#ae1800` | All prices, red text on tint, links, "المزيد" |
| accent100 | `#fff2ef` | Tint backgrounds (selected option, labels, tab highlight pill) |
| offerRed | `#b3200c` | "عرض الأسبوع" slide |
| bg | `#f5f4f3` | Page background |
| surface | `#ffffff` | Cards, header, sheets, tab bar |
| ink | `#201e1d` | Text, dark buttons, floating cart bar, quantity "+" in steppers |
| muted | `#605d5d` | Secondary text, descriptions |
| faint | `#7d7979` | Section counts ("4 صنف"), footer |
| line / divider | `#d7d3d3` / `#e8e4e3` | Header line, pill borders / list dividers, input borders |
| neutral300 + neutral700 | `#e6e2e1` + `#4a4746` | Disabled primary button (bg + text) |

## Type scale

| Role | Font | Size / weight |
|---|---|---|
| Page title (h1) | Noto Kufi Arabic | 22–24 px / 800 (Menu header 19 px) |
| Section title (h2) | Noto Kufi Arabic | 17 px / 800 |
| Card title | IBM Plex Sans Arabic | 15 px / 700 (row cards 13.5 px) |
| Body | IBM Plex Sans Arabic | 13–14 px / 400–500 |
| Description | IBM Plex Sans Arabic | 12.5 px / 400, line-height 1.65, muted |
| Price | IBM Plex Sans Arabic | 13–14 px / 700, accent700 |
| Caption / label | IBM Plex Sans Arabic | 11.5 px; tags 10.5 px / 700 |

## Shared components

| Component | Spec |
|---|---|
| **App column** | max-width 430 px, centred, bg `bg`, min-height 100vh |
| **Bottom tab bar** | 5 tabs: الرئيسية · قائمة الطعام · السلة · طلباتي · حسابي. White, radius 20px top, shadow `bar`. Each tab: icon 21 px inside a 52×32 pill; active pill bg `accent100`, icon/text `accent700`, weight 800; inactive `muted` 600. Cart tab shows a red count badge. Hidden on: splash, language, welcome, sign-in, OTP, address map, address details. |
| **Floating cart bar** | Shown on Homepage + Menu when cart not empty. Dark `ink` bar, radius 18, padding 10/12, count circle `accent` 34 px, text "عرض السلة", subtotal on the left. Sits above the tab bar. |
| **Back-to-top** | Menu only, after 500 px scroll. 48 px circle `accent`, arrow-up, bottom-left above the cart bar. |
| **Round back button** | 42 px white circle, shadow card, arrow pointing right (RTL back). Top-right of screen. |
| **Primary button** | Height 54–56, radius 14, bg `accent`, white 15 px / 700. Disabled: bg `neutral300`, text `neutral700`, label explains what is missing. |
| **Card** | White, radius 16, shadow `card`, padding 12–16. |
| **Dish card (Menu)** | Row: info (tags, name 15/700, "يشمل:" for meals, description clamped to 2 lines + "المزيد/أقل", prices) + 96 px thumbnail radius 12. **+ button** 36 px circle `accent` overlapping the thumbnail's bottom-left; when in cart it turns `ink` and shows "×N". |
| **Mini card (rows)** | 160 px wide, image 100 px, badge top-right, + button overlapping image bottom. "للعائلة" row uses `familyBg` + `familyLine` border. |
| **Category circle (Menu)** | 62 px ring 2.5 px (`ringIdle`, selected `accentMenu`), image inside, name 12 px below (selected `accent700` 700). Horizontally scrolling, sticky with the header. |
| **Category card (Homepage)** | 2 columns, white card, photo 132 px, name + chevron button below. Last odd card spans 2 columns. |
| **Promo slider** | Cards 86% wide, radius 18, scroll-snap, auto-advance every 4 s, pauses 7 s after touch, dots below (active 22 px pill). 4 slides: عرض الأسبوع (offerRed), pizza offer (accent), promo code (ink, dashed code box + copy button), family offer (white). |
| **Labels / tags** | 10.5 px / 700, radius 10, padding 2/9: الأكثر طلباً (accent100/accent700), حار + chili icon (same), نباتي + leaf (vegBg/vegFg), custom tag (tagBg/tagFg). |
| **Stepper** | Pill container bg `bg`, − button white circle, count, + button `ink` circle. Item screen 40 px buttons; cart 30 px. At qty 1 the − becomes a trash icon. |
| **Radio / checkbox** | 22 px; radio round, checkbox radius 6; selected fill `accent` with white dot/tick. |
| **Inputs** | Height 50–52, radius 14, border 1.5 px `divider`, focus border `accent`. Phone input is LTR with flag + "+964" segment on the left. |
| **Bottom sheet (address picker)** | Backdrop rgba(32,30,29,.45); sheet bg `bg`, radius 22 top, handle 44×5, max-height 85vh. |
