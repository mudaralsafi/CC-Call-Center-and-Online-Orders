// Mechanical JSX annotation; IDs are stable and default DOM/layout are unchanged.
import fs from 'node:fs';
const file = 'src/screens/AppScreens.tsx';
let source = fs.readFileSync(file, 'utf8');
const groups = {
  header: ['menu.div.002','item.div.002','categories.div.002','cart.div.002','checkout.div.002','area.div.002','address.div.002','password.div.002'],
  'home.poster':['menu.div.009'], 'home.deliveryBar':['menu.div.012'], 'home.featured':['menu.div.026'],
  'home.search':['menu.div.030'], 'home.categoryNav':['menu.div.035'],
  'home.itemList':['menu.h3.040','menu.button.041','menu.div.050','menu.div.053'],
  'categories.page':['categories.div.001'], 'item.page':['item.div.001'],
  'item.modifiers':['item.div.015','item.div.017'], 'item.notes':['item.div.045'], 'item.actionBar':['item.div.051'],
  'cart.lines':['cart.div.015'], 'cart.orderNote':['cart.button.039','cart.div.043'],
  'cart.upsell':['cart.div.045'], 'cart.promo':['cart.div.060'], 'cart.summary':['cart.div.066'], 'cart.actionBar':['cart.div.084'],
  'checkout.eta':['checkout.div.007'], 'checkout.address':['checkout.div.012'], 'checkout.time':['checkout.div.018'],
  'checkout.payment':['checkout.div.024'], 'checkout.lines':['checkout.div.036','checkout.div.038'],
  'checkout.totals':['checkout.div.043','checkout.div.053'], 'confirm.page':['confirmation.div.001'],
  'area.saved':['area.div.007'], 'area.picker':['area.div.019'], 'address.map':['address.div.007'],
  'address.form':['address.div.024'], 'orders.page':['orders.div.001'], 'account.page':['account.div.001'],
  'auth.signin':['sign-in.div.001'], 'auth.password':['password.div.001'], 'bottomNav':['shared.div.009'], 'cartBar':['shared.button.004'],
};
for (const [section, keys] of Object.entries(groups)) for (const key of keys) {
  const marker=`data-cc-element="${key}"`;
  if (!source.includes(marker)) throw new Error('Missing section element: '+key);
  if (!source.includes(marker+' data-cc-section=')) source=source.replace(marker, marker+` data-cc-section="${section}"`);
}
for (const key of ['menu.div.001','cart.div.014','checkout.div.001']) {
  const marker=`data-cc-element="${key}"`;
  if (!source.includes(marker+' data-cc-orderable')) source=source.replace(marker, marker+' data-cc-orderable');
}
const replacements = {
  "{v.lang === 'ar' ? 'البريد الإلكتروني' : 'Email address'}": "{T['auth.email']}",
  "{v.lang === 'ar' ? 'متابعة' : 'Continue'}": "{T['auth.continue']}",
  "{v.lang === 'ar' ? 'كلمة المرور' : 'Password'}": "{T['auth.password']}",
  "{v.lang === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}": "{T['auth.enterPassword']}",
  "{v.busy ? (v.lang === 'ar' ? 'جاري الدخول…' : 'Signing in…') : (v.lang === 'ar' ? 'تسجيل الدخول' : 'Sign in')}": "{v.busy ? T['auth.signingIn'] : T['auth.signIn']}",
  '>EN</span>': ">{T['language.english']}</span>",
};
for (const [from,to] of Object.entries(replacements)) source=source.replaceAll(from,to);
fs.writeFileSync(file,source);
console.log('Wired '+Object.keys(groups).length+' sections without changing default markup.');
