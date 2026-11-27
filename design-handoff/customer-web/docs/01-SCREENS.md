# 01 · Screens, states and behaviour

Reference images are in `screens/` (numbers below). All copy is final Arabic; keep it exactly.
"→" means navigates to. Bottom tab bar = 5 tabs (see 02-DESIGN-TOKENS).

---

## A. First open & sign-in

### A1 · Loading (splash) — `01-loading.png`
- Full-screen photo **or** short silent video (owner chooses in settings) with dark bottom gradient. Fallback: plain red `accent` with soft circles.
- White rounded logo card (132 px, radius 38), title **أطيب أكل… يوصلك سخن**, sub **توصيل لكل مناطقنا**, three bouncing white dots.
- Picture/plain: auto-advance after **2.2 s**. Video: plays once, then continues; **تخطّي** skip button top-left (video only); safety timeout 12 s; if the video fails, continue.
- Shown on **every** app open. → A2 on first open, otherwise → B1 Homepage.

### A2 · Language (first open only) — `02-language.png`, `31-language-from-account.png`
- Background photo (same as splash), dimmed. Bottom sheet: **اختر لغتك**, **تكدر تغيّرها بعدين من حسابي**, "Choose your language".
- Two option cards with flags: 🇮🇶 **العربية** (default selected), 🇬🇧 **English**. Selected: red border, `accent100` bg, filled radio.
- **متابعة** → A3. When opened from Account → back to Account.
- Note: English UI strings are a later phase; the choice is stored now.

### A3 · Welcome (first open only) — `03-welcome.png`
- Top ~65%: 3-slide photo carousel (swipe), logo card top-right, dots. Slide texts:
  1. **أطيب أكل… يوصلك سخن** / شاورما، بيتزا، كنتاكي وأكثر
  2. **اطلب بكم ضغطة** / اختار، عدّل على كيفك، وأرسل الطلب
  3. **ادفع نقداً عند الباب** / توصيل لكل مناطقنا بأسعار واضحة
- **تسجيل الدخول برقم الهاتف** (primary) → A4. Link **تخطّي تسجيل الدخول** → B1 as guest.
- No Google / Apple sign-in.

### A4 · Phone sign-in — `04-signin-empty.png`, `05-signin-filled.png`
- Back button (→ A3). Logo card 112 px, **سجّل برقمك وخلّينا نبدأ.**, sub **نرسل لك رمز تحقق من 4 أرقام**.
- Phone field LTR: `🇮🇶 +964 | 770 123 4567`, numeric keyboard.
- **أرسل الرمز**: disabled (grey) until ≥ 9 digits → A5.
- Footer: **باستخدامك التطبيق أنت موافق على الشروط والأحكام و سياسة الخصوصية** (both links, red underlined).

### A5 · Code (OTP) — `06-otp-code.png`
- Title **أدخل الرمز**, "أرسلناه إلى +964 …". 4 boxes (LTR), custom keypad 3×4 with ⌫.
- **إعادة الإرسال بعد 30 ثانية** countdown. **تحقّق وابدأ** enabled at 4 digits → B1 (signed in).

---

## B. Browse

### B1 · Homepage (tab الرئيسية) — `07-home.png`, `11-home-with-cart-bar.png`
Top to bottom:
1. Sticky top bar: logo · delivery pill (**التوصيل إلى · 30 دقيقة** / area name ▾ → opens **E1 address picker**) · dark cart button with count badge → C2.
2. **العروض** + "اسحب لتشوف المزيد" · promo slider (4 slides, auto 4 s, swipe, dots):
   - **عرض الأسبوع** (item tagged as weekly offer): name, description, white price chip, + button (adds / opens item), image.
   - **خصم 20% على كل البيتزا** / لحد نهاية الأسبوع / **اطلب الآن** → Menu scrolled to Italian.
   - **كود خصم** / خصم 10% على طلبك / dashed box with code `CENTER10` + **نسخ** (copies and pre-fills the cart promo field; label becomes **تم النسخ**, hint **الكود جاهز بالسلة — طبّقه قبل إتمام الطلب**).
   - **عروض الويكند** / وجبات العائلة بسعر خاص / كل خميس وجمعة / **تصفّح القائمة** → Menu.
3. **الأكثر طلباً** row (mini cards with + buttons).
4. **شنو تحب اليوم؟** / اختر القسم وتصفّح أصنافه · 2-column category cards with photos → Menu scrolled to that category.
5. **للعائلة** row (peach cards) · 6. **جديد المنيو** row.
- Floating cart bar when cart not empty.

### B2 · Menu (tab قائمة الطعام) — `08-menu-top.png`, `09-menu-scrolled-back-to-top.png`, `10-menu-with-cart-bar.png`
- Sticky white header: **قائمة الطعام** (h1 19 px) + logo; category circles row below (scrolls horizontally).
- All categories in order as sections. Each section has a **sticky** title + count (**4 صنف**) pinned under the header.
- Scroll-spy: the circle of the section in view becomes selected and scrolls into view. Tapping a circle smooth-scrolls to its section.
- Dish cards (see tokens): labels **الأكثر طلباً / حار / نباتي / custom**, name, **يشمل:** for meals, description clamped 2 lines with **المزيد / أقل**, prices.
- **Multi-size dishes are ONE card**; all sizes listed: `وسط 14,500 د.ع  كبير 17,750 د.ع`.
- **+ button**: no options → add 1 directly; has options or sizes → open C1. In cart: dark with **×N** (sum of all sizes).
- Back-to-top button after 500 px. Footer **ستي سنتر · جميع الأسعار بالدينار العراقي**.

---

## C. Order

### C1 · Dish screen — `12-item-options.png`, `13-item-sizes.png`, `14-item-quota-mezze.png`
- Photo 290 px with back button; content panel overlaps by 28 px with radius top.
- Name, description, price chip (**السعر الأساسي**).
- **الحجم** card (only when sizes): segmented buttons (size + price), **مطلوب** badge, default = middle size.
- **اختر اختياراتك** then one card per modifier group:
  - `one` (required radio) — badge مطلوب/تم.
  - `many` (paid add-ons with steppers, max 10 each).
  - `quota` (pick exactly N, repeats allowed) — dark progress bar "اختر N أنواع" + segments.
  - `remove` (بدون X toggles, free).
- **طلبات خاصة** note (150 chars, counter).
- Sticky bottom bar: stepper (− becomes trash at 1) + add button **أضف للسلة · 6,000 د.ع**. While a required choice is missing it is grey and reads **أكمل N من الخيارات المطلوبة**.
- After adding → back to where the user came from (Homepage or Menu, same scroll position).

### C2 · Cart (tab السلة) — `15-cart-empty.png`, `16-cart.png`
- Empty: bag icon, **السلة فارغة**, body, **تصفّح قائمة الطعام**.
- Lines: thumbnail, name (with size), chosen options as small lines, total, stepper. **أضف المزيد**. Kitchen note toggle (150 chars).
- **أكمل وجبتك** upsell with 2 tabs (**الجانبين** / **المشروبات**) and quick-add cards.
- **وفّر على طلبك** promo field + **تطبيق** (valid code → red ✓ line **تم تطبيق CENTER10 — خصم 10%**).
- Payment summary: subtotal, delivery fee (from area), discount, **إجمالي الطلب**.
- Sticky bottom: **الدفع: نقداً** chip + **إتمام الطلب · total** → C3 (if a minimum order is set and not reached, the button is disabled and reads **الحد الأدنى X د.ع**).

### C3 · Checkout — `17-checkout.png`
- Dark ETA card: area · **التوصيل بعد 30 دقيقة**, fee.
- Address card with **تعديل** → opens E1 picker.
- Delivery time: **في أسرع وقت** (selected) · **حدّد وقتاً** disabled with **قريباً**.
- Payment: **نقداً عند التوصيل** selected ("جهّز X د.ع للسائق"); **الدفع بالبطاقة** disabled **قريباً**.
- Order lines, totals, **أرسل الطلب** → C4.

### C4 · Confirmation — `18-confirmation.png`
- Big check, **رقم الطلب CC-4474** (order number LTR), **وصلنا طلبك. جاي إلك.**
- Two stat cards (ETA, cash total). Status steps: **استلمنا الطلب** ✓ · **نحضّر طلبك** (الآن) · **بالطريق إلك**.
- Address + items. **تابع طلباتي** → D1 · **رجوع لقائمة الطعام**.

---

## D. Account

### D1 · Orders (tab طلباتي) — `19-orders.png`
- **طلباتي** + count. Cards: thumbnail, order no (LTR), date, summary, total, **أعد الطلب**.

### D2 · Account (tab حسابي) — `20-account.png`, `21-account-guest.png`
- Signed in: white profile card (initial avatar, name, `+964 …` LTR, **تعديل** → D3).
- Guest: dark card **سجّل دخولك** / حتى تحفظ عناوينك وتتابع طلباتك / **دخول** → A4. Logout hidden.
- Shortcuts (3): **طلباتي** · **عناويني** (→ E1) · **العروض** (→ B1).
- **الإعدادات**: إشعارات الطلب (switch) · اللغة (flag + name → A2) · طريقة الدفع (نقداً + "البطاقة قريباً").
- **المساعدة**: تواصل معنا (expands **واتساب** + **اتصال**) · **الشكاوى** → D4 · الأسئلة الشائعة · الشروط والخصوصية.
- **تسجيل الخروج** (→ A3) · footer **ستي سنتر · الإصدار 1.0.0**.

### D3 · Edit profile — `22-edit-profile.png`
- Avatar initial, fields: الاسم, رقم الهاتف (LTR, note: new number needs a new code), البريد الإلكتروني (اختياري). **احفظ التغييرات**.

### D4 · Complaints — `23-complaint-form.png`, `24-complaint-ready.png`, `25-complaint-sent.png`
- **نعتذر إذا صار شي مو تمام** / reply within 24 h.
- Type chips (required): تأخير بالتوصيل · الطلب ناقص أو غلط · جودة الأكل · تعامل السائق · مشكلة بالتطبيق · أخرى.
- Related order (optional): recent orders as cards (tap again to unselect).
- Details (required, ≥ 10 chars, max 500, counter). Photo (optional). Contact number shown.
- Button label states: **اختر نوع الشكوى** → **اكتب تفاصيل الشكوى** → **أرسل الشكوى**.
- Sent: check, **وصلتنا شكواك**, reference **CP-4821** (LTR), **رجوع لحسابي** / **الرئيسية**.

---

## E. Address

### E1 · Address picker sheet — `26-address-picker-sheet.png`
- Opens from: Homepage delivery pill, Checkout **تعديل**, Account **عناويني**.
- **التوصيل إلى** + close. Saved address cards: icon (home / work / pin), label, area chip, street + floor, **التوصيل 1,000 د.ع · 30 دقيقة** (from area). Selected: red border + filled radio. Tap = select & close (fees update everywhere). ✏️ = edit (→ E2 prefilled).
- **+ أضف عنوان جديد** → E2.

### E2 · Add address · step 1 map — `27-address-map.png`, `28-address-map-outside-zone.png`
- Full-screen map, fixed centre pin with label (**سنوصل هنا** / **خارج النطاق**). Hint bar **حرّك الخريطة وضع الدبوس على بابك**. **استخدم موقعي** button.
- Bottom card: detected area + fee + time, or **هذا الموقع خارج نطاق التوصيل** / حرّك الدبوس لمكان ضمن مناطقنا.
- **تأكيد الموقع** (disabled outside: **اختر موقعاً ضمن النطاق**) → E3. Back → previous screen with sheet open.
- Tab bar hidden.

### E3 · Add address · step 2 details — `29-address-details-empty.png`, `30-address-details-filled.png`
- Map preview card (area, fee, time) + **تغيير** → E2.
- Fields: **الشارع والبناية أو البيت** (required) · **الطابق / الشقة** · **أقرب نقطة دالة** · label chips **البيت / العمل / أخرى** · delivery phone (prefilled, LTR).
- Button: **اكتب الشارع والبناية** (disabled) → **احفظ العنوان** / **احفظ التعديل**. Saves, selects it, returns to where the flow started.
